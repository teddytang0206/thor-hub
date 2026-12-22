# Installationshelfer einrichten (Cloudflare Worker + Gemini)

Der Helfer auf GitHub Pages fragt nicht direkt Gemini, sondern diesen Worker. Nur der Worker kennt den API-Key.

```
Thor-Hub (GitHub Pages)  →  Worker (Cloudflare, Key als Secret)  →  Gemini-API (Google)
   schickt: Steckbrief-ID, Frage, Sprache      baut den Prompt aus den Steckbriefen
```

## 1. Worker anlegen (ohne Programm, im Browser)

1. Bei [dash.cloudflare.com](https://dash.cloudflare.com) ein kostenloses Konto anlegen.
2. **Workers & Pages** → **Erstellen** → **Worker erstellen** → Name `thor-hub-helfer` → **Bereitstellen**.
3. **Code bearbeiten**, den Inhalt von `worker.js` komplett einfügen, **Bereitstellen**.

## 2. Key eintragen

1. Im Worker: **Einstellungen** → **Variablen und Geheimnisse** → **Hinzufügen**.
2. Typ **Geheimnis**, Name `GEMINI_API_KEY`, Wert = dein Key aus Google AI Studio. Speichern.
3. Der Key gehört nur dorthin, nie ins Repo und nicht in den Chat.

Optional als normale Variable: `GEMINI_MODEL`. Standard ist `gemini-3.5-flash-lite`. Welche Modelle es gibt, zeigt Google AI Studio.

## 3. Adresse an den Hub geben

Die Adresse des Workers steht oben im Dashboard, z. B. `https://thor-hub-helfer.<dein-name>.workers.dev`.
In `app.js` kommt sie in `HELPER_URL`. Danach ist der Helfer auf GitHub Pages an.

## Schutz

- Der Worker nimmt nur Anfragen von `https://teddytang0206.github.io` an.
- Er beantwortet nur Fragen zu Steckbriefen, die es im Hub gibt. Den Prompt baut er selbst.
- Höchstens 6 Fragen pro Minute und Besucher. Wer mit `wrangler` bereitstellt, bekommt dafür die Begrenzung aus `wrangler.toml`; sonst greift eine einfachere Begrenzung im Code.
- Solange in Google AI Studio kein Zahlungskonto verknüpft ist, bleibt die Gemini-API in der kostenlosen Stufe. Ist das Tageskontingent aufgebraucht, zeigt der Hub wieder die bekannten Fehler.

## Abschalten

`HELPER_URL` in `app.js` wieder leer setzen. Der Hub fällt dann auf Plan B zurück.
