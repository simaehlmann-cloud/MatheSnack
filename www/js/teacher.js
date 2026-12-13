/* MatheSnack – Lehrkraft: Spiel einstellen, QR-Code präsentieren,
   Spielleitung am Beamer, Stationskarten drucken */
"use strict";

/* Schritt 1: Spiel wählen. mode "teach" (für die Klasse) oder "self" (selbst üben).
   Für die Klasse in zwei Gruppen – so, wie die Stunde läuft:
   📱 per QR-Code: jedes Kind spielt in der kostenlosen App
   📽️ am Beamer: alle machen mit Zettel und Bewegung mit, ohne Schülergeräte */
const TEACH_GROUPS = [
  { key: "qr", title: () => t("choose.qr.title"), sub: () => t("choose.qr.sub"), games: [["sprint"], ["fehler"], ["memory"], ["domino"], ["zuordnen"], ["bingo"], ["schiffe", { b: 2 }], ["rallye"]] },
  { key: "beamer", title: () => t("choose.beamer.title"), sub: () => t("choose.beamer.sub"), games: [["runde"], ["bingo", { paper: true }], ["move"], ["schiffe", { b: 0 }]] }
];
function gameTile(gi, mode, preset) {
  const g = GAMES[gi];
  const locked = mode === "teach" && !g.free && !isPro();
  const name = preset && preset.paper ? t("choose.bingoPaper") : preset && preset.b === 0 && g.key === "schiffe" ? t("choose.shipsBeamer") : g.name;
  const desc = preset && preset.paper ? t("choose.bingoPaper.desc") : preset && preset.b === 0 && g.key === "schiffe" ? t("choose.shipsBeamer.desc") : g.desc;
  return h("button", { class: "gametile c-" + g.color, type: "button", "data-game": g.key, onclick: () => screenConfig(gi, mode, preset) },
    h("span", { class: "gicon", "aria-hidden": "true" }, g.icon),
    h("span", { class: "gtext" },
      h("strong", null, name),
      h("span", null, desc),
      g.free && mode === "teach" ? h("span", { class: "badge free" }, t("badge.free")) : null,
      locked ? h("span", { class: "badge" }, trialsLeft(g.key) ? t("badge.trials", { n: trialsLeft(g.key) }) : t("badge.pro")) : null));
}
function screenChooseGame(mode) {
  go(root => {
    if (mode !== "teach") {
      const list = GAMES.map((g, i) => ({ g, i })).filter(({ g }) => !g.noSelf);
      root.append(h("p", { class: "lead" }, t("choose.self")),
        h("div", { class: "gamegrid" }, list.map(({ i }) => gameTile(i, mode))));
      return;
    }
    const idx = key => GAMES.findIndex(g => g.key === key);
    root.append(
      h("p", { class: "lead" }, t("choose.teach")),
      !isPro() ? h("button", { class: "pro-banner", type: "button", onclick: () => screenPaywall() },
        h("span", { "aria-hidden": "true" }, "🎓 "), t("choose.banner")) : null,
      TEACH_GROUPS.map(gr => h("section", { class: "choose-group g-" + gr.key },
        h("h2", { class: "group-title" }, gr.title()),
        h("p", { class: "muted group-sub" }, gr.sub()),
        h("div", { class: "gamegrid" },
          gr.games.map(([key, preset]) => gameTile(idx(key), mode, preset)),
          gr.key === "beamer" ? h("button", { class: "gametile c-amber tpl-tile", type: "button", onclick: screenTemplates },
            h("span", { class: "gicon", "aria-hidden": "true" }, "🖨️"),
            h("span", { class: "gtext" }, h("strong", null, t("tpl.title")), h("span", null, t("tpl.tile.desc")), h("span", { class: "badge free" }, t("badge.free")))) : null))));
  }, { title: mode === "teach" ? t("home.teach") : t("home.self") });
}

/* Schritt 2: Thema und Einstellungen */
function screenConfig(gi, mode, preset) {
  const g = GAMES[gi];
  const paper = !!(preset && preset.paper);
  const last = store.get("last." + g.key, {});
  const cfg = {
    g: gi,
    t: TOPICS[last.t] ? last.t : 0,
    a: last.a != null && last.a < g.a.values.length ? last.a : g.a.def,
    b: g.b && last.b != null && last.b < g.b.values.length ? last.b : (g.b ? g.b.def : 0),
    seed: newSeed()
  };
  /* Beim Selbst-Üben gibt es Schiffe versenken nur allein oder zu zweit */
  if (mode === "self" && g.key === "schiffe" && cfg.b === 0) cfg.b = 1;
  /* Kachel „Schiffe: Klasse gegen Lehrkraft“ bzw. „… per QR-Code“ */
  if (mode === "teach" && preset && preset.b != null && g.b && preset.b < g.b.values.length) cfg.b = preset.b;
  go(root => {
    const fields = [];
    if (!g.noTopic) {
      const sel = h("select", { id: "fTopic", class: "select" },
        h("optgroup", { label: t("cfg.generators") },
          TOPICS.map((tp, i) => tp.bank ? null : h("option", { value: i, selected: i === cfg.t }, `${tp.name} · ${tp.grade}${tp.graph && g.graph ? " · " + t("cfg.withGraphs") : ""}`))),
        h("optgroup", { label: t("cfg.prepared") },
          TOPICS.map((tp, i) => tp.bank ? h("option", { value: i, selected: i === cfg.t }, tp.name) : null)));
      sel.addEventListener("change", () => { cfg.t = Number(sel.value); });
      fields.push(h("label", { class: "field" }, h("span", null, t("cfg.topic")), sel));
    }
    const mkSel = (which, spec, allowed) => {
      const sel = h("select", { class: "select", id: "fSet" + which.toUpperCase() }, spec.values.map((v, i) =>
        allowed && !allowed(i) ? null : h("option", { value: i, selected: i === cfg[which] }, spec.fmt(v))));
      sel.addEventListener("change", () => { cfg[which] = Number(sel.value); updateButtons(); });
      fields.push(h("label", { class: "field" }, h("span", null, spec.label), sel));
    };
    mkSel("a", g.a);
    if (g.b) mkSel("b", g.b, mode === "self" && g.key === "schiffe" ? i => i !== 0 : null);

    const actions = h("div", { class: "actions" });
    const remember = () => store.set("last." + g.key, { t: cfg.t, a: cfg.a, b: cfg.b });
    function updateButtons() {
      actions.replaceChildren();
      if (mode === "self") {
        actions.append(h("button", { class: "btn primary xl", type: "button", onclick: () => { remember(); playGame({ ...cfg, seed: newSeed() }); } }, t("cfg.play")));
        return;
      }
      const leaderOnly = g.beamerOnly || (g.key === "schiffe" && cfg.b === 0);
      const locked = !g.free && !isPro();
      const lock = locked ? " 🔒" : "";
      if (paper) {
        actions.append(h("button", { class: "btn primary xl", type: "button", onclick: () => { remember(); requirePro(gi, () => screenBingoPaper({ ...cfg, b: 0, seed: newSeed() })); } }, "🖨️ " + t("cfg.bingoPaper") + lock));
      } else if (leaderOnly) {
        actions.append(h("button", { class: "btn primary xl", type: "button", onclick: () => { remember(); requirePro(gi, () => playGame({ ...cfg, seed: newSeed() }, { beamer: true })); } }, t("cfg.beamer") + lock));
      } else if (g.key === "rallye") {
        actions.append(h("button", { class: "btn primary xl", type: "button", onclick: () => { remember(); requirePro(gi, () => screenStations({ ...cfg, b: 0, seed: newSeed() })); } }, t("cfg.stations") + lock));
      } else {
        actions.append(h("button", { class: "btn primary xl", type: "button", onclick: () => { remember(); requirePro(gi, () => screenPresent({ ...cfg, seed: newSeed() })); } }, t("cfg.present") + lock));
      }
      if (!leaderOnly && !paper) actions.append(h("button", { class: "btn", type: "button", onclick: () => { remember(); playGame({ ...cfg, b: g.key === "rallye" ? 1 : cfg.b }); } }, t("cfg.try")));
      if (paper) {
        const lastPaper = store.get("bingo.paperLast", null);
        const lastCfg = lastPaper && decodeCode(lastPaper.code);
        if (lastCfg) actions.append(h("button", { class: "btn", type: "button", onclick: () => screenBingoPaper(lastCfg) }, t("cfg.bingoPaperLast", { d: lastPaper.date || "" })));
      }
      if (locked) actions.append(h("p", { class: "muted small center wide-line" }, trialsLeft(g.key) ? t("cfg.trialsLeft", { n: trialsLeft(g.key), m: TRIALS }) : t("cfg.noTrials")));
    }
    updateButtons();
    root.append(h("div", { class: "cfg-head c-" + g.color },
      h("span", { class: "gicon", "aria-hidden": "true" }, g.icon),
      h("div", null, h("h2", null, g.name), h("p", null, g.desc))),
      h("div", { class: "card form" }, fields),
      g.key === "move" && mode === "teach" ? moveConfigExtras(() => screenConfig(gi, mode)) : null,
      mode === "teach" ? h("p", { class: "hint" }, "💡 " + (paper ? t("tip.bingoPaper") : t("tip." + g.key))) : null,
      mode === "teach" && g.key === "runde" ? h("div", { class: "card form" }, rundeMotionPicker(),
        h("div", { class: "row" }, tplButton("answers10"), tplButton("answers20"))) : null,
      actions);
  }, { title: g.name });
}

/* QR-Code für die Klasse – groß, mit Code zum Abtippen */
function screenPresent(cfg) {
  go(root => {
    const g = GAMES[cfg.g];
    const url = shareUrl(cfg);
    const code = encodeCode(cfg);
    const cv = qrCanvas(url, 900);
    const info = h("div", { class: "present-info" },
      h("div", { class: "present-game" }, h("span", { "aria-hidden": "true" }, g.icon + " "), g.name),
      g.noTopic ? null : h("div", { class: "present-topic" }, TOPICS[cfg.t].name),
      h("div", { class: "present-set" }, [g.a.fmt(gameSetting(cfg)), g.b && g.key !== "rallye" ? g.b.fmt(gameSetting(cfg, "b")) : null].filter(Boolean).join(" · ")),
      h("ol", { class: "present-steps" },
        h("li", null, t("present.step1")),
        h("li", null, t("present.step2")),
        h("li", null, t("present.step3"))),
      h("div", { class: "present-code", "aria-label": t("a11y.code") }, codeGroups(code)));
    const btns = h("div", { class: "row present-btns" });
    if (g.key === "bingo") btns.append(h("button", { class: "btn primary", type: "button", onclick: () => screenLeader(cfg) }, "🎯 " + t("present.leader")));
    const sol = solutionLines(cfg);
    const solBox = h("div", { class: "card present-sol", hidden: true });
    const solBtn = sol ? h("button", { class: "btn", type: "button" }, "📋 " + t("present.sol.show")) : null;
    if (sol) {
      solBox.append(h("h3", null, t("present.sol.title")), sol);
      solBtn.addEventListener("click", () => {
        solBox.hidden = !solBox.hidden;
        solBtn.textContent = "📋 " + (solBox.hidden ? t("present.sol.show") : t("present.sol.hide"));
        if (!solBox.hidden) solBox.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    btns.append(
      solBtn,
      h("button", { class: "btn", type: "button", onclick: () => screenPresent({ ...cfg, seed: newSeed() }) }, t("present.newTasks")),
      h("button", { class: "btn", type: "button", onclick: () => playGame(cfg) }, t("cfg.try")),
      h("button", { class: "btn ghost", type: "button", onclick: () => copyText(url, t("present.copied")) }, t("present.copy")));
    info.append(classTimer(onLeave));
    root.append(h("div", { class: "present" }, h("div", { class: "present-qr" }, cv), info), btns, solBox);
    keepAwake(true); onLeave(() => keepAwake(false));
  }, { title: t("present.title"), wide: true });
}

/* Zeit für die Klasse: kleine Stoppuhr neben dem QR-Code, Gong am Ende */
function classTimer(onLeave) {
  let end = 0, timer = null;
  const show = h("span", { class: "ctimer-time", "aria-live": "off" });
  const stopBtn = h("button", { class: "btn small ghost", type: "button", hidden: true }, "✕");
  const presets = [2, 3, 5].map(m => h("button", { class: "btn small", type: "button", onclick: () => start(m) }, t("present.timer.min", { n: m })));
  const box = h("div", { class: "ctimer" }, h("span", { class: "ctimer-label" }, "⏱ " + t("present.timer")), presets, show, stopBtn);
  function paint() {
    const left = (end - Date.now()) / 1000;
    show.textContent = fmtTime(left);
    box.classList.toggle("late", left < 15);
    if (left <= 0) { stop(); sfx("gong"); vibrate(200); show.hidden = false; show.textContent = t("present.timer.over"); box.classList.add("over"); }
  }
  function start(m) {
    clearInterval(timer);
    end = Date.now() + m * 60000;
    box.classList.add("running"); box.classList.remove("over");
    presets.forEach(b => { b.hidden = true; });
    show.hidden = false; stopBtn.hidden = false;
    paint();
    timer = setInterval(paint, 250);
  }
  function stop() {
    clearInterval(timer); timer = null;
    box.classList.remove("running", "late");
    presets.forEach(b => { b.hidden = false; });
    stopBtn.hidden = true;
  }
  stopBtn.addEventListener("click", () => { stop(); show.hidden = true; box.classList.remove("over"); });
  stopBtn.setAttribute("aria-label", t("present.timer.stop"));
  show.hidden = true;
  onLeave(() => clearInterval(timer));
  return box;
}

/* Aufgaben und Lösungen für die Besprechung – alle Geräte haben dieselben
   Aufgaben (Samen im Code). null, wenn es für das Spiel nichts zu zeigen gibt. */
function solutionLines(cfg) {
  const g = GAMES[cfg.g];
  const line = (it, a) => it.fn ? t("stations.graph", { a: a || it.a }) : statementText(it, a || it.a);
  if (g.key === "fehler") {
    return h("div", { class: "sol-rounds" }, fehlerRounds(cfg).map((round, ri) => h("div", null,
      h("strong", null, t("roundOf", { n: ri + 1, m: gameSetting(cfg) })),
      h("ul", { class: "sol-list" }, round.map(c => h("li", { class: c.isWrong ? "sol-wrong" : "" },
        c.isWrong ? "✗ " + line(c.it, c.shown) + " – " + t("fehler.correct", { a: c.it.a }) : "✓ " + line(c.it)))))));
  }
  if (g.key === "sprint") {
    const items = makeItems(cfg.t, makeRng(cfg.seed), 80, { graph: true, mc: true });
    const order = makeRng(cfg.seed ^ 0x5151).shuffle(items).slice(0, 20);
    return h("div", null, h("p", { class: "muted small" }, t("present.sol.sprint")), h("ol", { class: "sol-list cols" }, order.map(it => h("li", null, line(it)))));
  }
  if (["memory", "domino", "zuordnen"].includes(g.key)) {
    const n = g.key === "zuordnen" ? 4 * gameSetting(cfg) : gameSetting(cfg);
    const items = makeItems(cfg.t, makeRng(cfg.seed), n, { graph: true });
    return h("ol", { class: "sol-list cols" }, items.map(it => h("li", null, line(it))));
  }
  return null;
}

/* Spielleitung am Beamer (Bingo) */
function screenLeader(cfg) {
  go(root => bingoLeader(root, cfg, onLeave), { title: t("bingo.lead.title"), wide: true });
}

/* Stationen-Rallye: Karten ansehen und drucken */
function screenStations(cfg) {
  const st = rallyeSetup(cfg);
  go(root => {
    const cards = [];
    for (let k = 1; k <= st.n; k++) {
      const c = { ...cfg, b: k };
      cards.push(h("div", { class: "scard" },
        h("div", { class: "scard-head" }, h("span", { class: "scard-nr" }, t("rallye.station", { n: k })), h("span", null, "MatheSnack · " + t("g.rallye"))),
        qrCanvas(shareUrl(c), 520),
        h("div", { class: "scard-topic" }, TOPICS[cfg.t].name),
        h("div", { class: "scard-code" }, t("stations.code", { c: codeGroups(encodeCode(c)) }))));
    }
    const solution = h("div", { class: "card solution" },
      h("h3", null, t("stations.forTeacher")),
      h("p", null, t("stations.word") + " ", h("strong", { class: "word" }, st.word)),
      h("ol", null, st.stations.map((s2, k) => h("li", null, (s2.it.fn ? t("stations.graph", { a: s2.it.a }) : statementText(s2.it, s2.it.a)) + "  " + t("stations.letter", { l: st.word[k] })))));
    const printBtn = h("button", { class: "btn primary", type: "button", onclick: () => {
      printBtn.disabled = true;
      setTimeout(() => {
        try { shareFile(stationsPdf(cfg, st), t("stations.fileName") + ".pdf", "application/pdf"); }
        catch (e) { toast(t("stations.shareFailed")); }
        printBtn.disabled = false;
      }, 30);
    } }, "📄 " + t("stations.pdf"));
    root.append(
      h("p", { class: "lead" }, t("stations.lead", { n: st.n })),
      h("div", { class: "row" }, printBtn,
        h("button", { class: "btn", type: "button", onclick: () => screenStations({ ...cfg, seed: newSeed() }) }, t("present.newTasks")),
        h("button", { class: "btn ghost", type: "button", onclick: () => playGame({ ...cfg, b: 1 }) }, t("stations.try"))),
      h("p", { class: "muted small" }, t("stations.printHint")),
      solution, h("div", { class: "scards" }, cards));
  }, { title: t("g.rallye"), wide: true });
}
/* ---------- Zettelvorlagen ---------- */
function tplButton(kind) {
  const label = { answers10: t("tpl.answers", { n: 10 }), answers20: t("tpl.answers", { n: 20 }), bingo3: t("tpl.bingoBlank", { s: "3 × 3" }), bingo4: t("tpl.bingoBlank", { s: "4 × 4" }) }[kind];
  const b = h("button", { class: "btn", type: "button", "data-tpl": kind }, "🖨️ " + label);
  b.addEventListener("click", () => shareTemplate(kind, b));
  return b;
}
function screenTemplates() {
  go(root => {
    root.append(
      h("p", { class: "lead" }, t("tpl.lead")),
      h("section", { class: "card tpl-card" },
        h("h3", null, "📝 " + t("g.runde")),
        h("p", { class: "muted small" }, t("tpl.answers.hint")),
        h("div", { class: "row" }, tplButton("answers10"), tplButton("answers20"))),
      h("section", { class: "card tpl-card" },
        h("h3", null, "🎯 " + t("tpl.bingo.head")),
        h("p", { class: "muted small" }, t("tpl.bingo.hint")),
        h("div", { class: "row" }, tplButton("bingo3"), tplButton("bingo4"))),
      h("p", { class: "hint" }, "💡 " + t("tpl.tip")));
  }, { title: t("tpl.title") });
}

/* ---------- Bingo mit Papierkarten ----------
   Jede gedruckte Karte ist anders und trägt Nummer und Spielcode. Mit dem
   Code lässt sich die Spielleitung auch Tage später wieder öffnen. */
function screenBingoPaper(cfg) {
  go(root => {
    const code = codeGroups(encodeCode({ ...cfg, b: 0 }));
    const { size } = bingoPaperCards(cfg);
    const countSel = h("select", { class: "select", id: "fCards" }, [10, 20, 25, 30, 35, 40, 60].map(v => h("option", { value: v, selected: v === store.get("bingo.paperCount", 30) }, t("tpl.cards", { n: v }))));
    countSel.addEventListener("change", () => store.set("bingo.paperCount", Number(countSel.value)));
    const printBtn = h("button", { class: "btn primary", type: "button", id: "btnBingoCards" }, "📄 " + t("bingoPaper.print"));
    printBtn.addEventListener("click", () => {
      printBtn.disabled = true;
      setTimeout(() => {
        try {
          const d = new Date();
          store.set("bingo.paperLast", { code: encodeCode({ ...cfg, b: 0 }), date: d.toLocaleDateString(LANG === "en" ? "en-GB" : "de-DE") });
          sharePdf(bingoCardsPages(cfg, Number(countSel.value)), t("bingoPaper.file"));
        } catch (e) { toast(t("stations.shareFailed")); }
        printBtn.disabled = false;
      }, 30);
    });
    const codeIn = h("input", { class: "codeinput small", id: "paperCode", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", maxlength: 60, placeholder: "XXXXX-XXXXX-XXXXX", "aria-label": t("a11y.code") });
    const openOther = () => {
      const c = decodeCode(codeIn.value);
      if (!c || GAMES[c.g].key !== "bingo") { toast(t("bingoPaper.badCode")); return; }
      screenBingoPaper(c);
    };
    codeIn.addEventListener("keydown", e => { if (e.key === "Enter") openOther(); });
    root.append(
      h("div", { class: "cfg-head c-green" }, h("span", { class: "gicon", "aria-hidden": "true" }, "🎯"),
        h("div", null, h("h2", null, t("choose.bingoPaper")), h("p", null, TOPICS[cfg.t].name + " · " + size + " × " + size))),
      h("ol", { class: "steps" },
        h("li", null, t("bingoPaper.step1")),
        h("li", null, t("bingoPaper.step2")),
        h("li", null, t("bingoPaper.step3"))),
      h("div", { class: "card form" },
        h("label", { class: "field" }, h("span", null, t("bingoPaper.count")), countSel),
        h("div", { class: "row" }, printBtn,
          h("button", { class: "btn primary", type: "button", id: "btnPaperLeader", onclick: () => screenLeader(cfg) }, "🎯 " + t("present.leader")),
          h("button", { class: "btn ghost", type: "button", onclick: () => screenBingoPaper({ ...cfg, seed: newSeed() }) }, t("bingoPaper.newCards"))),
        h("p", { class: "muted small" }, t("bingoPaper.code", { c: code }))),
      h("p", { class: "notice warn small" }, "⚠️ " + t("bingoPaper.noCopy")),
      h("div", { class: "card form" },
        h("h3", { class: "card-title" }, t("bingoPaper.otherTitle")),
        h("p", { class: "muted small" }, t("bingoPaper.otherHint")),
        codeIn,
        h("div", { class: "row" }, h("button", { class: "btn", type: "button", onclick: openOther }, t("bingoPaper.open")))),
      h("p", { class: "muted small" }, t("bingoPaper.blank") + " "), tplButton(size === 4 ? "bingo4" : "bingo3"));
  }, { title: t("choose.bingoPaper") });
}

async function copyText(text, okMsg) {
  try { await navigator.clipboard.writeText(text); toast(okMsg); }
  catch (e) {
    const ta = h("textarea", { style: { position: "fixed", opacity: "0" } }, text);
    document.body.append(ta); ta.select();
    try { document.execCommand("copy"); toast(okMsg); } catch (e2) { toast(t("copyFailed")); }
    ta.remove();
  }
}
