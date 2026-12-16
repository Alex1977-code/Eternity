package de.eternity.insel;

/** Welche Adresse gehört zu welcher Datei in der App? Ohne Android-Bezug, damit test/app.test.js es auf dem Rechner prüfen kann. */
final class Dateien {
    // Für diese Adresse gibt es im Netz nichts: Google hält sie für Dateien aus Apps frei. NIE ändern, der Spielstand hängt an ihr.
    static final String HAUS = "appassets.androidplatform.net";
    static final String BASIS = "https://" + HAUS + "/";

    private Dateien() { }

    static boolean eigen(String schema, String haus) { return "https".equalsIgnoreCase(schema) && HAUS.equalsIgnoreCase(haus); }

    /** Pfad der Adresse als Datei unter assets/, oder null, wenn er hinausführen würde. */
    static String datei(String pfad) {
        if (pfad == null || pfad.isEmpty() || pfad.equals("/")) return "index.html";
        String p = pfad.startsWith("/") ? pfad.substring(1) : pfad;
        if (p.isEmpty() || p.startsWith("/") || p.indexOf('\\') >= 0 || p.indexOf('\0') >= 0) return null;
        for (String teil : p.split("/", -1)) if (teil.isEmpty() || teil.equals(".") || teil.equals("..")) return null;
        return p;
    }

    static String typ(String name) {
        String e = name.substring(name.lastIndexOf('.') + 1).toLowerCase(java.util.Locale.ROOT);
        switch (e) {
            case "html": return "text/html";
            case "js": case "mjs": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "webmanifest": return "application/manifest+json";
            case "webp": return "image/webp";
            case "png": return "image/png";
            case "jpg": case "jpeg": return "image/jpeg";
            case "svg": return "image/svg+xml";
            case "woff2": return "font/woff2";
            case "mp3": return "audio/mpeg";
            case "ogg": return "audio/ogg";
            case "wasm": return "application/wasm";
            case "txt": return "text/plain";
            default: return "application/octet-stream";
        }
    }

    static boolean istText(String typ) { return typ.startsWith("text/") || typ.equals("application/json") || typ.equals("application/manifest+json") || typ.equals("image/svg+xml"); }

    /** Nur harmlose Zeichen im Dateinamen, den die Seite vorschlägt. */
    static String name(String n) {
        String s = n == null ? "" : n.replaceAll("[^A-Za-z0-9ÄÖÜäöüß._ -]", "_").trim();
        while (s.startsWith(".")) s = s.substring(1);
        return s.isEmpty() ? "eternity.json" : s.length() > 80 ? s.substring(s.length() - 80) : s;
    }
}
