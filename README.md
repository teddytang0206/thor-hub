# Thor-Hub

Steckbriefe für Dual-Screen-Mods, Recomps und Apps auf dem AYN Thor. Zu jedem Mod steht dort, was man zum Installieren braucht, ob er etwas kostet, ob der Code offen ist und welche Fehler bekannt sind.

- Live: https://teddytang0206.github.io/thor-hub/

## Stand

MVP V1 mit fünf von Hand angelegten Steckbriefen: Dusklight, Pokémon Emerald, The Minish Cap, Black Ops II (T6 Requiem) und Stardew Valley. Dazu kommen jede Woche automatisch neue Mods, Recomps und Thor-Apps von GitHub. Der Installationshelfer ist in dieser Version aus, weil er nur in einer Claude-Artifact-Seite läuft.

Der Hub stellt keine Mod-Dateien bereit. Alle Downloads laufen über die Originalquellen.

## Aufbau

| Datei | Inhalt |
|---|---|
| `index.html` | Startseite (Landingpage, DE/EN) |
| `hub.html`, `styles.css` | Hub mit Suche und Steckbriefen, Gestaltung |
| `app.js` | Übersicht, Steckbrief-Ansicht, Abhak-Liste, Helfer (mit Plan B) |
| `search.js` | Suche ohne KI, verträgt Tippfehler |
| `data/steckbriefe.json` | Die fünf Steckbriefe, von Hand gepflegt |
| `images/`, `logo.svg` | Eigene Pixel-Art-Bilder, keine Originalgrafiken der Spiele |
| `fonts/` | Pixelschriften Press Start 2P und Pixelify Sans (SIL Open Font License), lokal statt über Google Fonts |
| `tests/` | Suchtest (Node) und Render-Check (Playwright) |

## Funktionen

- Suche nach Spielnamen (auch mit Tippfehlern) und nach Begriffen aus Beschreibung und Voraussetzungen
- Filter nach Typ (Dual-Screen-Mod, Recomp, App)
- Deutsch und Englisch, helles und dunkles Design (Wahl wird nur lokal im Browser gespeichert)
- FAQ unter `#faq`, Datenschutzhinweise unter `#datenschutz`
- Keine Cookies, kein Tracking, keine Inhalte von Drittanbietern

## Neue Mods kommen automatisch

Jeden Montag und Donnerstag läuft die GitHub Action „Neue Mods suchen“ (`.github/workflows/neue-mods.yml`). Sie sucht auf GitHub nach Repos zu AYN Thor, Dual Screen und Recomps und nimmt passende ohne Prüfung auf. Der Steckbrief entsteht nur aus GitHub-Daten, ohne KI. Von Hand angelegte Steckbriefe bleiben unverändert.

- Von Hand starten: im Repo unter **Actions → Neue Mods suchen → Run workflow**
- Einen Mod wieder loswerden: seine Repo-Adresse in `data/sperrliste.json` eintragen, beim nächsten Lauf verschwindet er
- Filter anpassen (Sterne, Alter, Suchbegriffe): `CONFIG` oben in `scripts/discover.mjs`

Automatische Einträge sind auf der Seite als „automatisch · nicht geprüft“ markiert und zeigen einen Warnhinweis. Ihr Bild zeichnet `scripts/pixelart.mjs` selbst: Das Motiv richtet sich nach Typ und Stichwörtern (zum Beispiel Zug, Boot, Burg, Chip, App-Raster), Farben und Details kommen aus dem Namen. Ein von Hand gezeichnetes Bild in `images/` ersetzt es jederzeit und bleibt erhalten.

## Lokal starten

```bash
python3 -m http.server 8000
# dann http://localhost:8000 öffnen
```

Die Seite lädt die Steckbriefe per `fetch`, deshalb funktioniert ein Doppelklick auf `hub.html` nicht.

## Tests

```bash
node tests/search.test.js
node tests/discover.test.mjs
python3 tests/render_check.py   # braucht: pip install playwright && playwright install chromium
```

## Einen Steckbrief ändern

Alles steht in `data/steckbriefe.json`. Texte stehen dort als `{"de": "…", "en": "…"}`, damit der Sprachumschalter beide Fassungen anzeigen kann. Ein eigenes Bild kommt nach `images/` und wird im Feld `bild` eingetragen. Wenn ein Steckbrief gegen die Quelle geprüft ist, kommt das Datum in `pruefdatum` (Format `2026-11-30`). Die Seite zeigt dann „geprüft am …“ statt „Entwurf“.

## Mit KI gebaut

Planung, Code und Steckbrief-Entwürfe hat Claude (Opus 5.5) erstellt. Entschieden und korrigiert hat ein Mensch.
