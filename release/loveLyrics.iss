; Instalador .exe de loveLyrics (Inno Setup 6). No se compila a mano: lo llama tools\empaquetar.ps1 con
;   /DVersion=<versión> /DExtId=<ID de la extensión> /DSrc=<carpeta dist\loveLyrics-<versión> con extension\ y programa\>
; Instala solo para el usuario, sin permisos de administrador, en %LOCALAPPDATA%\loveLyrics (las mismas carpetas
; que el instalador del ZIP, así que actualiza encima de él):
; - extension\  la extensión, que el usuario carga una vez con «Cargar descomprimida» (el navegador no deja
;               instalar extensiones de fuera de la tienda de otra forma)
; - desktop\    el programa de escritorio autocontenido + su registro de native messaging en Chrome y Edge
; Guarda __ESTE ARCHIVO EN UTF-8 CON BOM__ (Inno Setup necesita el BOM para leer bien las tildes).

#ifndef Version
  #error Falta /DVersion
#endif
#ifndef ExtId
  #error Falta /DExtId
#endif
#ifndef Src
  #error Falta /DSrc
#endif
#define HostName "com.lovelyrics.desktop"
#define Repo "https://github.com/francodiazb21/loveLyrics"

[Setup]
AppId=loveLyrics
AppName=loveLyrics
AppVersion={#Version}
AppVerName=loveLyrics {#Version}
AppPublisher=loveLyrics
AppPublisherURL={#Repo}
AppSupportURL={#Repo}
AppUpdatesURL={#Repo}/releases/latest
VersionInfoVersion={#Version}
VersionInfoDescription=Instalador de loveLyrics
DefaultDirName={localappdata}\loveLyrics
DisableWelcomePage=no
DisableDirPage=yes
DisableProgramGroupPage=yes
DisableReadyPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
; el navegador vuelve a abrir el programa en cuanto se cierra: se resuelve en PrepareToInstall
CloseApplications=no
SetupIconFile=..\desktop\icon.ico
UninstallDisplayIcon={app}\desktop\LoveLyricsDesktop.exe
UninstallDisplayName=loveLyrics
WizardStyle=modern
Compression=lzma2/max
SolidCompression=yes
OutputBaseFilename=loveLyrics-{#Version}-instalador

[Languages]
Name: "es"; MessagesFile: "compiler:Languages\Spanish.isl"

[Messages]
WelcomeLabel2=Se instalará loveLyrics {#Version} en este equipo:%n%n• el programa que muestra la letra transparente sobre el escritorio,%n• la extensión para Chrome y Edge.%n%nSe instala solo para tu usuario y no necesita permisos de administrador ni .NET.

FinishedLabel=Al pulsar Finalizar se abre la página de extensiones del navegador para terminar, con los pasos de la página anterior (la carpeta de la extensión ya está copiada: Ctrl+V).

[InstallDelete]
; la extensión se reemplaza entera (sin archivos viejos de versiones anteriores)
Type: filesandordirs; Name: "{app}\extension"
; restos del instalador del ZIP (0.7.0)
Type: files; Name: "{app}\desinstalar.ps1"

[Files]
Source: "{#Src}\extension\*"; DestDir: "{app}\extension"; Flags: recursesubdirs createallsubdirs ignoreversion
Source: "{#Src}\programa\*"; DestDir: "{app}\desktop"; Flags: ignoreversion

[Registry]
Root: HKCU; Subkey: "Software\Google\Chrome\NativeMessagingHosts\{#HostName}"; ValueType: string; ValueName: ""; ValueData: "{app}\desktop\{#HostName}.json"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Microsoft\Edge\NativeMessagingHosts\{#HostName}"; ValueType: string; ValueName: ""; ValueData: "{app}\desktop\{#HostName}.json"; Flags: uninsdeletekey
; entrada de «Aplicaciones instaladas» que dejaba el instalador del ZIP (ahora la pone Inno Setup como loveLyrics_is1)
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Uninstall\loveLyrics"; ValueType: none; Flags: deletekey

[UninstallDelete]
Type: filesandordirs; Name: "{app}\extension"
Type: filesandordirs; Name: "{app}\desktop"
Type: dirifempty; Name: "{app}"

[Run]
Filename: "{code:EdgePath}"; Parameters: "edge://extensions"; Description: "Abrir la página de extensiones de Edge"; Flags: postinstall nowait skipifsilent; Check: HasEdge
Filename: "{code:ChromePath}"; Parameters: "chrome://extensions"; Description: "Abrir la página de extensiones de Chrome"; Flags: postinstall nowait skipifsilent; Check: HasChromeOnly
Filename: "{code:ChromePath}"; Parameters: "chrome://extensions"; Description: "Abrir la página de extensiones de Chrome"; Flags: postinstall nowait skipifsilent unchecked; Check: HasChromeAndEdge

[Code]
var
  IsUpdate: Boolean;
  StepsPage: TOutputMsgMemoWizardPage;

function FirstExisting(const A, B, C: String): String;
begin
  Result := '';
  if (A <> '') and FileExists(A) then Result := A
  else if (B <> '') and FileExists(B) then Result := B
  else if (C <> '') and FileExists(C) then Result := C;
end;

function EdgePath(Param: String): String;
begin
  Result := FirstExisting(ExpandConstant('{commonpf32}\Microsoft\Edge\Application\msedge.exe'),
    ExpandConstant('{commonpf64}\Microsoft\Edge\Application\msedge.exe'), '');
end;

function ChromePath(Param: String): String;
begin
  Result := FirstExisting(ExpandConstant('{commonpf64}\Google\Chrome\Application\chrome.exe'),
    ExpandConstant('{commonpf32}\Google\Chrome\Application\chrome.exe'),
    ExpandConstant('{localappdata}\Google\Chrome\Application\chrome.exe'));
end;

function HasEdge: Boolean;
begin
  Result := EdgePath('') <> '';
end;

function HasChromeOnly: Boolean;
begin
  Result := (ChromePath('') <> '') and not HasEdge;
end;

function HasChromeAndEdge: Boolean;
begin
  Result := (ChromePath('') <> '') and HasEdge;
end;

procedure KillDesktop;
var
  Code: Integer;
begin
  Exec(ExpandConstant('{sys}\taskkill.exe'), '/F /IM LoveLyricsDesktop.exe', '', SW_HIDE, ewWaitUntilTerminated, Code);
end;

// Un .exe en marcha no se puede sobrescribir pero sí renombrar: se aparta como *.old (se borra en la próxima
// instalación o al desinstalar). Así no importa que el navegador vuelva a abrir el programa durante la copia.
procedure MoveRunningExeAside;
var
  Dir, Exe: String;
  F: TFindRec;
begin
  Dir := ExpandConstant('{app}\desktop');
  if FindFirst(Dir + '\*.old', F) then
  begin
    try
      repeat
        DeleteFile(Dir + '\' + F.Name);
      until not FindNext(F);
    finally
      FindClose(F);
    end;
  end;
  Exe := Dir + '\LoveLyricsDesktop.exe';
  if FileExists(Exe) and not DeleteFile(Exe) then
    RenameFile(Exe, Dir + '\LoveLyricsDesktop.' + GetDateTimeString('yyyymmddhhnnsszzz', #0, #0) + '.old');
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  Result := '';
  IsUpdate := FileExists(ExpandConstant('{app}\extension\manifest.json'));
  KillDesktop;
  Sleep(300);
  MoveRunningExeAside;
end;

function JsonEscape(const S: String): String;
begin
  Result := S;
  StringChangeEx(Result, '\', '\\', True);
  StringChangeEx(Result, '"', '\"', True);
end;

procedure WriteHostManifest;
var
  Lines: TArrayOfString;
begin
  SetArrayLength(Lines, 7);
  Lines[0] := '{';
  Lines[1] := '  "name": "{#HostName}",';
  Lines[2] := '  "description": "loveLyrics: letra transparente sobre el escritorio",';
  Lines[3] := '  "path": "' + JsonEscape(ExpandConstant('{app}\desktop\LoveLyricsDesktop.exe')) + '",';
  Lines[4] := '  "type": "stdio",';
  Lines[5] := '  "allowed_origins": [ "chrome-extension://{#ExtId}/" ]';
  Lines[6] := '}';
  // UTF-8 sin BOM: el navegador no acepta el BOM (y la ruta puede llevar tildes en el nombre de usuario)
  if not SaveStringsToUTF8FileWithoutBOM(ExpandConstant('{app}\desktop\{#HostName}.json'), Lines, False) then
    RaiseException('No se pudo escribir el registro del programa de escritorio.');
end;

procedure CopyToClipboard(const S: String);
var
  Code: Integer;
  Q: String;
begin
  Q := S;
  StringChangeEx(Q, '''', '''''', True);
  Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'),
    '-NoProfile -NonInteractive -Command "Set-Clipboard -Value ''' + Q + '''"', '', SW_HIDE, ewWaitUntilTerminated, Code);
end;

procedure InitializeWizard;
begin
  StepsPage := CreateOutputMsgMemoPage(wpInfoAfter, 'Último paso: la extensión del navegador',
    'El programa ya está instalado. Lee esto antes de pulsar Siguiente.', '', '');
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  ExtDir: String;
begin
  if CurStep = ssPostInstall then
  begin
    WriteHostManifest;
    ExtDir := ExpandConstant('{app}\extension');
    CopyToClipboard(ExtDir);
    if IsUpdate then
      StepsPage.RichEditViewer.Text :=
        'Era una actualización. Para terminar:' + #13#10#13#10 +
        '1. En la página de extensiones del navegador (se abre al pulsar Finalizar), pulsa la flecha circular ' +
        '(recargar) de loveLyrics.' + #13#10#13#10 +
        '2. Recarga las pestañas de YouTube.'
    else
      StepsPage.RichEditViewer.Text :=
        'El navegador no deja instalar extensiones de fuera de su tienda automáticamente, así que falta ' +
        'añadirla a mano (solo esta vez, menos de un minuto):' + #13#10#13#10 +
        '1. Al pulsar Finalizar se abre la página de extensiones del navegador (si no, escribe ' +
        'edge://extensions o chrome://extensions en la barra de direcciones).' + #13#10#13#10 +
        '2. Activa «Modo de desarrollador» (Edge: en el panel de la izquierda; Chrome: arriba a la derecha).' + #13#10#13#10 +
        '3. Pulsa «Cargar descomprimida» y elige esta carpeta:' + #13#10 +
        '      ' + ExtDir + #13#10 +
        '   Ya está copiada: pégala con Ctrl+V en la barra de direcciones del cuadro y pulsa «Seleccionar carpeta».' + #13#10#13#10 +
        '4. Recarga las pestañas de YouTube y pon un vídeo musical.';
  end;
end;

// Desinstalar: primero se quita el registro de native messaging (para que el navegador no pueda volver a abrir el
// programa) y después se cierra el programa, con reintentos.
procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var
  I: Integer;
begin
  if CurUninstallStep = usUninstall then
  begin
    RegDeleteKeyIncludingSubkeys(HKCU, 'Software\Google\Chrome\NativeMessagingHosts\{#HostName}');
    RegDeleteKeyIncludingSubkeys(HKCU, 'Software\Microsoft\Edge\NativeMessagingHosts\{#HostName}');
    for I := 1 to 5 do
    begin
      KillDesktop;
      Sleep(200);
    end;
  end;
  if (CurUninstallStep = usPostUninstall) and not UninstallSilent then
    MsgBox('loveLyrics se ha desinstalado. Tus ajustes se conservan en %APPDATA%\loveLyrics.' + #13#10#13#10 +
      'Falta quitar la extensión del navegador: en edge://extensions o chrome://extensions, pulsa «Quitar» en loveLyrics.',
      mbInformation, MB_OK);
end;
