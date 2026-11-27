// Cliente mínimo de obs-websocket 5 (OBS 28+), con el WebSocket que trae Node 22+. Lee el puerto y la contraseña de la
// configuración del propio OBS (%APPDATA%\obs-studio\plugin_config\obs-websocket\config.json); no hace falta copiarla aquí.
const fs = require('fs'), path = require('path'), crypto = require('crypto');

function config() {
  const f = path.join(process.env.APPDATA, 'obs-studio', 'plugin_config', 'obs-websocket', 'config.json');
  const c = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
  return { port: c.server_port || 4455, password: process.env.OBS_PASSWORD || (c.auth_required ? c.server_password : '') };
}

async function conectar() {
  const { port, password } = config();
  const ws = new WebSocket(`ws://127.0.0.1:${port}`);
  const pend = new Map();
  let n = 0;
  await new Promise((ok, mal) => {
    ws.onerror = () => mal(new Error(`No se pudo conectar con OBS en el puerto ${port}: ¿está abierto? (obs64.exe --minimize-to-tray)`));
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.op === 0) { // Hello
        const d = { rpcVersion: 1 };
        if (m.d.authentication) {
          const sha = (s) => crypto.createHash('sha256').update(s).digest('base64');
          d.authentication = sha(sha(password + m.d.authentication.salt) + m.d.authentication.challenge);
        }
        ws.send(JSON.stringify({ op: 1, d }));
      } else if (m.op === 2) ok(); // Identified
      else if (m.op === 7) { // respuesta
        const p = pend.get(m.d.requestId); pend.delete(m.d.requestId);
        if (p) m.d.requestStatus.result ? p.ok(m.d.responseData || {}) : p.mal(new Error(`OBS ${m.d.requestType}: ${m.d.requestStatus.comment || m.d.requestStatus.code}`));
      }
    };
    ws.onclose = (ev) => mal(new Error('OBS cerró la conexión' + (ev.code === 4009 ? ' (contraseña incorrecta)' : ` (${ev.code})`)));
  });
  const llamar = (requestType, requestData) => new Promise((ok, mal) => {
    const requestId = String(++n);
    pend.set(requestId, { ok, mal });
    ws.send(JSON.stringify({ op: 6, d: { requestType, requestId, requestData } }));
  });
  return { llamar, cerrar: () => ws.close() };
}

module.exports = { conectar };
