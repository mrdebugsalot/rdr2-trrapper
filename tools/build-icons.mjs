// Generates the inline SVG sprite + tint CSS and injects them into index.html.
// Run: node tools/build-icons.mjs     (original artwork, no game assets)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(readFileSync(join(root, "data.js"), "utf8"), ctx);
const R = ctx.window.RDR;

// ---------- primitives (viewBox 64, animals face right, ground y=54) ----------
const E = (cx, cy, rx, ry, r = 0) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${r ? ` transform="rotate(${r} ${cx} ${cy})"` : ""}/>`;
const P = d => `<path d="${d}"/>`;
const L = (d, w = 2.4) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const D = (d, w = 1.6) => `<path d="${d}" fill="none" stroke="var(--d)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const DE = (cx, cy, rx, ry, r = 0) => `<ellipse fill="var(--d)" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${r ? ` transform="rotate(${r} ${cx} ${cy})"` : ""}/>`;
const legs = (xs, y0, y1 = 54, w = 2.8) => xs.map(x => L(`M${x} ${y0}V${y1}`, w)).join("");
const eye = (x, y) => `<circle fill="var(--d)" cx="${x}" cy="${y}" r="1.1"/>`;

const antlers = (x, y, s = 1) => L(`M${x} ${y}L${x - 3 * s} ${y - 9 * s}M${x - 1.6 * s} ${y - 5 * s}L${x - 6 * s} ${y - 7 * s}M${x - 3 * s} ${y - 9 * s}L${x - 1 * s} ${y - 13 * s}M${x + 1} ${y}L${x + 4 * s} ${y - 9 * s}M${x + 2.5 * s} ${y - 5 * s}L${x + 7 * s} ${y - 7 * s}M${x + 4 * s} ${y - 9 * s}L${x + 2 * s} ${y - 13 * s}`, 1.9);
const palmate = (x, y, s = 1) => P(`M${x - 2} ${y}L${x - 8 * s} ${y - 7 * s}L${x - 7 * s} ${y - 13 * s}L${x - 2 * s} ${y - 9 * s}L${x} ${y - 14 * s}L${x + 3 * s} ${y - 9 * s}L${x + 8 * s} ${y - 12 * s}L${x + 7 * s} ${y - 6 * s}L${x + 3} ${y}Z`);

// ---------- animal silhouettes ----------
const A = {};
const cervid = ({ rx = 16, ry = 8, ant = "", neckH = 17 } = {}) =>
  E(28, 33, rx, ry) + legs([15, 20, 36, 41], 36) + P(`M36 30L44 ${neckH}L50 ${neckH + 2}L44 34Z`) + E(50, neckH, 6.5, 3.7, 28) + E(46, neckH - 5, 3.2, 1.4, -50) + ant + E(11.5, 29, 2, 3.5, -20) + eye(51.5, neckH - 1);
A.deer = cervid({});
A.buck = cervid({ ant: antlers(46, 12, 1) });
A.elk = cervid({ rx: 18, ry: 9, ant: antlers(45, 11, 1.25), neckH: 16 });
A.moose = E(28, 32, 17, 10) + E(37, 22, 8, 6) + legs([14, 20, 37, 43], 38, 56, 3) + P("M38 26L46 24L52 28L46 38Z") + E(51, 29, 7.5, 4.5, 12) + palmate(44, 22, 1.1) + L("M52 34Q54 40 50 41", 1.6) + E(10, 28, 2, 3, -20);
A.pronghorn = E(28, 32, 15, 7) + legs([16, 20, 35, 39], 35, 54, 2) + P("M36 29L43 17L48 18L42 33Z") + E(48.5, 17, 5.5, 3.2, 20) + L("M47 14L46 7M49 14L51 7", 1.7) + P("M13 31L8 26L12 35Z") + D("M16 36H40", 2.4) + eye(50, 16);
const bovine = ({ hump = 0, horn = "", rx = 17, ry = 10, shag = false } = {}) =>
  E(28, 33, rx, ry) + (hump ? E(36, 25, 9, 7) : "") + legs([14, 20, 37, 43], 38, 54, 3.4) + (shag ? E(46, 31, 8, 9) : "") + E(48, 30, 6.5, 6, 10) + horn + eye(50, 28) + L("M11 29Q6 34 8 42", 1.8) + E(8, 43, 2.2, 3);
A.bison = bovine({ hump: 1, shag: true, horn: L("M46 24Q43 21 45 18M51 24Q54 21 52 18", 2) });
A.bull = bovine({ horn: L("M45 25Q41 21 43 17M51 25Q55 21 53 17", 2.2) });
A.cow = bovine({ horn: L("M46 25Q43 23 44 20M50 25Q53 23 52 20", 1.6), ry: 9.5 }) + E(33, 42, 3, 2.5);
A.ox = bovine({ rx: 18, horn: L("M45 26Q38 24 38 18M51 26Q58 24 58 18", 2.6) });
A.ram = E(26, 33, 14, 8) + legs([16, 20, 33, 37], 36, 54, 2.6) + P("M36 30L42 22L48 24L44 36Z") + E(47, 25, 5.5, 4, 15) + L("M44 21Q38 20 39 27Q42 31 45 27Q46 24 43 24", 2.8) + eye(49, 24) + E(12, 30, 2.4, 2);
A.goat = E(27, 33, 14, 7.5) + legs([16, 20, 33, 37], 36, 54, 2.2) + P("M35 30L42 20L47 22L43 34Z") + E(47, 21, 5, 3.2, 20) + L("M44 18Q40 12 36 12M46 18Q43 10 40 9", 1.8) + L("M49 24L50 30", 1.6) + E(12, 29, 2, 3, -30) + eye(48.5, 20.5);
A.sheep = E(24, 31, 8, 7) + E(32, 28, 8, 8) + E(37, 34, 8, 7) + E(24, 38, 8, 6) + legs([19, 25, 36, 41], 40, 54, 2.2) + P("M40 30L45 25L49 29L45 36Z") + E(47, 27, 5, 3.8, 20) + eye(48.5, 26) + E(44, 22, 3, 1.4, -30);
const swine = ({ tusk = false, bristle = false, rx = 16, ry = 9, ly = 36 } = {}) =>
  E(28, 34, rx, ry) + legs([17, 22, 35, 40], ly, 54, 3) + (bristle ? P("M14 27L17 21L20 26L24 20L28 25L32 20L36 25L40 21L43 28Z") : "") + E(45, 33, 7, 6) + E(52.5, 36, 3, 3.2) + E(43, 27, 3, 2.4, -20) + (tusk ? P("M51 40Q53 43 56 41Q53 44 50 42Z") : "") + eye(47, 31) + L("M12 31Q8 30 9 34", 1.6);
A.pig = swine({});
A.boar = swine({ tusk: true, bristle: true, rx: 17, ry: 10 });
A.javelina = swine({ tusk: true, rx: 13, ry: 8, ly: 38 }) + D("M30 28Q36 32 36 40", 2);
A.wolf = E(27, 32, 15, 8) + legs([15, 20, 33, 38], 36, 54, 2.5) + P("M35 28L43 23L50 28L48 36L38 36Z") + P("M45 22L47 16L50 22ZM50 24L54 29L60 30L52 34Z") + P("M13 29L4 40L9 42L16 34Z") + eye(51, 27);
A.coyote = E(27, 33, 13, 7) + legs([16, 20, 33, 37], 36, 54, 2.1) + P("M35 30L42 25L48 29L46 36L38 36Z") + P("M43 24L45 17L48 24ZM48 26L53 30L58 31L50 34Z") + P("M15 30L8 40L12 42L17 35Z") + eye(49, 28);
A.fox = E(25, 35, 11, 6.5) + legs([17, 21, 31, 35], 38, 54, 1.9) + P("M33 32L40 27L46 31L44 38L36 38Z") + P("M41 26L43 19L46 26ZM46 28L51 32L56 33L48 36Z") + P("M15 33Q3 30 4 44Q8 50 17 42Z") + eye(47, 30) + D("M5 42Q9 46 15 41", 2.4);
const cat = ({ rx = 16, ry = 7 } = {}) => E(27, 35, rx, ry) + legs([15, 20, 33, 38], 38, 54, 3) + E(46, 29, 6, 5.2) + E(42, 24, 2.6, 2.6) + E(48, 24, 2.6, 2.6) + E(52, 32, 3, 2.4) + L("M12 33Q3 30 5 22Q6 18 10 19", 3.2) + eye(48, 28);
A.cougar = cat();
A.panther = cat({ rx: 17, ry: 7.6 }) + D("M20 30l2 3M26 28l2 3M32 28l2 3", 1.4);
const bear = ({ hump = false, rx = 17, ry = 11 } = {}) => E(28, 34, rx, ry) + (hump ? E(35, 25, 8, 6) : "") + legs([15, 21, 36, 42], 38, 54, 4.6) + E(47, 31, 7, 6, 8) + E(51.5, 35, 4.2, 3) + E(44, 25, 2.6, 2.6) + E(50, 25, 2.6, 2.6) + E(10, 30, 2.6, 2.6) + DE(54, 33.6, 1.4, 1) + eye(48, 29);
A.grizzly = bear({ hump: true, rx: 18, ry: 12 });
A.blackbear = bear();
A.rat = E(24, 40, 10, 5.5) + legs([17, 21, 28, 32], 43, 50, 1.6) + E(37, 38, 5.5, 4) + E(42.5, 40, 3, 2) + E(35, 33, 2.6, 2.6) + L("M14 40Q4 38 4 30", 1.6) + eye(39, 37);
A.squirrel = E(30, 44, 8, 6) + E(36, 33, 5.5, 7, -10) + E(38, 25, 4.2, 3.8) + E(40, 20, 1.6, 2.6, -10) + P("M24 46Q8 44 12 28Q14 18 24 12Q16 22 22 30Q28 38 30 46Z") + eye(40, 24.5) + legs([30, 36], 48, 54, 2.2);
A.rabbit = E(26, 42, 12, 8) + E(39, 36, 6, 5.5) + E(43, 22, 2.2, 8, 12) + E(38, 22, 2.2, 8, -8) + E(45, 40, 3, 2.4) + E(14, 40, 3.2, 3.2) + legs([22, 34], 46, 54, 3) + E(18, 52, 8, 2.2) + eye(41, 35);
A.muskrat = E(26, 40, 11, 6.5) + legs([18, 22, 30, 34], 44, 51, 1.7) + E(39, 38, 5.8, 4.6) + E(45, 40, 3, 2.2) + E(36, 33.5, 2, 2) + E(10, 40, 7, 1.8, 18) + eye(41, 37);
A.beaver = E(27, 38, 13, 9) + legs([19, 24, 33, 38], 42, 52, 2.8) + E(42, 34, 6.5, 6) + E(46, 38, 3.5, 3) + E(39, 29, 2.2, 2.2) + E(9, 42, 8, 4, -25) + DE(48, 40.5, 1.3, 1.6) + eye(44, 32);
A.opossum = E(26, 38, 11, 7) + legs([19, 23, 31, 35], 42, 52, 2) + E(40, 35, 6, 4.6) + P("M44 32L58 38L45 40Z") + E(38, 28, 3, 3.4) + L("M15 40Q3 40 4 52", 1.8) + eye(42, 33.5);
A.skunk = E(26, 39, 11, 6.5) + legs([19, 23, 31, 35], 43, 52, 2.2) + E(38, 38, 5.5, 4.5) + E(43, 40, 2.6, 2) + E(36, 33.5, 2.4, 2.4) + P("M16 38Q4 30 8 14Q10 8 16 12Q12 22 20 30Z") + D("M14 36Q8 26 10 16", 1.6) + D("M20 34H32", 2.2) + eye(40, 36.5);
A.raccoon = E(26, 38, 12, 7.5) + legs([18, 23, 31, 36], 43, 52, 2.4) + E(40, 33, 6.4, 5.4) + E(45, 36, 3.2, 2.6) + E(37, 27, 2.6, 2.6) + E(43, 27, 2.6, 2.6) + L("M14 36Q4 38 6 46", 5) + D("M7 42l4-2M6 46l5-1", 1.6) + DE(40.5, 32.5, 4.4, 2) + eye(41.5, 32.5);
A.badger = E(28, 41, 16, 7) + legs([16, 22, 35, 41], 44, 52, 3.2) + E(46, 38, 6.5, 4.6) + E(52, 40, 3.5, 2.2) + E(43, 33.5, 2.4, 2.4) + D("M30 35Q40 31 52 38", 3.4) + eye(48, 37);
A.armadillo = E(27, 38, 16, 11) + P("M40 28L52 38L40 42Z") + E(51, 40, 4.5, 3) + E(44, 30, 2.4, 3.6, -20) + legs([19, 25, 33, 38], 44, 52, 2.8) + L("M14 42Q6 46 3 52", 2) + D("M16 32Q15 38 18 46M23 29Q22 38 25 48M30 28Q29 38 31 48M37 31Q36 38 36 46", 1.5) + eye(50, 38);
A.snake = L("M6 44Q14 30 22 42T38 42T54 28", 6.5) + E(56, 27, 5, 3.4, -20) + D("M60 25l4-2M60 28l4 1", 1.2) + eye(57, 25.8);
const lizard = ({ spikes = false, g = false } = {}) => E(28, 36, 12, 5.2) + P("M16 35Q4 42 3 50Q10 44 19 40Z") + L("M20 38L14 48M24 40L22 50M34 40L38 50M38 38L45 47", 2.4) + E(44, 33, 6, 3.6, -10) + E(50, 32, 4.6, 3) + eye(50, 30.5) + (spikes ? L("M18 31l1-4M23 30l1-4M28 30l1-4M33 30l1-4M38 30l1-4", 1.6) : "") + (g ? D("M20 34l3 2M26 34l3 2M32 34l3 2", 1.8) : "");
A.gila = lizard({ g: true });
A.iguana = lizard({ spikes: true });
A.alligator = P("M4 40Q24 32 36 32Q50 32 60 36L62 40Q52 38 50 42Q40 44 4 46Z") + legs([22, 26, 40, 44], 42, 52, 3.2) + D("M50 38l1 3M53 38l1 3M56 39l1 3M47 36l1.5 3", 1.2) + L("M10 32l2-3M16 31l2-3M22 31l2-3M28 31l2-3M34 31l2-3", 1.8) + eye(44, 34);

const LEG = { L_bear: "grizzly", L_whitebison: "bison", L_ram: "ram", L_elk: "elk", L_wolf: "wolf", L_moose: "moose", L_beaver: "beaver", L_boar: "boar", L_buck: "buck", L_bison: "bison", L_fox: "fox", L_coyote: "coyote", L_gator: "alligator", L_panther: "panther", L_cougar: "cougar", L_pronghorn: "pronghorn" };

// ---------- slot glyphs ----------
const S = {
  hat: E(32, 40, 27, 6.5) + P("M16 38Q15 12 32 14Q49 12 48 38Z") + D("M16 33Q32 37 48 33", 3) + D("M26 15Q32 20 38 15", 1.6),
  coat: P("M23 10L11 19L7 47L16 49L20 31V55H44V31L48 49L57 47L53 19L41 10L32 22Z") + D("M32 22V55M23 10L32 22L41 10", 1.6),
  vest: P("M20 10H27L32 24L37 10H44L49 24L46 55H18L15 24Z") + D("M32 24V55M24 36h3M37 36h3M24 44h3M37 44h3", 1.6),
  gloves: P("M18 30V16a3 3 0 0 1 6 0V28V12a3 3 0 0 1 6 0V28V10a3 3 0 0 1 6 0V28V14a3 3 0 0 1 6 0V36L52 42Q50 54 38 54H30Q18 54 18 42Z") + P("M18 38L10 30Q8 26 12 25Q15 25 18 29Z") + D("M20 47H48", 2.4),
  chaps: P("M17 10H47L50 55H36L32 28L28 55H14Z") + D("M17 16H47", 2.4) + D("M22 28l-1 4M22 38l-1 4M42 28l1 4M42 38l1 4", 1.6),
  boots: P("M20 8H34V32L51 38Q56 40 56 47V55H18Z") + D("M18 50H56", 2.4) + D("M20 14H34", 2),
  moccasins: P("M8 40Q20 28 34 34L52 38Q58 42 55 50H12Q6 46 8 40Z") + D("M16 40Q26 36 34 40", 2) + L("M6 48l-3 4M10 50l-2 5M14 50l-1 5", 1.5),
  saddle: P("M8 38Q8 27 20 27L26 30Q32 22 40 30L52 27Q60 27 57 38L52 44H14Z") + P("M30 16H36V28H30Z") + L("M24 44V54M42 44V54", 3) + D("M16 36H50", 1.6),
  accessory: P("M49 7C31 13 18 30 14 56L18 56C20 44 24 38 32 32C43 26 49 18 49 7Z") + D("M46 12C32 22 24 36 19 52", 1.6),
  feather: P("M49 7C31 13 18 30 14 56L18 56C20 44 24 38 32 32C43 26 49 18 49 7Z") + D("M46 12C32 22 24 36 19 52M30 30l-7-2M36 24l-7-2M24 38l-6-1", 1.4)
};

// ---------- tints ----------
const TINT = {
  rat: "#8a7664", squirrel: "#b0703a", snake: "#7a9c4a", armadillo: "#9a8a78", badger: "#8c8c8c", gila: "#d08a4a", iguana: "#6fae5a", muskrat: "#7c5a3c", opossum: "#aaa49a", rabbit: "#b9a890", raccoon: "#8f8f95", skunk: "#6a6a76",
  beaver: "#8a5a34", coyote: "#b88e5e", fox: "#d9773a", pig: "#e0a0a0", boar: "#6a5240", buck: "#a87a4a", deer: "#b98a5a", cougar: "#c9a060", panther: "#5d5d70", wolf: "#8a929c", ram: "#c2b090", goat: "#d8d0c0", sheep: "#e8e2d4", pronghorn: "#c88a4a", javelina: "#6c5c4c",
  alligator: "#4f8a4a", grizzly: "#7a5236", blackbear: "#5a5452", bison: "#6b4a30", bull: "#8a4a38", cow: "#a07050", elk: "#9a6a3c", moose: "#7c6450", ox: "#8a6a4a"
};
const FEATHER_TINT = { f_eagle: "#a07a4a", f_hawk: "#b0703a", f_owl: "#c0a888", f_condor: "#7a7a88", f_vulture: "#9a5a5a", f_robin: "#d0623a", f_oriole: "#f0a020", f_sparrow: "#a8826a", f_cardinal: "#d03a3a", f_bluejay: "#4a82d0", f_waxwing: "#c8a070", f_songbird: "#d8c040", f_woodpecker: "#c03a4a", f_duck: "#3a9a7a", f_goose: "#9a9a9a", f_loon: "#4a6a8a", f_seagull: "#d8dee6", f_turkey: "#8a5a30", f_pheasant: "#c0602a", f_quail: "#9a7a5a", f_pigeon: "#8a94a4", f_chicken: "#e0b060", f_rooster: "#c84a2a", f_crow: "#5a5a70", f_raven: "#4a4a68" };
const LEG_TINT = { L_whitebison: "#e8e4dc" };

// ---------- assemble ----------
const sym = (id, body) => `<symbol id="${id}" viewBox="0 0 64 64"><g fill="currentColor">${body}</g></symbol>`;
const alias = (id, to) => `<symbol id="${id}" viewBox="0 0 64 64"><use href="#${to}"/></symbol>`;
let sprite = "";
for (const [k, v] of Object.entries(A)) sprite += sym("m-" + k, v);
for (const [k, v] of Object.entries(LEG)) sprite += alias("m-" + k, "m-" + v);
for (const f of R.FEATHERS) sprite += alias("m-" + f.id, "s-feather");
for (const [k, v] of Object.entries(S)) sprite += sym("s-" + k, v);

const missing = [...R.ANIMALS, ...R.LEGENDS].filter(a => !A[a.id] && !LEG[a.id]).map(a => a.id);
if (missing.length) throw new Error("no silhouette for: " + missing.join(", "));

const tints = {};
for (const a of R.ANIMALS) tints[a.id] = TINT[a.id];
for (const l of R.LEGENDS) tints[l.id] = LEG_TINT[l.id] || TINT[LEG[l.id]];
for (const f of R.FEATHERS) tints[f.id] = FEATHER_TINT[f.id];
const css = Object.entries(tints).map(([k, v]) => `.t-${k}{--c:${v}}`).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${sprite}</defs></svg>`;
let html = readFileSync(join(root, "index.html"), "utf8");
const inject = (tag, content) => {
  const re = new RegExp(`(<!--${tag}-->)[\\s\\S]*?(<!--/${tag}-->)`);
  if (!re.test(html)) throw new Error("marker " + tag + " missing in index.html");
  html = html.replace(re, (_, a, b) => a + content + b);
};
inject("sprite", svg);
inject("tints", `<style>${css}</style>`);
writeFileSync(join(root, "index.html"), html);

// dev-only contact sheet for eyeballing the artwork
const cell = (id, c) => `<div style="display:inline-block;margin:6px;text-align:center;font:11px sans-serif;color:#ccc"><div style="width:96px;height:96px;border-radius:14px;background:color-mix(in srgb,${c} 28%,#1d160f);color:color-mix(in srgb,${c} 85%,#fff);--d:rgba(0,0,0,.5);display:grid;place-items:center"><svg width="80" height="80"><use href="#${id}"/></svg></div>${id}</div>`;
writeFileSync(join(root, "tools", "contact-sheet.html"), `<body style="background:#15110d">${svg}` + Object.keys(A).map(k => cell("m-" + k, TINT[k])).join("") + Object.keys(S).map(k => cell("s-" + k, "#b98a5a")).join("") + `</body>`);
console.log("symbols:", sprite.match(/<symbol/g).length, "sprite bytes:", svg.length, "css bytes:", css.length);
