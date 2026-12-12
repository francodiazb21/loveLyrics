// Idioma del programa de escritorio. El español es el original: T("texto en español") devuelve el mismo texto o su
// traducción, cuya clave es el texto en español; los valores van en huecos {0}. Al abrir se usa el idioma de Windows
// y la extensión manda el elegido en sus ajustes (`lang` en el mensaje config).
// `node tools/comprobar-i18n.js` lista los textos usados que faltan en el diccionario.
using System.Collections.Generic;
using System.Globalization;

namespace LoveLyrics;

static class I18n
{
    /// <summary>"es" o "en".</summary>
    public static string Lang { get; private set; } =
        CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "es" ? "es" : "en";

    /// <summary>Cambia el idioma; devuelve false si no es uno conocido o ya era ese.</summary>
    public static bool Set(string lang)
    {
        if (lang is not ("es" or "en") || lang == Lang) return false;
        Lang = lang;
        return true;
    }

    public static string T(string es, params object[] args)
    {
        string s = Lang == "en" && En.TryGetValue(es, out var en) ? en : es;
        return args.Length > 0 ? string.Format(CultureInfo.InvariantCulture, s, args) : s;
    }

    /// <summary>Un decimal con el separador del idioma elegido (no el de Windows): «0,5» o «0.5».</summary>
    public static string Num(double v)
    {
        string s = v.ToString("0.0", CultureInfo.InvariantCulture);
        return Lang == "es" ? s.Replace('.', ',') : s;
    }

    static readonly Dictionary<string, string> En = new()
    {
        // menú de la bandeja
        ["Desfase de la letra: {0}"] = "Lyrics offset: {0}",
        ["Desfase: no hay letra cargada"] = "Offset: no lyrics loaded",
        ["◀  Va tarde: adelantar 0,5 s"] = "◀  Late: move 0.5 s earlier",
        ["▶  Va antes: retrasar 0,5 s"] = "▶  Early: move 0.5 s later",
        ["↺  Quitar el desfase"] = "↺  Reset offset",
        ["Ajustar la letra con el ratón…"] = "Adjust the lyrics with the mouse…",
        ["Mover y cambiar tamaño"] = "Move and resize",
        ["Ocultar la letra"] = "Hide the lyrics",
        ["Volver abajo al centro"] = "Back to bottom center",
        ["Salir"] = "Quit",
        // avisos sobre la letra
        ["Letra sin desfase"] = "No lyrics offset",
        ["Letra adelantada {0}"] = "Lyrics {0} earlier",
        ["Letra retrasada {0}"] = "Lyrics {0} later",
        ["{0} · arrastra la letra hasta la frase que está sonando y suelta · rueda: ±0,1 s · Esc o clic derecho para terminar"]
            = "{0} · drag the lyrics to the line playing now and release · wheel: ±0.1 s · Esc or right-click to finish",
        ["Arrastra para mover · cambia el tamaño desde la esquina · doble clic en el icono de la bandeja para fijar"]
            = "Drag to move · resize from the corner · double-click the tray icon to lock",
        // demo
        ["loveLyrics · modo de prueba"] = "loveLyrics · demo mode",
        ["La letra flota sobre el escritorio"] = "The lyrics float over your desktop",
        ["sin ventana y sin fondo"] = "no window, no background",
        ["la frase actual se ve entera"] = "the current line stands out",
        ["y las demás se desvanecen"] = "and the others fade away",
        ["doble clic en el icono de la bandeja"] = "double-click the tray icon",
        ["para moverla a otra pantalla"] = "to move them to another screen",
    };
}
