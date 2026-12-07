/* Thor-Hub · automatische Pixel-Art für neue Einträge (ohne KI)
 *
 * Zeichnet ein 32x18-Bild als SVG. Das Motiv richtet sich nach Typ und Stichwörtern
 * aus Name und Beschreibung, Farben und Details kommen aus dem Namen (immer gleich
 * für denselben Eintrag). Keine Figuren, Logos oder Cover aus Spielen.
 */

const W = 32, H = 18;

// kleiner, reproduzierbarer Zufall aus dem Namen
function hash(str) { let h = 2166136261; for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const PALETTES = [
  { bg: "#141a30", bg2: "#1a2240", ink: "#0b0a18", acc: ["#59b8ff", "#5ee08a", "#ffd447", "#ff5a5f"], lite: "#f4f1e6", mid: "#4a4688" },
  { bg: "#2a1840", bg2: "#331e4e", ink: "#0b0a18", acc: ["#ff9a4a", "#b48cff", "#5ee08a", "#ffd447"], lite: "#f4f1e6", mid: "#5a4a88" },
  { bg: "#10233a", bg2: "#132a45", ink: "#07101c", acc: ["#2fbf71", "#59b8ff", "#f2c26b", "#ff5a5f"], lite: "#e8f4ff", mid: "#2d4a6a" },
  { bg: "#1f1a14", bg2: "#2a2219", ink: "#0b0905", acc: ["#ffd447", "#ff9a4a", "#5ee08a", "#59b8ff"], lite: "#f7efd8", mid: "#5a4a3a" },
  { bg: "#14261f", bg2: "#18301f", ink: "#06100b", acc: ["#5ee08a", "#ffd447", "#59b8ff", "#ff5a5f"], lite: "#eefbe8", mid: "#2f5a45" },
];

class Canvas {
  constructor() { this.px = new Map(); }
  r(x, y, w, h, c) { for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) if (i >= 0 && i < W && j >= 0 && j < H) this.px.set(i + "," + j, c); }
  d(x, y, c) { this.r(x, y, 1, 1, c); }
  grid(x0, y0, rows, pal) { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (pal[ch]) this.d(x0 + i, y0 + j, pal[ch]); })); }
  svg(title) {
    const out = [];
    for (let j = 0; j < H; j++) {
      let i = 0;
      while (i < W) {
        const c = this.px.get(i + "," + j);
        if (!c) { i++; continue; }
        let k = i; while (k + 1 < W && this.px.get((k + 1) + "," + j) === c) k++;
        out.push(`<rect x="${i}" y="${j}" width="${k - i + 1}" height="1" fill="${c}"/>`); i = k + 1;
      }
    }
    const safe = title.replace(/[<&"]/g, "");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" role="img"><title>${safe}</title>${out.join("")}</svg>\n`;
  }
}

function background(c, p, rnd) {
  c.r(0, 0, W, H, p.bg);
  const step = 3 + Math.floor(rnd() * 3);
  for (let y = 0; y < H; y += step) c.r(0, y, W, 1, p.bg2);
}
function sparkles(c, p, rnd, n = 4, avoid = () => false) {
  for (let k = 0; k < n; k++) { const x = Math.floor(rnd() * W), y = Math.floor(rnd() * H); if (!avoid(x, y)) c.d(x, y, p.lite); }
}
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];

/* ---------- Motive ---------- */
const MOTIFS = {
  // Standard: Handheld mit zwei Bildschirmen, Inhalt der Bildschirme zufällig
  handheld(c, p, rnd) {
    background(c, p, rnd); sparkles(c, p, rnd, 5);
    const x = 8 + Math.floor(rnd() * 3), top = pick(p.acc, rnd), bot = pick(p.acc.filter(a => a !== top), rnd);
    c.r(x, 1, 15, 7, p.ink); c.r(x + 1, 2, 13, 5, top);
    for (let k = 0; k < 3; k++) c.r(x + 2 + Math.floor(rnd() * 9), 3 + Math.floor(rnd() * 3), 2, 1, p.lite);
    c.r(x, 8, 15, 1, p.mid);
    c.r(x, 9, 15, 8, p.ink); c.r(x + 1, 10, 13, 6, "#c9c4e0"); c.r(x + 4, 11, 7, 4, bot);
    c.r(x + 2, 12, 1, 3, p.ink); c.r(x + 1, 13, 3, 1, p.ink); c.d(x + 12, 12, p.acc[3]); c.d(x + 13, 13, p.acc[2]);
    return ["Handheld mit zwei Bildschirmen", "A handheld with two screens"];
  },
  // Apps: Symbolraster auf zwei Bildschirmen
  apps(c, p, rnd) {
    background(c, p, rnd);
    c.r(4, 1, 24, 7, p.ink); c.r(5, 2, 22, 5, p.mid);
    c.r(4, 9, 24, 8, p.ink); c.r(5, 10, 22, 6, p.mid);
    for (const y of [11, 14]) for (let x = 6; x < 26; x += 4) c.r(x, y, 3, 2, pick(p.acc, rnd));
    const gx = 9 + Math.floor(rnd() * 12);
    c.r(gx, 3, 5, 3, p.lite); c.r(gx + 1, 4, 3, 1, pick(p.acc, rnd));
    sparkles(c, p, rnd, 3, (x, y) => y > 1 && y < 7 && x > 4 && x < 28);
    return ["App-Symbole auf zwei Bildschirmen", "App icons on two screens"];
  },
  // Recomp: Chip mit Pfeil zum Bildschirm
  chip(c, p, rnd) {
    background(c, p, rnd);
    const cx = 4 + Math.floor(rnd() * 3);
    c.r(cx, 5, 8, 8, p.mid); c.r(cx + 1, 6, 6, 6, p.ink); c.r(cx + 2, 7, 4, 4, pick(p.acc, rnd));
    for (let i = cx + 1; i < cx + 8; i += 2) { c.d(i, 4, p.lite); c.d(i, 13, p.lite); }
    for (let j = 6; j < 13; j += 2) { c.d(cx - 1, j, p.lite); c.d(cx + 8, j, p.lite); }
    c.r(cx + 10, 9, 4, 1, p.acc[2]); c.d(cx + 13, 8, p.acc[2]); c.d(cx + 13, 10, p.acc[2]);
    c.r(19, 3, 11, 12, p.ink); c.r(20, 4, 9, 10, pick(p.acc, rnd));
    for (let k = 0; k < 4; k++) c.r(21 + Math.floor(rnd() * 6), 5 + Math.floor(rnd() * 8), 2, 1, p.lite);
    return ["Chip neben einem Bildschirm", "A chip next to a screen"];
  },
  space(c, p, rnd) {
    c.r(0, 0, W, H, "#0b1024"); sparkles(c, { lite: "#f4f1e6" }, rnd, 12);
    const x = 12 + Math.floor(rnd() * 6);
    c.grid(x, 2, ["..W..", ".WWW.", ".WBW.", ".WWW.", ".WWW.", "RWWWR", "R.Y.R", "..Y.."], { W: "#e8e4f2", B: pick(p.acc, rnd), R: "#ff5a5f", Y: "#ffd447" });
    c.r(3, 11, 5, 5, pick(p.acc, rnd)); c.r(4, 10, 3, 1, pick(p.acc, rnd));
    return ["Rakete im Sternenhimmel", "A rocket among the stars"];
  },
  sea(c, p, rnd) {
    c.r(0, 0, W, 10, "#7cc6f2"); c.r(0, 10, W, 8, "#1f5f99");
    for (const y of [12, 15]) for (let x = Math.floor(rnd() * 4); x < W; x += 6) c.r(x, y, 3, 1, "#3a86c8");
    const cl = Math.floor(rnd() * 18); c.r(cl, 2, 6, 1, "#f4f1e6"); c.r(cl - 1, 3, 8, 1, "#f4f1e6");
    const bx = 8 + Math.floor(rnd() * 12);
    c.r(bx + 3, 4, 1, 6, "#6b4420"); c.grid(bx + 4, 4, ["W..", "WW.", "WWW", "WWW"], { W: "#f4f1e6" });
    c.r(bx, 10, 9, 1, pick(p.acc, rnd)); c.r(bx + 1, 11, 7, 1, pick(p.acc, rnd));
    return ["Segelboot auf dem Meer", "A sailboat on the sea"];
  },
  castle(c, p, rnd) {
    c.r(0, 0, W, 12, "#1b1640"); c.r(0, 12, W, 6, "#2a3a2a"); sparkles(c, p, rnd, 5, (x, y) => y > 11);
    const x = 10 + Math.floor(rnd() * 8);
    c.r(x, 3, 7, 10, "#4a4a66"); for (let i = x; i < x + 7; i += 2) c.d(i, 2, "#4a4a66");
    c.r(x + 2, 5, 2, 2, "#ffd447"); c.r(x + 2, 10, 3, 3, "#0b0a18");
    c.r(x + 8, 7, 4, 6, "#3a3a56"); c.d(x + 8, 6, "#3a3a56"); c.d(x + 11, 6, "#3a3a56");
    c.r(24, 2, 3, 3, "#f4f1e6");
    return ["Burg bei Nacht", "A castle at night"];
  },
  road(c, p, rnd) {
    c.r(0, 0, W, 9, "#8fd3ff"); c.r(0, 9, W, 9, "#5fae45"); c.r(0, 11, W, 5, "#3a3a46");
    for (let x = 1; x < W; x += 5) c.r(x, 13, 3, 1, "#f4f1e6");
    const col = pick(p.acc, rnd), x = 6 + Math.floor(rnd() * 14);
    c.r(x, 10, 9, 3, col); c.r(x + 2, 8, 5, 2, col); c.r(x + 3, 9, 3, 1, "#cfeaff");
    c.r(x + 1, 13, 2, 2, "#0b0a18"); c.r(x + 6, 13, 2, 2, "#0b0a18");
    c.r(3, 2, 4, 4, "#ffd447");
    return ["Auto auf einer Straße", "A car on a road"];
  },
  train(c, p, rnd) {
    c.r(0, 0, W, 10, pick(["#3a2a66", "#7a3a7a", "#2a4a7a"], rnd)); c.r(0, 10, W, 8, "#3b5a3a");
    c.r(0, 14, W, 1, "#8a8f99"); c.r(0, 16, W, 1, "#8a8f99"); for (let x = 0; x < W; x += 3) c.r(x, 14, 1, 3, "#6b4420");
    const x = 4 + Math.floor(rnd() * 8), col = pick(p.acc, rnd);
    c.r(x, 9, 13, 4, col); c.r(x + 9, 6, 4, 3, col); c.r(x + 10, 7, 2, 1, "#ffd447"); c.r(x + 2, 7, 2, 2, col);
    for (const k of [2, 6, 10]) c.r(x + k, 13, 2, 2, "#0b0a18");
    c.r(x + 1, 4, 4, 2, "#eae6da");
    return ["Zug auf Gleisen", "A train on tracks"];
  },
  farm(c, p, rnd) {
    c.r(0, 0, W, 9, "#8fd3ff"); c.r(0, 9, W, 9, "#5fae45"); c.r(3, 2, 4, 4, "#ffd447");
    for (let y = 11; y < 18; y += 2) { c.r(0, y, 18, 1, "#8a5a2b"); for (let x = 1; x < 18; x += 3) c.d(x, y - 1, "#2f7a2c"); }
    const col = pick(["#c0392b", "#2f6fb0", "#c07a2b"], rnd);
    c.r(21, 7, 9, 7, col); c.r(22, 6, 7, 1, col); c.r(23, 5, 5, 1, col); c.r(24, 10, 3, 4, "#f4f1e6");
    return ["Feld mit Scheune", "A field with a barn"];
  },
  music(c, p, rnd) {
    background(c, p, rnd);
    for (let y = 5; y <= 13; y += 2) c.r(2, y, 28, 1, p.mid);
    for (let k = 0; k < 4; k++) {
      const x = 5 + k * 6 + Math.floor(rnd() * 2), y = 6 + Math.floor(rnd() * 6), col = pick(p.acc, rnd);
      c.r(x, y, 3, 2, col); c.r(x + 2, y - 5, 1, 5, col); c.d(x + 3, y - 5, col);
    }
    return ["Musiknoten auf Linien", "Music notes on a staff"];
  },
  cave(c, p, rnd) {
    c.r(0, 0, W, H, "#0d0f1e");
    for (let x = 0; x < W; x += 4) { const h = 1 + Math.floor(rnd() * 5); c.r(x, 0, 3, h, "#1e2236"); }
    c.r(0, 13, W, 5, "#1e2236");
    for (let k = 0; k < 4; k++) {
      const x = 2 + k * 7 + Math.floor(rnd() * 3), col = pick(p.acc, rnd);
      c.grid(x, 9, [".C.", "CLC", "CLC", "CCC"], { C: col, L: "#f4f1e6" });
    }
    return ["Höhle mit leuchtenden Kristallen", "A cave with glowing crystals"];
  },
};

// Stichwörter → Motiv (erste passende Regel gewinnt)
const RULES = [
  [/\b(space|star|galaxy|rocket|astro|planet)/i, "space"],
  [/\b(sea|ocean|boat|ship|pirate|sail|island)/i, "sea"],
  [/\b(train|rail|locomotive|track)/i, "train"],
  [/\b(kart|racing|race|car|drive|driving)/i, "road"],
  [/\b(farm|harvest|valley|garden|crop)/i, "farm"],
  [/\b(castle|fantasy|rpg|dungeon|quest|knight|dragon|wow\b)/i, "castle"],
  [/\b(cave|explor|crystal|metroid)/i, "cave"],
  [/\b(music|rhythm|audio|sound|song)/i, "music"],
];

/**
 * @returns {{ svg: string, alt: {de: string, en: string} }}
 */
export function makeArt(entry) {
  const text = `${entry.repo || entry.id} ${(entry.kurz && (entry.kurz.en || entry.kurz.de)) || ""}`;
  let motif = (RULES.find(([re]) => re.test(text)) || [])[1];
  if (!motif) motif = entry.typ === "app" ? "apps" : entry.typ === "recomp" ? "chip" : "handheld";
  const rnd = rng(hash(entry.id));
  const p = PALETTES[hash(entry.id + "p") % PALETTES.length];
  const c = new Canvas();
  const [de, en] = MOTIFS[motif](c, p, rnd);
  return { svg: c.svg(de), alt: { de: `Pixelbild: ${de}`, en: `Pixel art: ${en.charAt(0).toLowerCase()}${en.slice(1)}` }, motif };
}
