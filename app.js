/* Thor-Hub · Version 1 (MVP)
 * Ansichten: Übersicht (#) und Steckbrief (#<id>), Sprache DE/EN.
 * Daten: data/steckbriefe.json (von Hand gepflegt, Texte als {de, en}).
 * Helfer: eigener Worker (HELPER_URL, Gemini) oder Artifact-Fähigkeit „sample“ (Claude fragen);
 *         fehlt beides, greift Plan B.
 */
(function () {
  "use strict";

  const main = document.getElementById("main");
  const ON_PAGES = /\.github\.io$/.test(location.hostname);
  const REPO = "https://github.com/teddytang0206/thor-hub";
  // Adresse des Cloudflare Workers. Leer = Helfer auf GitHub Pages aus (Plan B).
  const HELPER_URL = "https://thor-hub-helfer.c-tang-472.workers.dev";
  const LANG_KEY = "thorhub-lang";
  const THEME_KEY = "thorhub-theme";
  const state = { entries: [], byId: new Map(), query: "", checks: new Map(), sample: undefined, abort: null, lang: initialLang(),
    filter: { typ: "all" }, sort: "default" };

  /* ---------- Sprache ---------- */
  const I18N = {
    de: {
      tagline: "Dual-Screen-Mods, Recomps und Apps für den AYN Thor",
      lead: "Für jeden Mod steht hier, was du zum Installieren brauchst, ob er etwas kostet und ob der Code offen liegt. Wenn er nicht startet, schau in die Liste der bekannten Fehler.",
      searchLabel: "Spiel suchen", searchPh: "z. B. Minish Cap, Stardew, BO2",
      countAll: n => `${n} Mods, Recomps und Apps`, countHits: n => n === 1 ? "1 Treffer" : `${n} Treffer`,
      didYouMean: "Kein genauer Treffer. Meintest du ", none: "Noch nicht im Hub. Prüf die Schreibweise oder schau später wieder vorbei.",
      gridLabel: "Mods, Recomps und Apps", chipsLabel: "Kennzeichen",
      type: { "dual-screen-mod": "Dual-Screen-Mod", recomp: "Recomp", app: "App" },
      cost: { free: "kostenlos", patreon: "Patreon", none_mentioned: "keine Bezahlung erwähnt" },
      os: { yes: "Open Source", unclear: "Open Source: unklar", no: "kein Open Source" },
      checked: d => "geprüft am " + d, autoChip: "automatisch · nicht geprüft",
      back: "← Alle Mods",
      asOf: d => `Stand ${d}. Im Zweifel gilt die Originalquelle.`,
      autoNotice: (d, stars, active) => `Automatisch aus GitHub-Daten erstellt (Stand ${d}) und von niemandem geprüft. ${stars} Sterne auf GitHub, zuletzt aktiv am ${active}. Lies vor der Installation die README und lade nur aus der Originalquelle.`,
      checkNote: "Prüfnotiz: ",
      needs: "Du brauchst", progress: (a, b) => `${a} von ${b} erledigt`, toSource: "Zur Originalquelle ↗", license: "Lizenz: ",
      obtainium: "Zu Obtainium hinzufügen ↗", obtainiumHint: "Obtainium installiert die App direkt aus den GitHub-Releases und meldet Updates. Dafür muss Obtainium auf deinem Gerät installiert sein.",
      errors: "Bekannte Fehler", noErrors: "Die Quelle nennt bisher keine bekannten Fehler. Nutze den Helfer oder frag im Entwickler-Thread.",
      cause: "Ursache: ", source: "Quelle: ",
      status: { solved: "Lösung bekannt", open: "offen", limitation: "Einschränkung", note: "Hinweis" },
      helper: "Installationshelfer", helperLabel: "Dein Problem",
      helperPh: "z. B. „Die Texte fehlen, ich nutze eine deutsche ROM.“",
      helperHint: "Beschreibe Fehlermeldung, Version oder ROM-Region. Der Helfer antwortet nur aus diesem Steckbrief.",
      helperPrivacy: "Deine Frage geht an Google Gemini. Gib keine persönlichen Daten ein.",
      ask: "Helfer fragen", thinking: "Helfer sucht im Steckbrief", wait: "Moment, ich schaue nach",
      offPages: "In dieser öffentlichen Version ist der Helfer noch ausgeschaltet. Er läuft bisher nur in einer Testversion.",
      offHere: "Der Helfer ist hier gerade nicht verfügbar.", off: "Helfer aus",
      offBody: ["Schau unten unter „Bekannte Fehler“. Steht dein Problem nicht dabei, frag im ", "Entwickler-Thread", " nach."],
      empty: "Bitte beschreibe zuerst dein Problem.", hintLabel: "Hinweis",
      rate: "Gerade zu viele Anfragen. Bitte in einer Minute noch einmal versuchen.", parse: "Die Antwort war unvollständig. Bitte noch einmal fragen.",
      fail: "Der Helfer konnte nicht antworten.", failTail: " Bis dahin helfen die bekannten Fehler oder der ", errLabel: "Fehler",
      more: "Mehr dazu: ", knownErr: id => `Bekannter Fehler ${id}`, askThread: ["Frag im ", "Entwickler-Thread", " nach. Dort lesen die Entwickler mit."],
      kinds: { loesung: "Lösung", offen: "Bekannt, noch ohne Lösung", rueckfrage: "Rückfrage", unbekannt: "Unbekannt" },
      loadFail: "Die Steckbriefe konnten nicht geladen werden. Bitte Seite neu laden.",
      navHub: "Hub", skip: "Zum Inhalt springen", langGroup: "Sprache",
      footer: "Der Thor-Hub stellt keine Dateien bereit. Downloads laufen immer über die Originalquelle. Neue Mods kommen jede Woche automatisch dazu und werden nicht von Hand geprüft. Die Bilder sind eigene Pixel-Art-Motive, keine Originalgrafiken der Spiele.",
      answerLang: "Deutsch", du: "per Du",
      sortLabel: "Sortieren", sorts: { default: "Empfohlen", new: "Neu", popular: "Beliebt", az: "A–Z" },
      stars: n => `${n} Sterne`, active: d => `aktiv ${d}`, statStars: "Sterne", statActive: "zuletzt aktiv", autoBadge: "Auto", autoTip: "Automatisch aufgenommen, nicht geprüft", staleTip: "Seit über einem Jahr keine Änderung",
      suggest: "Projekt fehlt? Vorschlagen ↗",
      filterLabel: "Filter", typeAll: "Alle", typePlural: { "dual-screen-mod": "Dual-Screen-Mods", recomp: "Recomps", app: "Apps" },
      countFiltered: (n, m) => `${n} von ${m} Einträgen`, textHits: k => k === 1 ? " · 1 davon über Beschreibung oder Voraussetzungen" : ` · ${k} davon über Beschreibung oder Voraussetzungen`,
      noneFiltered: "Mit diesen Filtern gibt es keinen Treffer.",
      themeLight: "Hell", themeDark: "Dunkel", themeLabel: "Design wechseln",
      faqTitle: "FAQ", privacyTitle: "Datenschutz", backHome: "← Zurück zum Hub", aboutLink: "Was ist der Thor-Hub?",
      newHere: "Neu hier?", allQuestions: "Alle Fragen →", faqTop: [0, 3, 1],
      guideTitle: "Schritt für Schritt", stepWord: "Schritt", stepsDone: (a, b) => `${a} von ${b} Schritten`,
      guideGenericNote: "Allgemeine Anleitung. Die genauen Schritte stehen in der README der Originalquelle.",
      guideGeneric: [
        "Prüfe oben unter „Du brauchst“, ob du alles hast.",
        "Öffne die Originalquelle und lies die README. Dort steht, was das Projekt genau verlangt.",
        "Lade unter „Releases“ die neueste Version herunter, meistens eine APK-Datei. Lade sie nur von dort.",
        "Sichere deine Spielstände, bevor du etwas an einem Spiel veränderst.",
        "Installiere die APK. Fragt Android nach, erlaube die Installation aus deinem Browser oder Dateimanager.",
        "Starte die App und folge den Hinweisen beim ersten Start.",
        "Klappt etwas nicht, schau unten unter „Bekannte Fehler“ oder frag im Entwickler-Thread."
      ],
      faqLead: "Kurze Antworten auf die Fragen, die am häufigsten kommen.",
      faq: [
        ["Was ist der Thor-Hub?", "Eine Sammlung von Steckbriefen zu Dual-Screen-Mods, Recomps und Apps für den AYN Thor. Pro Eintrag steht, was du zum Installieren brauchst, ob er etwas kostet, ob der Code offen liegt und welche Fehler bekannt sind."],
        ["Woher kommen die Einträge?", "Fünf Steckbriefe wurden von Hand aus den Originalquellen zusammengefasst. Alle weiteren nimmt ein Skript einmal pro Woche automatisch von GitHub auf. Diese Einträge sind als „automatisch · nicht geprüft“ markiert."],
        ["Kann ich hier Mods herunterladen?", "Nein. Der Hub stellt keine Dateien bereit. Jeder Button führt zur Originalquelle, meistens zu den Releases auf GitHub."],
        ["Ist ein Mod sicher, wenn er hier steht?", "Das kann der Hub nicht garantieren, vor allem nicht bei automatisch aufgenommenen Einträgen. Lies vor der Installation die README, lade nur aus der Originalquelle und sichere vorher deine Spielstände."],
        ["Was bedeuten die Labels?", "Ein Dual-Screen-Mod erweitert ein Spiel um den zweiten Bildschirm. Ein Recomp ist ein Spiel, das nativ auf Android läuft. Eine App ist ein Werkzeug für den Thor selbst. „Keine Bezahlung erwähnt“ heißt, dass die Quelle keinen Preis und kein Patreon nennt."],
        ["Woher bekomme ich ROMs oder Spieldateien?", "Nicht über den Hub. Die meisten Projekte setzen voraus, dass du das Spiel besitzt und deine eigene Kopie verwendest. Was genau nötig ist, steht im Steckbrief unter „Du brauchst“."],
        ["Wie installiere ich einen Mod?", "Jeder Steckbrief hat den Abschnitt „Schritt für Schritt“. Bei den von Hand gepflegten Einträgen stammen die Schritte aus der Installationsanleitung der Originalquelle, bei automatisch aufgenommenen ist es eine allgemeine Anleitung. Erledigte Schritte kannst du abhaken."],
        ["Was ist der Knopf „Zu Obtainium hinzufügen“?", "Obtainium ist eine kostenlose Android-App, die Apps direkt aus ihren GitHub-Releases installiert und dich bei neuen Versionen benachrichtigt. Der Knopf erscheint bei Projekten, die eine APK auf GitHub anbieten, und öffnet das Projekt in Obtainium."],
        ["Was finde ich mit der Suche?", "Spielnamen, auch mit Tippfehlern, dazu Begriffe aus Beschreibung und Voraussetzungen, zum Beispiel „Cinderbox“ oder „ROM“. Mit dem Filter grenzt du nach Typ ein: Dual-Screen-Mods, Recomps oder Apps."],
        ["Ein Mod fehlt oder ein Eintrag stimmt nicht.", "Über „Projekt fehlt? Vorschlagen“ auf der Startseite öffnest du ein kurzes Formular auf GitHub. Fehler in einem Eintrag meldest du dort ebenfalls als Issue."],
        ["Was bedeuten „Sterne“ und „aktiv“?", "„Sterne“ ist die Zahl der Sterne auf GitHub, also wie viele Leute das Projekt markiert haben. „aktiv“ zeigt, wann zuletzt etwas am Projekt geändert wurde. Ist das über ein Jahr her, wird das Label gelb, das Projekt wird dann vermutlich nicht mehr gepflegt."],
        ["Warum sehe ich keine Original-Cover?", "Cover und Spielfiguren sind urheberrechtlich geschützt. Die Bilder hier sind eigene Pixel-Art-Motive, die das Spiel nur andeuten."],
        ["Wo ist der Installationshelfer?", "Er läuft bisher nur in einer Testversion und ist auf dieser Seite ausgeschaltet. Bis dahin helfen die bekannten Fehler im Steckbrief und der Entwickler-Thread."]
      ],
      faqRepo: "Zum GitHub-Repository ↗",
      privacyLead: "Kurz gesagt: keine Konten, keine Cookies, kein Tracking, keine Werbung.",
      privacy: [
        ["Hosting", "Die Seite liegt bei GitHub Pages, einem Dienst von GitHub, Inc. (USA). Beim Aufruf verarbeitet GitHub technisch nötige Daten wie deine IP-Adresse und den Zeitpunkt, um die Seite auszuliefern und vor Missbrauch zu schützen. Dafür gilt die Datenschutzerklärung von GitHub."],
        ["Schriften und Bilder", "Alle Schriften und Bilder liegen auf demselben Server wie die Seite. Es werden keine Inhalte von Google oder anderen Drittanbietern nachgeladen."],
        ["Was in deinem Browser gespeichert wird", "Deine Wahl der Sprache und des Designs (hell oder dunkel) speichert der Browser lokal im sogenannten localStorage. Diese Werte verlassen dein Gerät nicht, und du kannst sie in den Browser-Einstellungen löschen. Was du in „Du brauchst“ abhakst, wird nicht gespeichert."],
        ["Links zu anderen Seiten", "Steckbriefe verlinken auf externe Seiten wie GitHub. Der Knopf „Zu Obtainium hinzufügen“ führt über eine Weiterleitungsseite des Obtainium-Projekts. Dort gelten jeweils deren eigene Datenschutzbestimmungen."],
        ["Fragen zum Datenschutz", "Schreib ein Issue im GitHub-Repository des Thor-Hub."]
      ],
      privacyHelper: ["Installationshelfer", "Wenn du den Helfer fragst, gehen deine Frage, die Sprache und der Name des Steckbriefs über einen eigenen Dienst bei Cloudflare, Inc. (USA) an die Gemini-API von Google (USA). Der Helfer nutzt die kostenlose Stufe der Gemini-API. Google darf Fragen und Antworten dort laut seinen Bedingungen auch zur Verbesserung seiner Produkte verwenden. Gib deshalb keine persönlichen Daten ein. Der Thor-Hub selbst speichert deine Fragen nicht."],
      faqHelperOn: "Auf jeder Steckbrief-Seite unter „Installationshelfer“. Er antwortet nur aus dem Steckbrief und sagt „unbekannt“, wenn die Antwort dort nicht steht. Deine Frage geht dafür an Google Gemini, Details stehen im Datenschutz.",
      privacyGithub: "Datenschutzerklärung von GitHub ↗", privacyAsOf: "Stand: Dezember 2026"
    },
    en: {
      tagline: "Dual-screen mods, recomps and apps for the AYN Thor",
      lead: "For every mod you'll find what you need to install it, whether it costs anything and whether the code is open. If it won't start, check the list of known issues.",
      searchLabel: "Search a game", searchPh: "e.g. Minish Cap, Stardew, BO2",
      countAll: n => `${n} mods, recomps and apps`, countHits: n => n === 1 ? "1 result" : `${n} results`,
      didYouMean: "No exact match. Did you mean ", none: "Not in the hub yet. Check the spelling or come back later.",
      gridLabel: "Mods, recomps and apps", chipsLabel: "Labels",
      type: { "dual-screen-mod": "Dual-screen mod", recomp: "Recomp", app: "App" },
      cost: { free: "free", patreon: "Patreon", none_mentioned: "no payment mentioned" },
      os: { yes: "Open source", unclear: "Open source: unclear", no: "Not open source" },
      checked: d => "checked " + d, autoChip: "automatic · not checked",
      back: "← All mods",
      asOf: d => `As of ${d}. If in doubt, the original source wins.`,
      autoNotice: (d, stars, active) => `Created automatically from GitHub data (as of ${d}) and not checked by anyone. ${stars} stars on GitHub, last active on ${active}. Read the README before installing and only download from the original source.`,
      checkNote: "Note: ",
      needs: "You need", progress: (a, b) => `${a} of ${b} done`, toSource: "Go to original source ↗", license: "License: ",
      obtainium: "Add to Obtainium ↗", obtainiumHint: "Obtainium installs the app straight from the GitHub releases and tells you about updates. Obtainium needs to be installed on your device.",
      errors: "Known issues", noErrors: "The source doesn't list any known issues yet. Try the helper or ask in the developer thread.",
      cause: "Cause: ", source: "Source: ",
      status: { solved: "fix known", open: "open", limitation: "limitation", note: "note" },
      helper: "Install helper", helperLabel: "Your problem",
      helperPh: "e.g. \"Text is missing, I'm using a German ROM.\"",
      helperHint: "Describe the error message, version or ROM region. The helper only answers from this page.",
      helperPrivacy: "Your question is sent to Google Gemini. Don't enter personal data.",
      ask: "Ask the helper", thinking: "Helper is checking this page", wait: "One moment",
      offPages: "The helper is switched off in this public version. So far it only runs in a test version.",
      offHere: "The helper isn't available here right now.", off: "Helper off",
      offBody: ["Check \"Known issues\" below. If your problem isn't there, ask in the ", "developer thread", "."],
      empty: "Please describe your problem first.", hintLabel: "Note",
      rate: "Too many requests right now. Please try again in a minute.", parse: "The answer came back incomplete. Please ask again.",
      fail: "The helper couldn't answer.", failTail: " Until then, the known issues or the ", errLabel: "Error",
      more: "More: ", knownErr: id => `Known issue ${id}`, askThread: ["Ask in the ", "developer thread", ". The developers read along there."],
      kinds: { loesung: "Fix", offen: "Known, no fix yet", rueckfrage: "Question", unbekannt: "Unknown" },
      loadFail: "The mod pages couldn't be loaded. Please reload.",
      navHub: "Hub", skip: "Skip to content", langGroup: "Language",
      footer: "The Thor-Hub doesn't host any files. Downloads always go through the original source. New mods are added automatically every week and aren't checked by hand. The images are original pixel art, not artwork from the games.",
      answerLang: "English", du: "in a casual tone",
      sortLabel: "Sort", sorts: { default: "Recommended", new: "New", popular: "Popular", az: "A–Z" },
      stars: n => `${n} stars`, active: d => `active ${d}`, statStars: "Stars", statActive: "last active", autoBadge: "Auto", autoTip: "Added automatically, not checked", staleTip: "No changes in over a year",
      suggest: "Missing a project? Suggest it ↗",
      filterLabel: "Filter", typeAll: "All", typePlural: { "dual-screen-mod": "Dual-screen mods", recomp: "Recomps", app: "Apps" },
      countFiltered: (n, m) => `${n} of ${m} entries`, textHits: k => k === 1 ? " · 1 of them via description or requirements" : ` · ${k} of them via description or requirements`,
      noneFiltered: "No results with these filters.",
      themeLight: "Light", themeDark: "Dark", themeLabel: "Switch theme",
      faqTitle: "FAQ", privacyTitle: "Privacy", backHome: "← Back to the hub", aboutLink: "What is the Thor-Hub?",
      newHere: "New here?", allQuestions: "All questions →", faqTop: [0, 3, 1],
      guideTitle: "Step by step", stepWord: "Step", stepsDone: (a, b) => `${a} of ${b} steps`,
      guideGenericNote: "General guide. The exact steps are in the original source's README.",
      guideGeneric: [
        "Check \"You need\" above to make sure you have everything.",
        "Open the original source and read the README. It says what exactly the project needs.",
        "Download the latest version under \"Releases\", usually an APK file. Only download it from there.",
        "Back up your saves before you change anything about a game.",
        "Install the APK. If Android asks, allow installing from your browser or file manager.",
        "Launch the app and follow the prompts on first start.",
        "If something doesn't work, check \"Known issues\" below or ask in the developer thread."
      ],
      faqLead: "Short answers to the questions that come up most.",
      faq: [
        ["What is the Thor-Hub?", "A collection of pages about dual-screen mods, recomps and apps for the AYN Thor. Each entry shows what you need to install it, whether it costs anything, whether the code is open and which issues are known."],
        ["Where do the entries come from?", "Five pages were summarised by hand from the original sources. Everything else is added automatically from GitHub by a script once a week. Those entries are marked \"automatic · not checked\"."],
        ["Can I download mods here?", "No. The hub doesn't host any files. Every button leads to the original source, usually the releases on GitHub."],
        ["Is a mod safe because it's listed here?", "The hub can't guarantee that, especially not for entries added automatically. Read the README before installing, only download from the original source and back up your saves first."],
        ["What do the labels mean?", "A dual-screen mod adds the second screen to a game. A recomp is a game that runs natively on Android. An app is a tool for the Thor itself. \"No payment mentioned\" means the source names no price and no Patreon."],
        ["Where do I get ROMs or game files?", "Not from the hub. Most projects expect you to own the game and use your own copy. What exactly you need is listed under \"You need\" on each page."],
        ["How do I install a mod?", "Every page has a \"Step by step\" section. For the hand-made entries the steps come from the original source's install instructions; automatic entries get a general guide. You can tick off steps as you go."],
        ["What is the \"Add to Obtainium\" button?", "Obtainium is a free Android app that installs apps straight from their GitHub releases and notifies you about new versions. The button shows up for projects that offer an APK on GitHub and opens the project in Obtainium."],
        ["What does the search find?", "Game names, typos included, plus words from the description and requirements, for example \"Cinderbox\" or \"ROM\". The filter narrows things down by type: dual-screen mods, recomps or apps."],
        ["A mod is missing or an entry is wrong.", "\"Missing a project? Suggest it\" on the start page opens a short form on GitHub. You can report mistakes in an entry there as an issue too."],
        ["What do \"stars\" and \"active\" mean?", "\"Stars\" is the number of stars on GitHub, i.e. how many people bookmarked the project. \"active\" shows when the project last changed. If that was over a year ago, the label turns yellow; the project is probably no longer maintained."],
        ["Why are there no original covers?", "Covers and game characters are protected by copyright. The images here are original pixel art that only hints at each game."],
        ["Where is the install helper?", "So far it only runs in a test version and is switched off on this site. Until then, the known issues on each page and the developer thread are the way to go."]
      ],
      faqRepo: "Go to the GitHub repository ↗",
      privacyLead: "In short: no accounts, no cookies, no tracking, no ads.",
      privacy: [
        ["Hosting", "This site is hosted on GitHub Pages, a service of GitHub, Inc. (USA). When you visit, GitHub processes technically necessary data such as your IP address and the time of access to deliver the site and protect it from abuse. GitHub's privacy statement applies."],
        ["Fonts and images", "All fonts and images are served from the same server as the site. Nothing is loaded from Google or other third parties."],
        ["What's stored in your browser", "Your language and theme choice (light or dark) are kept locally by your browser in localStorage. These values never leave your device, and you can delete them in your browser settings. What you tick under \"You need\" isn't stored."],
        ["Links to other sites", "Mod pages link to external sites such as GitHub. The \"Add to Obtainium\" button goes through a redirect page run by the Obtainium project. Their own privacy policies apply there."],
        ["Privacy questions", "Open an issue in the Thor-Hub's GitHub repository."]
      ],
      privacyHelper: ["Install helper", "When you ask the helper, your question, the language and the name of the page go through a small service at Cloudflare, Inc. (USA) to Google's Gemini API (USA). The helper uses the free tier of the Gemini API. Under Google's terms, questions and answers there may also be used to improve Google's products. So please don't enter personal data. The Thor-Hub itself doesn't store your questions."],
      faqHelperOn: "On every mod page under \"Install helper\". It only answers from that page and says \"unknown\" when the answer isn't there. Your question is sent to Google Gemini for this; see the privacy page for details.",
      privacyGithub: "GitHub privacy statement ↗", privacyAsOf: "As of December 2026"
    }
  };
  const t = key => I18N[state.lang][key];
  const tr = v => (v && typeof v === "object" && !Array.isArray(v)) ? (v[state.lang] || v.de || "") : (v == null ? "" : v);

  function initialLang() {
    try { const s = localStorage.getItem(LANG_KEY); if (s === "de" || s === "en") return s; } catch (_) {}
    return /^de\b/i.test(navigator.language || "") ? "de" : "en";
  }
  function setLang(lang) {
    if (lang === state.lang) return;
    state.lang = lang;
    try { localStorage.setItem(LANG_KEY, lang); } catch (_) {}
    applyChrome();
    if (state.entries.length) route();
  }
  /* ---------- Hell/Dunkel ---------- */
  function currentTheme() { return document.documentElement.dataset.theme === "light" ? "light" : "dark"; }
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(THEME_KEY, theme); } catch (_) {}
    applyChrome();
  }

  // Seitenrahmen (Navigation, Fußzeile, Sprachknöpfe) übersetzen
  function applyChrome() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
    const grp = document.querySelector(".lang");
    if (grp) grp.setAttribute("aria-label", t("langGroup"));
    document.querySelectorAll(".lang [data-lang]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lang === state.lang)));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", currentTheme() === "light" ? "#efe6cf" : "#141228");
    const tb = document.querySelector("[data-theme-toggle]");
    if (tb) {
      const light = currentTheme() === "light";
      tb.textContent = light ? "☾ " + t("themeDark") : "☀ " + t("themeLight");
      tb.setAttribute("aria-label", t("themeLabel"));
      tb.setAttribute("aria-pressed", String(light));
    }
  }

  /* ---------- kleine DOM-Helfer (kein innerHTML für fremde Texte) ---------- */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
    return el;
  }
  const ext = (href, label, cls) => h("a", { href, target: "_blank", rel: "noopener noreferrer", class: cls }, label);
  function fmtDate(iso) {
    const d = new Date(iso + "T12:00:00");
    return isNaN(d) ? iso : d.toLocaleDateString(state.lang === "en" ? "en-GB" : "de-DE");
  }
  function fmtShort(iso) {
    const d = new Date(iso + "T12:00:00");
    return isNaN(d) ? iso : d.toLocaleDateString(state.lang === "en" ? "en-GB" : "de-DE", { month: "2-digit", year: "numeric" });
  }
  const picture = (e, cls) => e.bild ? h("img", { class: cls, src: e.bild, alt: tr(e.bild_alt), width: "320", height: "180", loading: "lazy", decoding: "async" }) : null;

  /* ---------- Labels ---------- */
  function chips(e) {
    const list = h("ul", { class: "chips", "aria-label": t("chipsLabel") });
    list.append(h("li", { class: "chip type" }, t("type")[e.typ] || e.typ));
    list.append(h("li", { class: "chip " + (e.kosten === "free" ? "ok" : e.kosten === "patreon" ? "warn" : "") }, t("cost")[e.kosten] || e.kosten));
    list.append(h("li", { class: "chip " + (e.open_source === "yes" ? "ok" : "warn") }, t("os")[e.open_source] || e.open_source));
    if (typeof e.sterne === "number") list.append(h("li", { class: "chip meta" }, t("stars")(e.sterne)));
    if (e.zuletzt_aktiv) {
      const stale = Date.now() - Date.parse(e.zuletzt_aktiv) > 365 * 864e5;
      list.append(h("li", { class: "chip meta" + (stale ? " warn" : ""), title: stale ? t("staleTip") : null }, t("active")(fmtShort(e.zuletzt_aktiv))));
    }
    if (e.pruefdatum) list.append(h("li", { class: "chip ok" }, t("checked")(fmtDate(e.pruefdatum))));
    else if (e.auto) list.append(h("li", { class: "chip warn" }, t("autoChip")));
    return list;
  }

  const textOf = e => [tr(e.kurz), ...(e.du_brauchst || []).map(tr), ...(e.anleitung || []).map(tr), e.mod_name, t("type")[e.typ] || "", tr(e.lizenz)].join(" ");

  /* ---------- Übersicht ---------- */
  function renderOverview() {
    document.title = "Thor-Hub";
    const input = h("input", { id: "q", type: "search", autocomplete: "off", spellcheck: "false", placeholder: t("searchPh"), "aria-describedby": "status" });
    input.value = state.query;
    const status = h("p", { id: "status", class: "status", role: "status", "aria-live": "polite" });
    const grid = h("ul", { class: "grid", "aria-label": t("gridLabel") });
    const f = state.filter;
    const filterActive = () => f.typ !== "all";
    const pass = e => f.typ === "all" || e.typ === f.typ;

    // Filterleiste: Typ (eine Auswahl)
    const typen = ["all", "dual-screen-mod", "recomp", "app"].filter(x => x === "all" || state.entries.some(e => e.typ === x));
    const typeBtns = typen.map(x => h("button", { type: "button", class: "fchip", "aria-pressed": String(f.typ === x),
      onclick: () => { f.typ = x; syncFilters(); update(); } }, x === "all" ? t("typeAll") : t("typePlural")[x]));
    function syncFilters() {
      typeBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(f.typ === typen[i])));
    }
    const filters = h("div", { class: "filters", role: "group", "aria-label": t("filterLabel") },
      h("span", { class: "flabel" }, t("filterLabel")), typeBtns);
    const sortSel = pixelSelect("sort", t("sortLabel"), t("sorts"), state.sort, v => { state.sort = v; update(); });
    const sortBar = h("div", { class: "sortbar" },
      h("span", { id: "sort-label", class: "flabel" }, t("sortLabel")), sortSel,
      ext(REPO + "/issues/new?template=projekt-vorschlagen.yml", t("suggest"), "suggest"));
    const sorters = {
      new: (a, b) => (b.entwurf_vom || "").localeCompare(a.entwurf_vom || ""),
      popular: (a, b) => (b.sterne ?? -1) - (a.sterne ?? -1),
      az: (a, b) => a.spiel.localeCompare(b.spiel, state.lang),
    };

    function update() {
      state.query = input.value;
      const r = window.ThorSearch.search(state.query, state.entries, { textOf });
      let list = r.results.filter(pass);
      if (sorters[state.sort] && r.mode !== "suggest") list = list.slice().sort(sorters[state.sort]);
      grid.replaceChildren(...list.map(tile));
      status.replaceChildren();
      const hits = list.filter(e => r.results.indexOf(e) >= r.results.length - r.textHits).length;
      if (r.mode === "suggest" && list.length) {
        status.append(t("didYouMean"),
          h("button", { class: "linkish", type: "button", onclick: () => { location.hash = r.suggestion.id; } }, r.suggestion.spiel), "?");
      } else if (r.mode === "none") status.append(t("none"));
      else if (!list.length) status.append(t("noneFiltered"));
      else if (filterActive()) status.append(t("countFiltered")(list.length, state.entries.length), hits ? t("textHits")(hits) : "");
      else if (r.mode === "all") status.append(t("countAll")(list.length));
      else status.append(t("countHits")(list.length), hits ? t("textHits")(hits) : "");
    }
    input.addEventListener("input", update);
    syncFilters();

    main.replaceChildren(
      h("div", { class: "brand" }, h("img", { class: "logo", src: "logo.svg", alt: "", width: "44", height: "44" }),
        h("h1", { tabindex: "-1" }, "Thor-Hub"), h("span", { class: "tag" }, t("tagline"))),
      h("p", { class: "lead" }, t("lead")),
      h("aside", { class: "newhere", "aria-labelledby": "newhere-h" },
        h("h2", { id: "newhere-h" }, t("newHere")),
        h("ul", {}, t("faqTop").map(i => h("li", {}, h("a", { href: "#faq-" + (i + 1) }, t("faq")[i][0])))),
        h("a", { class: "all", href: "#faq" }, t("allQuestions"))),
      h("div", { class: "search", role: "search" }, h("label", { for: "q" }, t("searchLabel")), input),
      filters, sortBar, status, grid
    );
    update();
    return main.querySelector("h1");
  }

  // Kachel: nur was beim Stöbern zählt. Typ und „Auto“ als Schilder auf dem Bild, Sterne und Aktivität als Kennzahlen.
  function tile(e) {
    const labels = h("ul", { class: "chips", "aria-label": t("chipsLabel") });
    if (e.kosten === "patreon") labels.append(h("li", { class: "chip warn" }, t("cost").patreon));
    if (e.kosten === "free") labels.append(h("li", { class: "chip ok" }, t("cost").free));
    if (e.open_source === "yes") labels.append(h("li", { class: "chip ok" }, t("os").yes));
    const stale = e.zuletzt_aktiv && Date.now() - Date.parse(e.zuletzt_aktiv) > 365 * 864e5;
    const stats = [];
    if (typeof e.sterne === "number") stats.push(h("div", { class: "stat" }, h("b", {}, String(e.sterne)), h("span", {}, t("statStars"))));
    if (e.zuletzt_aktiv) stats.push(h("div", { class: "stat" + (stale ? " stale" : ""), title: stale ? t("staleTip") : null },
      h("b", {}, fmtShort(e.zuletzt_aktiv)), h("span", {}, t("statActive"))));
    return h("li", {},
      h("a", { class: "tile", href: "#" + e.id },
        h("div", { class: "tile-pic" }, picture(e, "tile-img"),
          h("span", { class: "badge-type" }, t("type")[e.typ] || e.typ),
          e.auto ? h("span", { class: "badge-auto", title: t("autoTip") }, t("autoBadge")) : null),
        h("div", { class: "tile-body" },
          h("h2", {}, e.spiel), h("p", { class: "mod" }, e.mod_name),
          labels.children.length ? labels : null,
          stats.length ? h("div", { class: "tile-stats" }, stats) : null)));
  }

  /* ---------- FAQ und Datenschutz ---------- */
  function renderFaq(openIndex) {
    document.title = t("faqTitle") + " · Thor-Hub";
    const want = Number.isInteger(openIndex) ? openIndex : 0;
    main.replaceChildren(
      h("a", { class: "back", href: "#" }, t("backHome")),
      h("article", { class: "detail page" },
        h("h1", { tabindex: "-1" }, t("faqTitle")),
        h("p", { class: "kurz" }, t("faqLead")),
        h("div", { class: "faq" }, faqItems().map(([q, a], i) =>
          h("details", { class: "card", id: "frage-" + (i + 1), open: i === want ? true : null }, h("summary", {}, q), h("p", {}, a)))),
        h("div", { class: "actions" }, ext(REPO, t("faqRepo"), "btn secondary"))));
    return main.querySelector("h1");
  }
  // Mit eingeschaltetem Helfer: eigener Datenschutzabschnitt und passende FAQ-Antwort
  function privacyItems() {
    const items = t("privacy").slice();
    if (HELPER_URL) items.splice(items.length - 1, 0, t("privacyHelper"));
    return items;
  }
  function faqItems() {
    return HELPER_URL ? t("faq").map(([q, a], i, all) => i === all.length - 1 ? [q, t("faqHelperOn")] : [q, a]) : t("faq");
  }

  function renderPrivacy() {
    document.title = t("privacyTitle") + " · Thor-Hub";
    main.replaceChildren(
      h("a", { class: "back", href: "#" }, t("backHome")),
      h("article", { class: "detail page" },
        h("h1", { tabindex: "-1" }, t("privacyTitle")),
        h("p", { class: "kurz" }, t("privacyLead")),
        privacyItems().map(([head, body]) => h("section", { class: "card" }, h("h2", {}, head), h("p", {}, body))),
        h("div", { class: "actions" },
          ext("https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement", t("privacyGithub"), "btn secondary"),
          ext(REPO + "/issues", "GitHub Issues ↗", "btn secondary")),
        h("p", { class: "hint" }, t("privacyAsOf"))));
    return main.querySelector("h1");
  }

  /* ---------- Steckbrief ---------- */
  function renderDetail(e) {
    document.title = e.spiel + " · Thor-Hub";
    const checks = state.checks.get(e.id) || new Set();
    state.checks.set(e.id, checks);

    const progress = h("span", { class: "progress" });
    const setProgress = () => { progress.textContent = t("progress")(checks.size, e.du_brauchst.length); };
    const needs = h("ul", { class: "checklist" }, e.du_brauchst.map((n, i) => {
      const cb = h("input", { type: "checkbox" });
      cb.checked = checks.has(i);
      cb.addEventListener("change", () => { cb.checked ? checks.add(i) : checks.delete(i); setProgress(); });
      return h("li", {}, h("label", {}, cb, h("span", {}, tr(n))));
    }));
    setProgress();

    const errors = e.bekannte_fehler.length
      ? h("ul", { class: "errors" }, e.bekannte_fehler.map(errorItem))
      : h("p", { class: "empty" }, t("noErrors"));

    const notice = e.auto && !e.pruefdatum ? h("p", { class: "notice" },
      t("autoNotice")(fmtDate(e.entwurf_vom), e.sterne ?? "?", e.zuletzt_aktiv ? fmtDate(e.zuletzt_aktiv) : "?")) : null;

    main.replaceChildren(
      h("a", { class: "back", href: "#" }, t("back")),
      h("article", { class: "detail" },
        picture(e, "hero"),
        h("h1", { tabindex: "-1" }, e.spiel),
        h("p", { class: "mod" }, e.mod_name),
        chips(e),
        h("p", { class: "kurz" }, tr(e.kurz)),
        notice,
        h("section", { class: "card", "aria-labelledby": "needs-h" },
          h("h2", { id: "needs-h" }, t("needs"), progress), needs,
          h("div", { class: "actions" }, ext(e.originalquelle, t("toSource"), "btn"),
            obtainiumUrl(e) ? ext(obtainiumUrl(e), t("obtainium"), "btn secondary") : null),
          obtainiumUrl(e) ? h("p", { class: "hint" }, t("obtainiumHint")) : null,
          e.weitere_quellen.length ? h("ul", { class: "sources" }, e.weitere_quellen.map(s => h("li", {}, ext(s.url, tr(s.titel))))) : null,
          h("p", { class: "hint" }, t("license") + tr(e.lizenz)),
          e.auto ? null : h("p", { class: "hint" }, t("asOf")(fmtDate(e.pruefdatum || e.entwurf_vom)))
        ),
        guideSection(e),
        helperSection(e),
        h("section", { class: "card", "aria-labelledby": "err-h" }, h("h2", { id: "err-h" }, t("errors")), errors)
      )
    );
    return main.querySelector("h1");
  }

  /* ---------- Auswahlliste im Pixel-Design ----------
   * Ersetzt <select>, dessen aufgeklappte Liste der Browser zeichnet und die sich nicht gestalten lässt.
   * Bedienbar mit Maus, Touch und Tastatur (Pfeile, Pos1/Ende, Enter, Esc, Tab).
   */
  function pixelSelect(id, label, options, value, onChange) {
    const keys = Object.keys(options);
    let current = value, active = Math.max(0, keys.indexOf(value));
    const btn = h("button", { type: "button", id, class: "psel-btn", "aria-haspopup": "listbox", "aria-expanded": "false", "aria-labelledby": `${id}-label ${id}` },
      h("span", { class: "psel-val" }, options[current]), h("span", { class: "psel-arrow", "aria-hidden": "true" }, "▼"));
    const list = h("ul", { class: "psel-list", role: "listbox", id: `${id}-list`, tabindex: "-1", "aria-label": label, hidden: true },
      keys.map((k, i) => h("li", { role: "option", id: `${id}-opt-${k}`, "aria-selected": String(k === current), class: k === current ? "sel" : "",
        onclick: () => choose(i), onmousemove: () => highlight(i) }, options[k])));
    const wrap = h("div", { class: "psel" }, btn, list);

    function highlight(i) {
      active = (i + keys.length) % keys.length;
      [...list.children].forEach((li, j) => li.classList.toggle("act", j === active));
      list.setAttribute("aria-activedescendant", `${id}-opt-${keys[active]}`);
      list.children[active].scrollIntoView({ block: "nearest" });
    }
    function open() {
      list.hidden = false; btn.setAttribute("aria-expanded", "true");
      highlight(keys.indexOf(current)); list.focus();
      document.addEventListener("pointerdown", outside, true);
    }
    function close(refocus = true) {
      list.hidden = true; btn.setAttribute("aria-expanded", "false");
      document.removeEventListener("pointerdown", outside, true);
      if (refocus) btn.focus();
    }
    function choose(i) {
      current = keys[i];
      btn.querySelector(".psel-val").textContent = options[current];
      [...list.children].forEach((li, j) => { li.setAttribute("aria-selected", String(j === i)); li.classList.toggle("sel", j === i); });
      close(); onChange(current);
    }
    function outside(ev) { if (!wrap.contains(ev.target)) close(false); }

    btn.addEventListener("click", () => (list.hidden ? open() : close()));
    btn.addEventListener("keydown", ev => { if (["ArrowDown", "ArrowUp", "Enter", " "].includes(ev.key)) { ev.preventDefault(); open(); } });
    list.addEventListener("keydown", ev => {
      if (ev.key === "ArrowDown") { ev.preventDefault(); highlight(active + 1); }
      else if (ev.key === "ArrowUp") { ev.preventDefault(); highlight(active - 1); }
      else if (ev.key === "Home") { ev.preventDefault(); highlight(0); }
      else if (ev.key === "End") { ev.preventDefault(); highlight(keys.length - 1); }
      else if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); choose(active); }
      else if (ev.key === "Escape") { ev.preventDefault(); close(); }
      else if (ev.key === "Tab") close(false);
    });
    return wrap;
  }

  /* ---------- Obtainium ---------- */
  // Nur für GitHub-Repos mit APK im Release. Die Web-Weiterleitung von Obtainium macht den Link überall anklickbar.
  function obtainiumUrl(e) {
    const m = /^https:\/\/github\.com\/[^/]+\/[^/#?]+/.exec(e.originalquelle || "");
    if (!m || !e.apk) return null;
    return "https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/" + m[0];
  }

  /* ---------- Schritt-für-Schritt-Anleitung ---------- */
  function guideSection(e) {
    const own = Array.isArray(e.anleitung) && e.anleitung.length;
    let steps = own ? e.anleitung.map(tr) : t("guideGeneric").slice();
    if (!own && e.typ === "app") steps = steps.filter((_, i) => i !== 3); // Spielstand-Hinweis passt nicht zu Apps
    const key = e.id + ":steps";
    const done = state.checks.get(key) || new Set(); state.checks.set(key, done);
    const progress = h("span", { class: "progress" });
    const setP = () => { progress.textContent = t("stepsDone")(done.size, steps.length); };
    const list = h("ol", { class: "steps" }, steps.map((s, i) => {
      const cb = h("input", { type: "checkbox", "aria-label": `${t("stepWord")} ${i + 1}` });
      cb.checked = done.has(i);
      cb.addEventListener("change", () => { cb.checked ? done.add(i) : done.delete(i); li.classList.toggle("done", cb.checked); setP(); });
      const li = h("li", { class: done.has(i) ? "done" : "" },
        h("span", { class: "num", "aria-hidden": "true" }, String(i + 1)),
        h("label", {}, cb, h("span", {}, s)));
      return li;
    }));
    setP();
    return h("section", { class: "card guide", "aria-labelledby": "guide-h" },
      h("h2", { id: "guide-h" }, t("guideTitle"), progress), list,
      h("p", { class: "hint" }, own ? tr(e.anleitung_quelle) : t("guideGenericNote")));
  }

  function errorItem(f) {
    const cls = f.status === "solved" ? "ok" : f.status === "open" ? "warn" : "";
    return h("li", { class: "error", id: "fehler-" + f.id },
      h("h3", {}, h("span", { class: "eid" }, f.id), tr(f.symptom), h("span", { class: "chip " + cls }, t("status")[f.status] || f.status)),
      h("p", {}, h("strong", {}, t("cause")), tr(f.ursache)),
      h("ol", {}, f.loesung.map(s => h("li", {}, tr(s)))),
      h("p", { class: "src" }, t("source"), ext(f.quelle_url, tr(f.quelle))));
  }

  function highlightError(id) {
    document.querySelectorAll(".error.hit").forEach(x => x.classList.remove("hit"));
    const el = document.getElementById("fehler-" + id);
    if (!el) return;
    el.classList.add("hit");
    el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  }

  /* ---------- Helfer ---------- */
  function helperSection(e) {
    const ta = h("textarea", { id: "frage", maxlength: "1000", placeholder: t("helperPh"), "aria-describedby": "helper-hint" });
    const btn = h("button", { class: "btn", type: "button" }, t("ask"));
    const out = h("div", { "aria-live": "polite" });
    const hint = h("p", { id: "helper-hint", class: "hint" }, t("helperHint") + (HELPER_URL ? " " + t("helperPrivacy") : ""));
    const label = h("label", { for: "frage", class: "hint" }, t("helperLabel"));
    const section = h("section", { class: "card helper", "aria-labelledby": "helper-h" },
      h("h2", { id: "helper-h" }, t("helper")), label, ta, hint, h("div", { class: "actions" }, btn), out);

    const showPlanB = () => {
      ta.disabled = true; btn.disabled = true;
      if (ON_PAGES) { ta.hidden = true; btn.hidden = true; label.hidden = true; }
      hint.textContent = ON_PAGES ? t("offPages") : t("offHere");
      const [a, link, b] = t("offBody");
      out.replaceChildren(answerBox("unbekannt", t("off"), [h("p", {}, a, ext(e.entwickler_thread, link), b)]));
    };

    const submit = async () => {
      const q = ta.value.trim();
      if (!q) { out.replaceChildren(answerBox("fehler", t("hintLabel"), [h("p", {}, t("empty"))])); ta.focus(); return; }
      if (!state.sample) { showPlanB(); return; }
      if (state.abort) state.abort.abort();
      const ac = new AbortController(); state.abort = ac;
      btn.disabled = true;
      out.replaceChildren(answerBox("", t("thinking"), [h("p", { class: "dots" }, t("wait"))]));
      try {
        const res = HELPER_URL
          ? await askWorker(e.id, q, ac.signal)
          : await state.sample(buildPrompt(e, q), { modelTier: "quick", signal: ac.signal });
        out.replaceChildren(renderAnswer(e, parseAnswer(res.text)));
      } catch (err) {
        if (ac.signal.aborted) return;
        const code = err && err.code;
        if (code === "not_granted") { showPlanB(); return; }
        const msg = code === "rate_limited" ? t("rate") : code === "parse" ? t("parse") : t("fail");
        out.replaceChildren(answerBox("fehler", t("errLabel"), [h("p", {}, msg + t("failTail"), ext(e.entwickler_thread, t("askThread")[1]), ".")]));
      } finally {
        if (state.abort === ac) state.abort = null;
        if (!ta.disabled) btn.disabled = false;
      }
    };
    btn.addEventListener("click", submit);
    ta.addEventListener("keydown", ev => { if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) submit(); });

    whenSample().then(s => { if (!s && section.isConnected) showPlanB(); });
    return section;
  }

  function answerBox(kind, label, body) {
    return h("div", { class: "answer " + kind }, h("div", { class: "kind" }, label), body);
  }

  function buildPrompt(e, question) {
    const statusWord = { solved: "geloest", open: "offen", limitation: "einschraenkung", note: "hinweis" };
    const wissen = {
      spiel: e.spiel, mod: e.mod_name, typ: e.typ, du_brauchst: e.du_brauchst.map(tr),
      originalquelle: e.originalquelle, entwickler_thread: e.entwickler_thread,
      bekannte_fehler: e.bekannte_fehler.map(f => ({ id: f.id, status: statusWord[f.status] || f.status, symptom: tr(f.symptom), ursache: tr(f.ursache), loesung: f.loesung.map(tr) }))
    };
    return [
      `Du bist der Installationshelfer des Thor-Hub. Antworte auf ${t("answerLang")}, kurz und freundlich, ${t("du")}.`,
      "REGELN:",
      "- Nutze AUSSCHLIESSLICH das WISSEN unten. Kein Allgemeinwissen, keine Vermutungen, keine anderen Mods.",
      "- Passt die Frage eindeutig zu einem bekannten Fehler mit Lösung: art=\"loesung\", verweis=dessen id, schritte=die Lösungsschritte dieses Eintrags.",
      "- Passt sie zu einem bekannten Fehler mit status \"offen\": art=\"offen\", verweis=dessen id, erkläre, dass es noch keine Lösung gibt.",
      "- Passt sie zu einer Voraussetzung aus du_brauchst, die offenbar fehlt: art=\"loesung\", verweis=null, schritte nennen die fehlende Voraussetzung.",
      "- Fehlt eine Angabe, um zwischen Einträgen zu unterscheiden: art=\"rueckfrage\" mit genau einer kurzen Frage.",
      "- Sonst: art=\"unbekannt\". Erfinde nichts.",
      "- Empfiehl nie Downloads außerhalb der Originalquelle, nie das Löschen von Spielständen und nie das dauerhafte Abschalten von Sicherheitsfunktionen.",
      "Antworte NUR mit JSON: {\"art\":\"loesung\"|\"offen\"|\"rueckfrage\"|\"unbekannt\",\"verweis\":\"<id>\"|null,\"text\":\"1-2 Sätze\",\"schritte\":[\"...\"],\"frage\":\"...\"|null}",
      "",
      "WISSEN:", JSON.stringify(wissen),
      "",
      "FRAGE:", question
    ].join("\n");
  }

  function parseAnswer(text) {
    const m = String(text || "").match(/\{[\s\S]*\}/);
    if (!m) throw { code: "parse" };
    let a; try { a = JSON.parse(m[0]); } catch (_) { throw { code: "parse" }; }
    if (!["loesung", "offen", "rueckfrage", "unbekannt"].includes(a.art)) a.art = "unbekannt";
    return a;
  }

  function renderAnswer(e, a) {
    const ref = a.verweis && e.bekannte_fehler.find(f => f.id === a.verweis);
    if (a.verweis && !ref) a.verweis = null; // nur echte Einträge verlinken
    const body = [];
    if (a.text) body.push(h("p", {}, a.text));
    if (a.art === "loesung" && Array.isArray(a.schritte) && a.schritte.length) body.push(h("ol", {}, a.schritte.map(s => h("li", {}, s))));
    if (a.art === "rueckfrage" && a.frage) body.push(h("p", {}, h("strong", {}, a.frage)));
    if (ref) {
      body.push(h("p", {}, t("more"),
        h("button", { class: "linkish", type: "button", onclick: () => highlightError(ref.id) }, t("knownErr")(ref.id)),
        " · " + t("source"), ext(ref.quelle_url, tr(ref.quelle))));
      setTimeout(() => highlightError(ref.id), 50);
    }
    if (a.art === "unbekannt" || a.art === "offen") {
      const [x, link, y] = t("askThread");
      body.push(h("p", {}, x, ext(e.entwickler_thread, link), y));
    }
    if (a.art === "rueckfrage") setTimeout(() => { const el = document.getElementById("frage"); if (el) el.focus(); }, 50);
    return answerBox(a.art, t("kinds")[a.art], body);
  }

  // Gemini schlägt gelegentlich einmalig fehl: dann einmal still wiederholen
  async function askWorker(id, frage, signal) {
    try { return await askWorkerOnce(id, frage, signal); }
    catch (err) {
      if (signal.aborted || !err || (err.code !== "upstream" && err.code !== "network")) throw err;
      await new Promise(r => setTimeout(r, 800));
      return askWorkerOnce(id, frage, signal);
    }
  }
  async function askWorkerOnce(id, frage, signal) {
    let res;
    try {
      res = await fetch(HELPER_URL, { method: "POST", signal, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, frage, lang: state.lang }) });
    } catch (err) { if (signal.aborted) throw err; throw { code: "network" }; }
    if (res.status === 429) throw { code: "rate_limited" };
    if (res.status === 503) throw { code: "not_granted" };
    if (!res.ok) throw { code: "upstream" };
    return res.json();
  }

  // window.claude kann verzögert erscheinen; null nach Zeitüberschreitung → Plan B
  let samplePromise = null;
  function whenSample() {
    if (samplePromise) return samplePromise;
    samplePromise = (async () => {
      if (HELPER_URL) { state.sample = "worker"; return state.sample; }
      if (ON_PAGES) { state.sample = null; return null; } // auf GitHub Pages gibt es „Claude fragen“ nicht
      for (let i = 0; i < 60 && !(window.claude && window.claude.use); i++) await new Promise(r => setTimeout(r, 100));
      try { state.sample = window.claude && window.claude.use ? await window.claude.use("sample") : null; }
      catch (_) { state.sample = null; }
      return state.sample;
    })();
    return samplePromise;
  }

  /* ---------- Routing ---------- */
  let routed = false;
  function route() {
    if (state.abort) { state.abort.abort(); state.abort = null; }
    const id = decodeURIComponent(location.hash.slice(1));
    const entry = state.byId.get(id);
    const faqMatch = /^faq-(\d+)$/.exec(id);
    const heading = id === "faq" ? renderFaq()
      : faqMatch ? renderFaq(Number(faqMatch[1]) - 1)
      : (id === "datenschutz" || id === "privacy") ? renderPrivacy()
      : entry ? renderDetail(entry) : renderOverview();
    window.scrollTo(0, 0);
    if (faqMatch) { // gewählte Frage in den Blick holen
      const el = document.getElementById("frage-" + faqMatch[1]);
      if (el) setTimeout(() => { el.scrollIntoView({ block: "start" }); el.querySelector("summary").focus({ preventScroll: true }); }, 0);
    }
    if (heading && routed && !faqMatch) heading.focus({ preventScroll: true }); // Fokus nur bei Ansichtswechsel, nicht beim ersten Laden
    routed = true;
  }

  const skip = document.querySelector(".skip");
  if (skip) skip.addEventListener("click", ev => { ev.preventDefault(); main.focus(); });
  document.querySelectorAll(".lang [data-lang]").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));
  const themeBtn = document.querySelector("[data-theme-toggle]");
  if (themeBtn) themeBtn.addEventListener("click", () => setTheme(currentTheme() === "light" ? "dark" : "light"));

  async function boot() {
    applyChrome();
    whenSample();
    try {
      const res = await fetch("data/steckbriefe.json", { cache: "no-cache" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      state.entries = await res.json();
      state.entries.forEach(e => state.byId.set(e.id, e));
    } catch (err) {
      main.replaceChildren(h("p", { class: "fatal" }, t("loadFail")));
      console.error("[Thor-Hub] Daten nicht geladen:", err);
      return;
    }
    window.addEventListener("hashchange", route);
    route();
  }
  boot();
})();
