/* MatheSnack – Move & Brain: Bewegungspause am Beamer
   - Strichfiguren als SVG mit CSS-Animation (zeigen, was zu tun ist)
   - Zeiten je Aufgabe in Sekunden, eigene Aufgaben und Bewegungsaufträge
     (nur auf dem Gerät der Lehrkraft gespeichert, nicht im Spielcode)
   Wird vor games.js geladen; GAMES, readyScreen usw. werden erst beim
   Spielen gebraucht. */
"use strict";

/* =====================================================================
   Strichfigur
   Eine Pose legt die Gelenkwinkel fest (Grad, im Uhrzeigersinn):
     x, y   Lage der Hüfte          o   Deckkraft
     torso  Oberkörper              sx, sy  Schultern verschieben
     aL/eL  linker Oberarm/Ellbogen aR/eR  rechter Arm
     tL/kL  linker Oberschenkel/Knie tR/kR rechtes Bein
     fx     Größe des Atem-Kreises (nur „breathe“)
   „L“ ist immer die Seite, die am Bildschirm links ist. Hängende Glieder
   haben 0°; positive Winkel drehen das untere Ende nach links.
   Seitenansicht: Blick nach rechts, negative Winkel = nach vorn.
   ===================================================================== */
const FIG_PARTS = ["root", "torso", "sh", "aL", "eL", "aR", "eR", "tL", "kL", "tR", "kR", "fx"];
const FIG_BASE = {
  front: { x: 60, y: 96, o: 1, torso: 0, sx: 0, sy: 0, aL: 16, eL: 0, aR: -16, eR: 0, tL: 4, kL: 0, tR: -4, kR: 0, fx: 1 },
  side: { x: 60, y: 96, o: 1, torso: 0, sx: 0, sy: 0, aL: 0, eL: -10, aR: 0, eR: -10, tL: 0, kL: 0, tR: 0, kR: 0, fx: 1 }
};
FIG_BASE.back = FIG_BASE.front;

/* Stuhl-Szene (Seitenansicht, Blick nach rechts, Lehne links) */
const SIT = { x: 104, y: 119, torso: -4, tL: -90, kL: 90, tR: -88, kR: 88, aL: -35, eL: -40, aR: -35, eR: -40 };
const BEHIND = { x: 62, y: 96, aL: -50, eL: -30, aR: -50, eR: -30 };
const UP_FRONT = { x: 118, y: 96, torso: 8, aL: 10, aR: -10 };
const WALK = { x: 88, y: 94, tR: -28, kR: 30, tL: 14, aL: -20, aR: 20 };

function sideSteps() {
  const xs = [60, 69, 78, 69, 60, 51, 42, 51, 60], fr = [];
  xs.forEach((x, i) => {
    fr.push([i * 12.5, { x }]);
    if (i < xs.length - 1) fr.push([i * 12.5 + 6.25, { x: (x + xs[i + 1]) / 2, tL: 15, tR: -15, y: 97.5 }]);
  });
  return fr;
}
const ARM_UP_L = { aL: 105, eL: 75 }, ARM_UP_R = { aR: -105, eR: -75 };
const ONE_LEG = { tL: 0, tR: -40, kR: 100, aL: 85, aR: -85 };
const SHAKE_A = { aL: 22, eL: 25, aR: -22, eR: -25 }, SHAKE_B = { aL: 36, eL: -25, aR: -36, eR: 25 };

/* Animationen: Ansicht, Dauer (s), Schlüsselbilder [%, Pose], Standbilder
   für die Bilderreihe (bei „Bewegung reduzieren“), hervorgehobene Glieder */
const ANIMS = {
  /* Regeln */
  tfTrue: { view: "side", scene: "chair", dur: 3.6, still: [12, 78], frames: [[0, { ...SIT, o: 0 }], [6, SIT], [28, SIT], [44, UP_FRONT], [60, WALK], [78, BEHIND], [94, BEHIND], [100, { ...BEHIND, o: 0 }]] },
  tfFalse: { view: "side", scene: "chair", dur: 3.6, still: [12, 78], frames: [[0, { ...BEHIND, o: 0 }], [6, BEHIND], [28, BEHIND], [44, WALK], [60, UP_FRONT], [78, SIT], [94, SIT], [100, { ...SIT, o: 0 }]] },
  armLeft: { view: "back", dur: 2.4, still: [0, 50], hl: ["eL"], frames: [[0, {}], [25, ARM_UP_L], [75, ARM_UP_L], [100, {}]] },
  armRight: { view: "back", dur: 2.4, still: [0, 50], hl: ["eR"], frames: [[0, {}], [25, ARM_UP_R], [75, ARM_UP_R], [100, {}]] },
  /* Bewegungsaufträge */
  squat: { view: "side", dur: 2.4, still: [0, 50], frames: [[0, {}], [12, {}], [42, { x: 52.5, y: 118, torso: 35, tL: -70, kL: 110, tR: -70, kR: 110, aL: -125, eL: 0, aR: -125, eR: 0 }], [58, { x: 52.5, y: 118, torso: 35, tL: -70, kL: 110, tR: -70, kR: 110, aL: -125, eL: 0, aR: -125, eR: 0 }], [88, {}], [100, {}]] },
  shoulders: { view: "front", dur: 1.8, still: [0, 40], hl: ["sh"], frames: [[0, {}], [20, { sy: -4, sx: 0 }], [40, { sy: -7, aL: 6, aR: -6 }], [70, { sy: -2, aL: 12, aR: -12 }], [100, {}]] },
  march: { view: "side", dur: 1.1, still: [0, 50], frames: [[0, { tR: -45, kR: 55, tL: 4, aL: -28, aR: 28 }], [50, { tL: -45, kL: 55, tR: 4, aL: 28, aR: -28 }], [100, { tR: -45, kR: 55, tL: 4, aL: -28, aR: 28 }]] },
  stretch: { view: "front", dur: 3.2, still: [0, 30, 70], frames: [[0, {}], [22, { aL: 172, aR: -172, y: 91 }], [46, { aL: 172, aR: -172, y: 91 }], [58, SHAKE_A], [64, SHAKE_B], [70, SHAKE_A], [76, SHAKE_B], [82, SHAKE_A], [92, {}], [100, {}]] },
  knees: { view: "side", dur: 1.3, still: [0, 50], frames: [[0, { tR: -88, kR: 92, aL: -45, eL: -40, aR: 30 }], [50, { tL: -88, kL: 92, aR: -45, eR: -40, aL: 30 }], [100, { tR: -88, kR: 92, aL: -45, eL: -40, aR: 30 }]] },
  oneleg: { view: "front", dur: 3, still: [0, 40], frames: [[0, {}], [20, ONE_LEG], [45, { ...ONE_LEG, torso: 4 }], [70, { ...ONE_LEG, torso: -4 }], [88, ONE_LEG], [100, {}]] },
  breathe: { view: "front", dur: 7, still: [0, 40], fx: true, frames: [[0, { fx: 0.55 }], [28, { fx: 1.15, aL: 75, aR: -75, y: 95 }], [57, { fx: 1.15, aL: 75, aR: -75, y: 95 }], [100, { fx: 0.55 }]] },
  sidestep: { view: "front", dur: 3.6, still: [0, 25, 75], frames: sideSteps() },
  cross: { view: "front", dur: 2, still: [0, 25, 75], frames: [[0, {}], [22, { torso: -8, aR: 55, eR: 70, tL: -95, kL: 125 }], [34, { torso: -8, aR: 55, eR: 70, tL: -95, kL: 125 }], [50, {}], [72, { torso: 8, aL: -55, eL: -70, tR: 95, kR: -125 }], [84, { torso: 8, aL: -55, eL: -70, tR: 95, kR: -125 }], [100, {}]] },
  armcircle: { view: "side", dur: 1.6, linear: true, still: [0, 25, 50, 75], hl: ["aL", "eL", "aR", "eR"], frames: [[0, { aL: 0, eL: 0, aR: 0, eR: 0 }], [100, { aL: -360, eL: 0, aR: -360, eR: 0 }]] },
  jack: { view: "front", dur: 1.1, still: [0, 50], frames: [[0, {}], [45, { aL: 160, aR: -160, tL: 20, tR: -20, y: 99 }], [55, { aL: 160, aR: -160, tL: 20, tR: -20, y: 99 }], [100, {}]] },
  fingers: { hand: true, dur: 5, still: [0, 20, 58] }
};
/* Auswahl für eigene Bewegungsaufträge (Reihenfolge = Liste im Editor) */
const MOVE_ANIMS = ["squat", "shoulders", "march", "stretch", "knees", "oneleg", "breathe", "sidestep", "cross", "fingers", "armcircle", "jack"];
/* Eingebaute Bewegungsaufträge: Text aus i18n "move.list", Bild hier (gleiche Reihenfolge) */
const MOVE_LIST_ANIMS = ["squat", "shoulders", "march", "stretch", "knees", "oneleg", "breathe", "sidestep", "cross", "fingers", "armcircle", "jack"];

/* Hand für die Finger-Gymnastik: ein Finger nach dem anderen beugt sich,
   der Daumen tippt an seine Spitze (Hand von vorn, Daumen links) */
const HAND = { thumb: [44, 116], rest: [20, 88], fingers: [[[50, 82], [46, 38]], [[63, 78], [63, 29]], [[76, 80], [79, 35]], [[88, 88], [95, 52]]], bend: 0.42 };
function vecTo([bx, by], [px, py]) {
  const dx = px - bx, dy = py - by;
  return { a: Math.atan2(dx, -dy) * 180 / Math.PI, l: Math.hypot(dx, dy) };
}
/* Zustand k: −1 = alle gestreckt, 0…3 = Finger k gebeugt und berührt */
function handState(k) {
  const st = { th: vecTo(HAND.thumb, HAND.rest), f: HAND.fingers.map(([b, tip]) => ({ ...vecTo(b, tip), s: 1 })) };
  if (k >= 0) {
    const [b, tip] = HAND.fingers[k], q = HAND.bend;
    st.f[k].s = q;
    const meet = [b[0] + (tip[0] - b[0]) * q, b[1] + (tip[1] - b[1]) * q];
    st.th = vecTo(HAND.thumb, meet);
    st.th.l -= 3;
  }
  return st;
}
HAND.frames = (() => {
  const f = [[0, handState(-1)], [8, handState(-1)]];
  for (let k = 0; k < 4; k++) f.push([16 + k * 19, handState(k)], [24 + k * 19, handState(k)], [k < 3 ? 30 + k * 19 : 94, handState(-1)]);
  f.push([100, handState(-1)]);
  return f;
})();

/* ---------- Posen berechnen ---------- */
function poseAt(anim, pct) {
  const base = FIG_BASE[anim.view];
  const fr = anim.frames.map(([p, o]) => [p, { ...base, ...o }]);
  if (pct <= fr[0][0]) return fr[0][1];
  for (let i = 1; i < fr.length; i++) {
    if (pct <= fr[i][0]) {
      const [p0, a] = fr[i - 1], [p1, b] = fr[i];
      const k = (pct - p0) / Math.max(1e-9, p1 - p0);
      const out = {};
      for (const key of Object.keys(a)) out[key] = a[key] + (b[key] - a[key]) * k;
      return out;
    }
  }
  return fr[fr.length - 1][1];
}
function handAt(pct) {
  const f = HAND.frames, mix = (a, b, k) => a + (b - a) * k;
  for (let i = 1; i < f.length; i++) if (pct <= f[i][0]) {
    const [p0, A] = f[i - 1], [p1, B] = f[i], k = (pct - p0) / Math.max(1e-9, p1 - p0);
    return { th: { a: mix(A.th.a, B.th.a, k), l: mix(A.th.l, B.th.l, k) }, f: A.f.map((x, j) => ({ a: x.a, l: x.l, s: mix(x.s, B.f[j].s, k) })) };
  }
  return f[f.length - 1][1];
}
const r2 = v => Math.round(v * 100) / 100;
function partCss(part, P) {
  if (part === "root") return `transform:translate(${r2(P.x)}px,${r2(P.y)}px);opacity:${r2(P.o)}`;
  if (part === "sh") return `transform:translate(${r2(P.sx)}px,${r2(P.sy)}px)`;
  if (part === "fx") return `transform:scale(${r2(P.fx)})`;
  return `transform:rotate(${r2(P[part])}deg)`;
}
const vecCss = (q, s2 = 1) => `transform:rotate(${r2(q.a)}deg) scale(1,${r2(q.l * s2)})`;

/* ---------- Keyframes einmalig erzeugen ---------- */
let figCssReady = false;
function ensureFigCss() {
  if (figCssReady) return;
  figCssReady = true;
  let css = "";
  for (const [name, anim] of Object.entries(ANIMS)) {
    const ease = anim.linear ? "linear" : "ease-in-out";
    if (anim.hand) {
      css += `@keyframes mb-${name}-th{${HAND.frames.map(([p, H]) => `${p}%{${vecCss(H.th)}}`).join("")}}` +
        `.fig.a-${name} .p-th{animation:mb-${name}-th ${anim.dur}s ${ease} infinite}`;
      HAND.fingers.forEach((_, j) => {
        css += `@keyframes mb-${name}-f${j}{${HAND.frames.map(([p, H]) => `${p}%{${vecCss(H.f[j], H.f[j].s)}}`).join("")}}` +
          `.fig.a-${name} .p-f${j}{animation:mb-${name}-f${j} ${anim.dur}s ${ease} infinite}`;
      });
      continue;
    }
    const poses = anim.frames.map(([p]) => [p, poseAt(anim, p)]);
    for (const part of FIG_PARTS) {
      const vals = poses.map(([p, P]) => [p, partCss(part, P)]);
      if (vals.every(v => v[1] === vals[0][1])) continue;
      css += `@keyframes mb-${name}-${part}{${vals.map(([p, c]) => `${p}%{${c}}`).join("")}}` +
        `.fig.a-${name} .p-${part}{animation:mb-${name}-${part} ${anim.dur}s ${ease} infinite}`;
    }
  }
  document.head.append(h("style", { id: "move-anim-css" }, css));
}

/* ---------- SVG-Markup ---------- */
function figMarkup(anim, P, opts) {
  const view = anim.view, side = view === "side";
  const st = part => ` class="p-${part}${anim.hl && anim.hl.includes(part) && /^e/.test(part) ? " hl" : ""}" style="${partCss(part, P)}"`;
  const hl = part => anim.hl && anim.hl.includes(part) ? " hl" : "";
  const sx = side ? 0 : 8, hx = side ? 0 : 5;
  const leg = (t, k, ox, far) =>
    `<g class="limb${far ? " far" : ""}${hl(t)}" transform="translate(${ox},0)"><g${st(t)}><line x1="0" y1="0" x2="0" y2="25"/>` +
    `<g transform="translate(0,25)"><g${st(k)}><line x1="0" y1="0" x2="0" y2="24"/>${side ? '<line x1="0" y1="24" x2="7" y2="24"/>' : ""}</g></g></g></g>`;
  const arm = (a, e, ox, far) =>
    `<g class="limb${far ? " far" : ""}${hl(a)}" transform="translate(${ox},-40)"><g${st(a)}><line x1="0" y1="0" x2="0" y2="21"/>` +
    `<g transform="translate(0,21)"><g${st(e)}><line x1="0" y1="0" x2="0" y2="18"/><circle class="hand" cx="0" cy="20" r="3.2"/></g></g></g></g>`;
  const face = view === "front" ? '<circle class="eye" cx="-3.6" cy="-58" r="1.7"/><circle class="eye" cx="3.6" cy="-58" r="1.7"/><path class="mouth" d="M-4 -52 Q0 -48.5 4 -52"/>'
    : side ? '<circle class="eye" cx="4.5" cy="-58" r="1.7"/>' : '<path class="hair" d="M-9 -60 Q0 -70 9 -60"/>';
  const fx = anim.fx ? `<g transform="translate(0,-24)"><g${st("fx")}><circle class="fx" r="15"/></g></g>` : "";
  const torso = `<g${st("torso")}>${fx}` +
    (side ? `<g${st("sh")}>${arm("aL", "eL", 0, true)}</g>` : "") +
    `<line x1="0" y1="0" x2="0" y2="-43"/>${side ? "" : '<line x1="-8" y1="-40" x2="8" y2="-40"/>'}` +
    `<circle class="head" cx="0" cy="-56" r="10.5"/>${face}` +
    (side ? `<g${st("sh")}>${arm("aR", "eR", 0, false)}</g>` : `<g${st("sh")}>${arm("aL", "eL", -sx, false)}${arm("aR", "eR", sx, false)}</g>`) +
    `</g>`;
  const legs = side ? leg("tL", "kL", 0, true) + leg("tR", "kR", 0, false) : (hx ? '<line x1="-5" y1="0" x2="5" y2="0"/>' : "") + leg("tL", "kL", -hx) + leg("tR", "kR", hx);
  const chair = anim.scene === "chair"
    ? '<g class="chair"><line x1="96" y1="70" x2="96" y2="147"/><line x1="96" y1="124" x2="138" y2="124"/><line x1="136" y1="124" x2="136" y2="147"/></g>' : "";
  const w = anim.scene === "chair" ? 200 : 120;
  return `<svg class="fig${opts.anim ? " a-" + opts.name : ""}" viewBox="0 0 ${w} 160" aria-hidden="true" focusable="false">` +
    `<line class="floor" x1="6" y1="148" x2="${w - 6}" y2="148"/>${chair}<g${st("root")}>${legs}${torso}</g></svg>`;
}
function handMarkup(H, opts) {
  const vec = (cls, [x, y], q, s2, extra) => `<g transform="translate(${x},${y})"><g class="${cls}" style="${vecCss(q, s2)}"><line ${extra || ""}x1="0" y1="0" x2="0" y2="-1"/></g></g>`;
  return `<svg class="fig hand${opts.anim ? " a-" + opts.name : ""}" viewBox="0 0 120 160" aria-hidden="true" focusable="false">` +
    HAND.fingers.map(([b], j) => vec("p-f" + j, b, H.f[j], H.f[j].s, 'class="finger" ')).join("") +
    `<rect class="palm" x="40" y="76" width="54" height="64" rx="20"/><line x1="58" y1="140" x2="58" y2="156"/><line x1="78" y1="140" x2="78" y2="156"/>` +
    vec("p-th", HAND.thumb, H.th, 1, 'class="thumb" ') + `</svg>`;
}

/* Figur als Element. still: Standbild bei pct %. Ohne still läuft die
   Animation; bei „Bewegung reduzieren“ kommt stattdessen eine Bilderreihe. */
function reduceMotion() { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }
function figure(name, opt = {}) {
  const anim = ANIMS[name];
  if (!anim) return null;
  const one = (pct, animate) => anim.hand
    ? handMarkup(handAt(pct), { anim: animate, name })
    : figMarkup(anim, poseAt(anim, pct), { anim: animate, name });
  if (opt.still != null) return h("div", { class: "figbox still", html: one(opt.still, false) });
  if (opt.strip || reduceMotion()) {
    return h("div", { class: "figbox strip" }, anim.still.map((p, i) => [
      i ? h("span", { class: "strip-arrow", "aria-hidden": "true" }, "➜") : null,
      h("div", { class: "strip-frame", html: one(p, false) })]));
  }
  ensureFigCss();
  return h("div", { class: "figbox", html: one(0, true) });
}

/* =====================================================================
   Einstellungen und eigene Aufgaben (nur auf diesem Gerät)
   ===================================================================== */
const MOVE_LIM = { ask: [3, 60, 10], show: [2, 30, 5], ex: [5, 90, 15] };
const MOVE_MAX_OWN = 60, MOVE_MAX_LEN = 90;
function moveOpts() {
  const raw = store.get("move.opts", {}) || {};
  const o = {};
  for (const [k, [lo, hi, def]] of Object.entries(MOVE_LIM)) {
    const v = Math.round(Number(raw[k]));
    o[k] = Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def;
  }
  o.intro = raw.intro !== false;
  o.builtin = raw.builtin !== false;
  o.src = [0, 1, 2].includes(raw.src) ? raw.src : 0;
  return o;
}
function setMoveOpt(k, v) { const o = moveOpts(); o[k] = v; store.set("move.opts", o); }
const cleanText = (v, n = MOVE_MAX_LEN) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
function moveOwn() {
  const raw = store.get("move.own", {}) || {};
  const arr = v => (Array.isArray(v) ? v : []).slice(0, MOVE_MAX_OWN);
  return {
    tf: arr(raw.tf).map(x => ({ s: cleanText(x && x.s), v: !!(x && x.v) })).filter(x => x.s),
    cmp: arr(raw.cmp).map(x => ({ l: cleanText(x && x.l, 40), r: cleanText(x && x.r, 40), m: x && x.m === "r" ? "r" : "l" })).filter(x => x.l && x.r),
    ex: arr(raw.ex).map(x => ({ s: cleanText(x && x.s), anim: x && MOVE_ANIMS.includes(x.anim) ? x.anim : "" })).filter(x => x.s)
  };
}
function saveMoveOwn(own) { return store.set("move.own", own); }

/* Plus/Minus-Feld für Sekunden */
function secStepper(label, key) {
  const [lo, hi] = MOVE_LIM[key];
  let v = moveOpts()[key];
  const out = h("output", { class: "stp-val", "aria-live": "polite" });
  const minus = h("button", { class: "btn stp", type: "button", "aria-label": t("move.set.less", { s: label }) }, "−");
  const plus = h("button", { class: "btn stp", type: "button", "aria-label": t("move.set.more", { s: label }) }, "+");
  const paint = () => { out.textContent = t("unit.sec", { n: v }); minus.disabled = v <= lo; plus.disabled = v >= hi; };
  const change = d => { v = Math.min(hi, Math.max(lo, v + d)); setMoveOpt(key, v); paint(); };
  minus.addEventListener("click", () => change(-1));
  plus.addEventListener("click", () => change(1));
  paint();
  return h("div", { class: "stp-row" }, h("span", null, label), h("div", { class: "stp-box", role: "group", "aria-label": label }, minus, out, plus));
}
function moveSwitch(label, key) {
  const sw = h("button", { type: "button", role: "switch", class: "switch", "aria-checked": String(moveOpts()[key]), "aria-label": label, onclick: () => {
    const v = !moveOpts()[key];
    setMoveOpt(key, v);
    sw.setAttribute("aria-checked", String(v));
  } }, h("span", { class: "knob" }));
  return h("div", { class: "setrow" }, h("span", null, label), sw);
}
function ownSummary(own) {
  return t("move.own.count", { a: own.tf.length, b: own.cmp.length, c: own.ex.length });
}

/* Zusatzfelder auf der Einstellungsseite von Move & Brain (teacher.js) */
function moveConfigExtras(back) {
  const o = moveOpts(), own = moveOwn();
  const src = h("select", { class: "select", id: "fMoveSrc" },
    [0, 1, 2].map(i => h("option", { value: i, selected: i === o.src }, t(["move.src.topic", "move.src.mix", "move.src.own"][i]))));
  src.addEventListener("change", () => setMoveOpt("src", Number(src.value)));
  return [
    h("div", { class: "card form" },
      h("h3", { class: "card-title" }, "⏱ " + t("move.set.times")),
      secStepper(t("move.set.ask"), "ask"),
      secStepper(t("move.set.show"), "show"),
      secStepper(t("move.set.ex"), "ex"),
      moveSwitch(t("move.set.intro"), "intro")),
    h("div", { class: "card form" },
      h("h3", { class: "card-title" }, "✏️ " + t("move.own.title")),
      h("label", { class: "field" }, h("span", null, t("move.src")), src),
      h("p", { class: "muted small" }, ownSummary(own)),
      h("button", { class: "btn", type: "button", id: "btnMoveOwn", onclick: () => screenMoveOwn(back) }, t("move.own.edit")))
  ];
}

/* Editor für eigene Aufgaben und Bewegungsaufträge */
function screenMoveOwn(back) {
  go(root => {
    let own = moveOwn();
    const save = () => { if (!saveMoveOwn(own)) toast(t("move.own.saveFailed")); };
    const full = list => { if (list.length >= MOVE_MAX_OWN) { toast(t("move.own.full", { n: MOVE_MAX_OWN })); return true; } return false; };
    const listEl = (items, render, kind) => h("ul", { class: "ownlist" }, items.length ? items.map((x, i) =>
      h("li", null, h("span", { class: "own-text" }, render(x)),
        h("button", { class: "btn ghost small own-del", type: "button", "aria-label": t("move.own.delete") + ": " + (x.s || x.l + " / " + x.r), onclick: () => {
          own[kind].splice(i, 1); save(); draw();
        } }, "✕"))) : h("li", { class: "muted" }, t("move.own.none")));

    /* Wahr/Falsch */
    const tfIn = h("input", { class: "numinput", id: "ownTfText", maxlength: MOVE_MAX_LEN, placeholder: t("move.own.tf.ph"), "aria-label": t("move.own.tf.label"), autocomplete: "off" });
    let tfVal = true;
    const tfSeg = h("div");
    const paintTfSeg = () => tfSeg.replaceChildren(segmented(t("move.own.tf.truth"), [[true, t("move.true")], [false, t("move.false")]], tfVal, v => { tfVal = v; paintTfSeg(); }));
    paintTfSeg();
    const addTf = () => {
      const s2 = cleanText(tfIn.value);
      if (!s2) { tfIn.focus(); return; }
      if (full(own.tf)) return;
      own.tf.push({ s: s2, v: tfVal }); save(); tfIn.value = ""; draw(); tfIn.focus();
    };
    tfIn.addEventListener("keydown", e => { if (e.key === "Enter") addTf(); });

    /* Was ist mehr? */
    const lIn = h("input", { class: "numinput", id: "ownCmpL", maxlength: 40, placeholder: t("move.own.cmp.phL"), "aria-label": t("move.own.cmp.left"), autocomplete: "off" });
    const rIn = h("input", { class: "numinput", id: "ownCmpR", maxlength: 40, placeholder: t("move.own.cmp.phR"), "aria-label": t("move.own.cmp.right"), autocomplete: "off" });
    let cmpVal = "l";
    const cmpSeg = h("div");
    const paintCmpSeg = () => cmpSeg.replaceChildren(segmented(t("move.own.cmp.which"), [["l", t("move.leftMore")], ["r", t("move.rightMore")]], cmpVal, v => { cmpVal = v; paintCmpSeg(); }));
    paintCmpSeg();
    const addCmp = () => {
      const l = cleanText(lIn.value, 40), r = cleanText(rIn.value, 40);
      if (!l) { lIn.focus(); return; }
      if (!r) { rIn.focus(); return; }
      if (full(own.cmp)) return;
      own.cmp.push({ l, r, m: cmpVal }); save(); lIn.value = ""; rIn.value = ""; draw(); lIn.focus();
    };
    rIn.addEventListener("keydown", e => { if (e.key === "Enter") addCmp(); });

    /* Bewegungsaufträge */
    const exIn = h("input", { class: "numinput", id: "ownExText", maxlength: MOVE_MAX_LEN, placeholder: t("move.own.ex.ph"), "aria-label": t("move.own.ex.label"), autocomplete: "off" });
    const animSel = h("select", { class: "select", id: "ownExAnim", "aria-label": t("move.own.ex.anim") },
      h("option", { value: "" }, t("move.anim.none")),
      MOVE_ANIMS.map(k => h("option", { value: k }, t("move.anim." + k))));
    const preview = h("div", { class: "own-preview" });
    const paintPreview = () => preview.replaceChildren(animSel.value ? figure(animSel.value) : h("span", { class: "muted small" }, t("move.own.ex.noAnim")));
    animSel.addEventListener("change", paintPreview);
    paintPreview();
    const addEx = () => {
      const s2 = cleanText(exIn.value);
      if (!s2) { exIn.focus(); return; }
      if (full(own.ex)) return;
      own.ex.push({ s: s2, anim: animSel.value }); save(); exIn.value = ""; draw(); exIn.focus();
    };
    exIn.addEventListener("keydown", e => { if (e.key === "Enter") addEx(); });

    const lists = { tf: h("div"), cmp: h("div"), ex: h("div") };
    function draw() {
      lists.tf.replaceChildren(listEl(own.tf, x => [x.s, " ", h("strong", { class: x.v ? "good" : "bad" }, x.v ? t("move.true") : t("move.false"))], "tf"));
      lists.cmp.replaceChildren(listEl(own.cmp, x => [x.l, h("span", { class: "muted" }, " " + t("move.or") + " "), x.r, " ", h("strong", null, x.m === "l" ? t("move.leftMore") : t("move.rightMore"))], "cmp"));
      lists.ex.replaceChildren(listEl(own.ex, x => [x.s, x.anim ? h("span", { class: "muted" }, " · " + t("move.anim." + x.anim)) : null], "ex"));
    }
    draw();
    const backBtn = () => h("button", { class: "btn", type: "button", onclick: back }, "‹ " + t("move.own.back"));
    root.append(
      h("p", { class: "lead" }, t("move.own.lead")),
      h("section", { class: "card form own-sec" },
        h("h3", { class: "card-title" }, t("set.motion.tf")),
        h("p", { class: "muted small" }, t("move.own.tf.hint")),
        tfIn, tfSeg, h("button", { class: "btn primary", type: "button", id: "ownTfAdd", onclick: addTf }, "+ " + t("move.own.add")), lists.tf),
      h("section", { class: "card form own-sec" },
        h("h3", { class: "card-title" }, t("set.motion.cmp")),
        h("p", { class: "muted small" }, t("move.own.cmp.hint")),
        h("div", { class: "own-pair" }, lIn, h("span", { class: "muted" }, t("move.or")), rIn), cmpSeg,
        h("button", { class: "btn primary", type: "button", id: "ownCmpAdd", onclick: addCmp }, "+ " + t("move.own.add")), lists.cmp),
      h("section", { class: "card form own-sec" },
        h("h3", { class: "card-title" }, t("move.own.ex.title")),
        h("p", { class: "muted small" }, t("move.own.ex.hint")),
        exIn, h("div", { class: "own-anim" }, h("label", { class: "field" }, h("span", null, t("move.own.ex.anim")), animSel), preview),
        h("button", { class: "btn primary", type: "button", id: "ownExAdd", onclick: addEx }, "+ " + t("move.own.add")), lists.ex,
        moveSwitch(t("move.set.builtin"), "builtin")),
      h("div", { class: "row center" }, backBtn(),
        h("button", { class: "btn ghost", type: "button", onclick: () => confirmDialog(t("move.own.clearAsk"), () => { own = { tf: [], cmp: [], ex: [] }; save(); draw(); }) }, t("move.own.clear"))));
  }, { title: t("move.own.title") });
}

/* =====================================================================
   Das Spiel
   ===================================================================== */
/* Stapel: mischt, gibt alles einmal aus, mischt neu (ohne direkte Wiederholung) */
function moveDeck(list, r) {
  let order = [], i = 0, last = null;
  return () => {
    if (!list.length) return null;
    if (i >= order.length) {
      order = r.shuffle(list); i = 0;
      if (order.length > 1 && order[0] === last) order.push(order.shift());
    }
    last = order[i++];
    return last;
  };
}
function ruleChip(kind, cls, label, sub) {
  return h("div", { class: "rule-chip " + cls }, figure(kind, { still: kind.startsWith("tf") ? 78 : 50 }),
    h("div", null, h("strong", null, label), h("small", null, sub)));
}
function tfRule() {
  return h("div", { class: "move-rules" },
    ruleChip("tfTrue", "yes", t("move.true"), t("move.tf.true")),
    ruleChip("tfFalse", "no", t("move.false"), t("move.tf.false")));
}
function cmpRule() {
  return h("div", { class: "move-rules" },
    ruleChip("armLeft", "", t("move.leftMore"), t("move.cmp.left")),
    ruleChip("armRight", "", t("move.rightMore"), t("move.cmp.right")));
}
/* „So geht's“ – vor dem Start, mit Animation */
function moveExplain(ctx, mode, notes, onGo) {
  const k = mode === 1 ? 1 : 0;
  const panel = (name, cls, title, text) => h("div", { class: "explain-panel " + cls }, figure(name), h("strong", null, title), h("span", null, text));
  const panels = mode === 1
    ? [panel("armLeft", "", t("move.leftMore"), t("move.cmp.left")), panel("armRight", "", t("move.rightMore"), t("move.cmp.right"))]
    : [panel("tfTrue", "yes", t("move.true"), t("move.tf.trueLong")), panel("tfFalse", "no", t("move.false"), t("move.tf.falseLong"))];
  ctx.root.replaceChildren(h("div", { class: "move-explain center-stage" },
    h("h2", null, t(["move.explain.tf", "move.explain.cmp"][k])),
    h("p", { class: "explain-start" }, t(["move.explain.tfStart", "move.explain.cmpStart"][k])),
    h("div", { class: "explain-panels" }, panels),
    h("p", { class: "muted" }, t(["move.explain.tfNote", "move.explain.cmpNote"][k])),
    mode === 2 ? h("p", { class: "explain-mix" }, "⚡ " + t("move.explain.mix")) : null,
    notes.map(n => h("p", { class: "notice warn" }, n)),
    h("button", { class: "btn primary xl", type: "button", onclick: onGo }, t("move.explain.go"))));
}

function playMove(ctx) {
  const minutes = gameSetting(ctx.cfg);
  let mode = gameSetting(ctx.cfg, "b");
  const o = moveOpts(), own = moveOwn();
  const r = makeRng(ctx.cfg.seed ^ 0x40E);
  const notes = [];

  /* Quellen: Thema, eigene Aufgaben oder beides */
  const ownCmp = o.src ? own.cmp : [], ownTf = o.src ? own.tf : [];
  let topicOn = o.src !== 2;
  if (o.src === 2 && !(mode === 1 ? ownCmp.length : ownTf.length)) { topicOn = true; notes.push(t("move.note.noOwn")); }
  const numPool = mode === 1 && topicOn ? ctx.items(60, { needNum: true }) : [];
  if (mode === 1 && numPool.length < 6 && !ownCmp.length) { mode = 0; topicOn = true; notes.push(t("move.note.noCmp")); }
  const textPool = mode !== 1 ? ctx.items(60, {}) : [];
  const topicCmpOn = mode === 1 && topicOn && numPool.length >= 6;
  const topicTfOn = mode !== 1 && (topicOn || !ownTf.length);
  const nextTopicTf = moveDeck(topicTfOn ? textPool : [], r), nextOwnTf = moveDeck(mode !== 1 ? ownTf : [], r);
  const nextOwnCmp = moveDeck(mode === 1 ? ownCmp : [], r);
  const builtin = t("move.list").map((s2, i) => ({ s: s2, anim: MOVE_LIST_ANIMS[i] || "" }));
  const exList = [...(o.builtin || !own.ex.length ? builtin : []), ...own.ex];
  const nextEx = moveDeck(exList, r);
  const pickSource = (topicOk, ownOk) => topicOk && ownOk ? (r.chance(0.5) ? "own" : "topic") : ownOk ? "own" : "topic";

  let step = 0, round = 0, phase = "ask", phaseEnd = 0, phaseLen = 0, end = 0, paused = 0, timer = null, cur = null, running = false;
  const total = minutes * 60;
  const timeEl = pill(""), nrEl = pill("");
  const rule = h("div", { class: "move-rule-wrap" });
  const big = h("div", { class: "move-big" });
  const reveal = h("div", { class: "move-reveal", "aria-live": "polite" });
  const bar = h("div", { class: "timebar" }, h("div"));
  const pauseBtn = h("button", { class: "btn", type: "button" }, t("pause"));
  const skipBtn = h("button", { class: "btn", type: "button" }, t("move.skip"));
  const stopBtn = h("button", { class: "btn ghost", type: "button" }, t("move.stop"));
  const stage = h("div", { class: "game leader-wide move-stage" }, hud(timeEl, nrEl), rule, bar, big, reveal, h("div", { class: "row center" }, pauseBtn, skipBtn, stopBtn));

  function makeStep() {
    step++;
    const kind = mode === 2 ? (step % 2 ? "tf" : "move") : mode === 1 ? "cmp" : "tf";
    if (kind !== "move") round++;
    if (kind === "move") {
      const ex = nextEx() || builtin[0];
      return { kind, text: ex.s, anim: ex.anim, len: o.ex, show: 0 };
    }
    if (kind === "cmp") {
      if (pickSource(topicCmpOn, ownCmp.length > 0) === "own") {
        const c = nextOwnCmp();
        return { kind, a: { q: c.l }, b: { q: c.r }, leftMore: c.m === "l", len: o.ask, show: o.show };
      }
      let a, b;
      for (let tr = 0; tr < 40; tr++) { a = r.pick(numPool); b = r.pick(numPool); if (a !== b && Math.abs(a.num - b.num) > 1e-9) break; }
      return { kind, a, b, leftMore: a.num > b.num, len: o.ask, show: o.show, values: true };
    }
    if (pickSource(topicTfOn, ownTf.length > 0) === "own") {
      const x = nextOwnTf();
      return { kind, text: x.s, truth: x.v, len: o.ask, show: o.show };
    }
    const it = nextTopicTf();
    const truth = r.chance(0.5);
    return { kind, it, truth, text: statementText(it, truth ? it.a : r.pick(it.wrong)), len: o.ask, show: o.show };
  }
  function setPhase(p, len) { phase = p; phaseLen = len; phaseEnd = Date.now() + len * 1000; }
  function showAsk() {
    cur = makeStep();
    setPhase("ask", cur.len);
    stage.classList.toggle("is-ex", cur.kind === "move");
    nrEl.textContent = cur.kind === "move" ? "⚡ " + t("move.motion") : t("move.impulse", { n: round });
    reveal.replaceChildren(); reveal.className = "move-reveal";
    if (cur.kind === "move") {
      rule.replaceChildren(h("div", { class: "move-rule" }, t("move.ex.join")));
      big.replaceChildren(h("div", { class: "move-ex" }, cur.anim ? figure(cur.anim) : null, h("div", { class: "move-ex-text" }, cur.text)));
    } else if (cur.kind === "cmp") {
      rule.replaceChildren(cmpRule());
      big.replaceChildren(h("div", { class: "cmp" }, h("div", { class: "cmp-side" }, h("small", null, t("move.left")), cur.a.q), h("div", { class: "cmp-vs" }, t("move.or")), h("div", { class: "cmp-side" }, h("small", null, t("move.right")), cur.b.q)));
    } else {
      rule.replaceChildren(tfRule());
      big.replaceChildren(h("span", null, cur.text));
    }
  }
  function showReveal() {
    setPhase("show", cur.show);
    sfx("tick");
    if (cur.kind === "tf") {
      reveal.className = "move-reveal with-fig " + (cur.truth ? "yes" : "no");
      reveal.replaceChildren(figure(cur.truth ? "tfTrue" : "tfFalse", { still: 78 }),
        h("div", null, cur.truth ? t("move.true") : t("move.false"),
          h("small", null, cur.truth ? t("move.tf.true") : t("move.tf.false")),
          !cur.truth && cur.it ? h("small", null, t("move.correct", { s: statementText(cur.it, cur.it.a) })) : null));
    } else if (cur.kind === "cmp") {
      reveal.className = "move-reveal with-fig yes";
      reveal.replaceChildren(figure(cur.leftMore ? "armLeft" : "armRight", { still: 50 }),
        h("div", null, cur.leftMore ? t("move.leftMore") : t("move.rightMore"),
          cur.values ? h("small", null, `${statementText(cur.a, cur.a.a)}   |   ${statementText(cur.b, cur.b.a)}`) : null));
    }
  }
  function advance() { if (phase === "ask" && cur.show) showReveal(); else showAsk(); }
  function tick() {
    if (paused || !running) return;
    const now = Date.now();
    const left = (end - now) / 1000;
    timeEl.textContent = "⏱ " + fmtTime(left);
    bar.firstChild.style.width = Math.max(0, (phaseEnd - now) / (phaseLen * 1000) * 100) + "%";
    if (left <= 0) { stop(); return; }
    if (now >= phaseEnd) advance();
  }
  function setPaused(on) {
    if (!running || !!paused === on) return;
    if (on) { paused = Date.now(); pauseBtn.textContent = t("resume"); }
    else { const d = Date.now() - paused; end += d; phaseEnd += d; paused = 0; pauseBtn.textContent = t("pause"); }
    stage.classList.toggle("paused", on);
  }
  function stop() {
    if (!running) return;
    running = false;
    cleanup();
    sfx("gong");
    ctx.finish({ big: "👏", unit: t("move.done"), lines: [t("move.done.text")] });
  }
  /* Präsentations-Fernbedienung: → / Bild ↓ = weiter, Leertaste/P = Pause */
  const onKey = e => {
    if (!running || e.altKey || e.ctrlKey || e.metaKey) return;
    if ((e.key === "ArrowRight" || e.key === "PageDown") && !paused) { e.preventDefault(); advance(); }
    else if ((e.key === " " && !(e.target instanceof HTMLButtonElement)) || e.key === "p" || e.key === "P") { e.preventDefault(); setPaused(!paused); }
  };
  /* App im Hintergrund: Zeit anhalten */
  const onVis = () => { if (document.visibilityState === "hidden") setPaused(true); };
  function cleanup() {
    clearInterval(timer); timer = null;
    keepAwake(false);
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("visibilitychange", onVis);
  }
  pauseBtn.addEventListener("click", () => setPaused(!paused));
  skipBtn.addEventListener("click", () => { if (!paused) advance(); });
  stopBtn.addEventListener("click", stop);
  ctx.onLeave(() => { running = false; cleanup(); });
  if (typeof setGuard === "function") setGuard(() => running);

  const start = () => countdownThen(ctx.root, t("move.ready"), () => {
    keepAwake(true);
    running = true;
    end = Date.now() + total * 1000;
    showAsk();
    ctx.root.replaceChildren(stage);
    document.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVis);
    tick();
    timer = setInterval(tick, 200);
  }, ctx.onLeave);
  readyScreen(ctx, t("g.move.intro", { n: minutes }), () => {
    if (o.intro) moveExplain(ctx, mode, notes, start);
    else { notes.forEach(n => toast(n, 4000)); start(); }
  });
}
