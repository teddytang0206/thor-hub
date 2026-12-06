const S = require('../search.js');
const data = require('../data/steckbriefe.json');
const cases = [
  ["minish", "minish-cap", "direct"],
  ["minsh cap", "minish-cap", "suggest"],
  ["stardwe valey", "stardew-valley", "suggest"],
  ["pokemon emerlad", "pokemon-emerald", "suggest"],
  ["Pokémon Smaragd", "pokemon-emerald", "direct"],
  ["blak ops 2", "black-ops-2", "suggest"],
  ["Black Ops II", "black-ops-2", "direct"],
  ["bo2", "black-ops-2", "direct"],
  ["twilight princes", "dusklight", "direct"],
  ["twiligt prinzess", "dusklight", "suggest"],
  ["duskligt", "dusklight", "suggest"],
  ["zelda", null, "direct"],
  ["mario kart", null, "none"],
  ["", null, "all"],
];
// Volltextsuche: Begriffe aus Beschreibung und Voraussetzungen
const tr = v => (v && typeof v === "object" && !Array.isArray(v)) ? v.de : (v || "");
const textOf = e => [tr(e.kurz), ...(e.du_brauchst || []).map(tr), e.mod_name, e.typ].join(" ");
const extra = [
  ["baserom", "minish-cap"],
  ["cinderbox", "stardew-valley"],
  ["vulkan", "black-ops-2"],
];
let fail = 0;
for (const [q, id] of extra) {
  const r = S.search(q, data, { textOf });
  const ok = r.results.some(e => e.id === id) && r.textHits > 0;
  if (!ok) fail++;
  console.log(ok ? "OK  " : "FAIL", ("Volltext " + JSON.stringify(q)).padEnd(22), r.mode.padEnd(8), r.results.map(e => e.id).join(","));
}
for (const [q, id, mode] of cases) {
  const r = S.search(q, data);
  const ids = r.results.map(e => e.id);
  const okMode = r.mode === mode;
  const okId = id === null ? true : (mode === "suggest" ? r.suggestion && r.suggestion.id === id : ids.includes(id));
  const ok = okMode && okId;
  if (!ok) fail++;
  console.log(ok ? "OK  " : "FAIL", JSON.stringify(q).padEnd(22), r.mode.padEnd(8), ids.join(","));
}
console.log(fail ? `${fail} fehlgeschlagen` : "alle bestanden");
process.exit(fail ? 1 : 0);
