/* MatheSnack – Kopfrechen-Runde am Beamer (neu in 1.2)
   Die Lehrkraft zeigt Aufgaben nacheinander am Beamer, alle rechnen auf einem
   Zettel mit (Vorlage: „Zettelvorlagen“ → Antwortzettel). Danach Auflösung –
   einzeln mit Bewegung („richtig → aufstehen“) oder alle auf einmal.
   Keine Schülergeräte nötig. Wird vor games.js geladen. */
"use strict";

/* Aufgaben der Runde: ohne reine Auswahlfragen, ohne Graphen (man soll sie
   auf dem Zettel beantworten können) */
function rundeItems(cfg) { return makeItems(cfg.t, makeRng(cfg.seed), gameSetting(cfg), {}); }

/* Bewegung bei der Auflösung – auf diesem Gerät gemerkt (nicht im Code):
   "stand" richtig → kurz aufstehen · "thumb" leise Variante: Daumen hoch/runter */
function rundeMotion() { const v = store.get("runde.motion", "stand"); return v === "thumb" ? "thumb" : "stand"; }
function rundeMotionPicker(onChange) {
  const box = h("div", { class: "setrow col runde-motion" }, h("span", null, t("runde.motion")));
  const paint = () => box.replaceChildren(h("span", null, t("runde.motion")),
    segmented(t("runde.motion"), [["stand", "🧍 " + t("runde.motion.stand")], ["thumb", "👍 " + t("runde.motion.thumb")]], rundeMotion(), v => {
      store.set("runde.motion", v); paint(); if (onChange) onChange(v);
    }));
  paint();
  return box;
}

function playRunde(ctx) {
  const items = rundeItems(ctx.cfg);
  const n = items.length;
  const secs = gameSetting(ctx.cfg, "b");
  /* phase: ready → task → choose → solve | all → done */
  let phase = "ready", i = 0, timer = null, phaseEnd = 0, paused = 0;
  const leave = [];
  ctx.onLeave(() => { stopTimer(); leave.forEach(f => f()); });
  if (typeof setGuard === "function") setGuard(() => phase !== "ready" && phase !== "done");

  function stopTimer() { clearInterval(timer); timer = null; }
  function onKeys(fn) {
    const k = e => {
      if (e.altKey || e.ctrlKey || e.metaKey || !$("#dlg").hidden) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      fn(e);
    };
    document.addEventListener("keydown", k);
    leave.push(() => document.removeEventListener("keydown", k));
    return () => document.removeEventListener("keydown", k);
  }
  let unKeys = null;
  const setKeys = fn => { if (unKeys) unKeys(); unKeys = fn ? onKeys(fn) : null; };

  /* ---------- Aufgaben zeigen ---------- */
  const nrEl = pill(""), timeEl = pill("");
  const bar = h("div", { class: "timebar" }, h("div"));
  const qEl = h("div", { class: "runde-q" });
  const prevBtn = h("button", { class: "btn", type: "button" }, t("back"));
  const pauseBtn = h("button", { class: "btn", type: "button" }, t("pause"));
  const nextBtn = h("button", { class: "btn primary xl", type: "button" });
  const taskStage = h("div", { class: "game leader-wide runde-stage" },
    hud(nrEl, secs ? timeEl : null), secs ? bar : null, qEl,
    h("div", { class: "row center" }, prevBtn, secs ? pauseBtn : null, nextBtn),
    h("p", { class: "muted center small" }, t("runde.keys")));

  function showTask() {
    phase = "task";
    const it = items[i];
    nrEl.textContent = t("runde.nr", { n: i + 1, m: n });
    qEl.replaceChildren(h("span", { class: "runde-badge", "aria-hidden": "true" }, String(i + 1)), h("span", { class: "runde-text" }, it.q, it.expr ? h("span", { class: "eq-tail" }, " = ?") : null));
    prevBtn.disabled = i === 0;
    nextBtn.textContent = i + 1 < n ? t("runde.next") : t("runde.toSolve");
    if (secs) { phaseEnd = Date.now() + secs * 1000; paused = 0; pauseBtn.textContent = t("pause"); taskStage.classList.remove("paused"); tick(); }
  }
  function tick() {
    if (phase !== "task" || paused) return;
    const left = (phaseEnd - Date.now()) / 1000;
    timeEl.textContent = "⏱ " + fmtTime(left);
    bar.firstChild.style.width = Math.max(0, left / secs * 100) + "%";
    bar.classList.toggle("late", left < 4);
    if (left <= 0) { sfx("tick"); next(); }
  }
  function next() { if (i + 1 < n) { i++; showTask(); } else chooseSolve(); }
  function prev() { if (i > 0) { i--; showTask(); } }
  function setPaused(on) {
    if (!secs || phase !== "task" || !!paused === on) return;
    if (on) paused = Date.now();
    else { phaseEnd += Date.now() - paused; paused = 0; }
    pauseBtn.textContent = on ? t("resume") : t("pause");
    taskStage.classList.toggle("paused", on);
  }
  prevBtn.addEventListener("click", prev);
  nextBtn.addEventListener("click", next);
  pauseBtn.addEventListener("click", () => setPaused(!paused));
  /* App im Hintergrund oder Tablet gesperrt: Zeit anhalten */
  const onVis = () => { if (document.visibilityState === "hidden") setPaused(true); };
  document.addEventListener("visibilitychange", onVis);
  leave.push(() => document.removeEventListener("visibilitychange", onVis));

  function startTasks() {
    countdownThen(ctx.root, t("runde.ready"), () => {
      keepAwake(true);
      leave.push(() => keepAwake(false));
      resumeTasks(0);
    }, ctx.onLeave);
  }
  /* Aufgaben (wieder) zeigen – auch „Zurück zu den Aufgaben“ aus der Auflösung */
  function resumeTasks(at) {
    i = at;
    ctx.root.replaceChildren(taskStage);
    showTask();
    if (secs && !timer) timer = setInterval(tick, 200);
    setKeys(e => {
      if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); next(); }
      else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); prev(); }
      else if (e.key === " " || e.key === "p" || e.key === "P") {
        /* Leertaste heißt hier immer Pause – auch wenn nach einem Mausklick noch
           „Weiter“ den Fokus hat (sonst würde der Knopf ausgelöst) */
        e.preventDefault();
        if (e.target instanceof HTMLButtonElement) e.target.blur();
        setPaused(!paused);
      }
    });
  }

  /* ---------- Auflösung ---------- */
  function chooseSolve() {
    phase = "choose";
    stopTimer(); setKeys(null);
    sfx("gong");
    const how = h("p", { class: "muted intro" });
    const moveBtn = h("button", { class: "btn primary xl", type: "button", onclick: () => solveOne(0) });
    const paintHow = () => {
      const quiet = rundeMotion() === "thumb";
      how.textContent = quiet ? t("runde.solveHow.thumb") : t("runde.solveHow");
      moveBtn.textContent = (quiet ? "👍 " : "🧍 ") + t("runde.solveMove");
    };
    paintHow();
    ctx.root.replaceChildren(h("div", { class: "center-stage runde-choose" },
      h("div", { class: "big-icon", "aria-hidden": "true" }, "✏️"),
      h("h2", null, t("runde.penDown")),
      how,
      h("div", { class: "card runde-motion-card" }, rundeMotionPicker(paintHow)),
      h("div", { class: "row center" },
        moveBtn,
        h("button", { class: "btn xl", type: "button", onclick: solveAll }, "📋 " + t("runde.solveAll"))),
      h("button", { class: "btn ghost", type: "button", onclick: () => resumeTasks(n - 1) }, t("runde.backToTasks"))));
  }
  function moveRule() {
    if (rundeMotion() === "thumb") {
      return h("div", { class: "move-rules" },
        h("div", { class: "rule-chip yes" }, h("span", { class: "rule-emoji", "aria-hidden": "true" }, "👍"), h("div", null, h("strong", null, t("runde.right")), h("small", null, t("runde.rightDo.thumb")))),
        h("div", { class: "rule-chip no" }, h("span", { class: "rule-emoji", "aria-hidden": "true" }, "👎"), h("div", null, h("strong", null, t("runde.wrong")), h("small", null, t("runde.wrongDo.thumb")))));
    }
    return h("div", { class: "move-rules" },
      h("div", { class: "rule-chip yes" }, figure("tfTrue", { still: 44 }), h("div", null, h("strong", null, t("runde.right")), h("small", null, t("runde.rightDo")))),
      h("div", { class: "rule-chip no" }, figure("tfTrue", { still: 12 }), h("div", null, h("strong", null, t("runde.wrong")), h("small", null, t("runde.wrongDo")))));
  }
  function solveOne(j) {
    phase = "solve";
    const it = items[j];
    const showBtn = h("button", { class: "btn primary xl", type: "button" }, t("runde.reveal"));
    const ans = h("span", { class: "runde-a", hidden: true }, it.a);
    const nextBtn2 = h("button", { class: "btn primary xl", type: "button", hidden: true }, j + 1 < n ? t("runde.nextSolution") : t("runde.finish"));
    const back2 = h("button", { class: "btn", type: "button", disabled: j === 0 }, t("back"));
    const reveal = () => { if (!ans.hidden) return; ans.hidden = false; showBtn.hidden = true; nextBtn2.hidden = false; sfx("tick"); nextBtn2.focus({ preventScroll: true }); };
    const go2 = () => { if (ans.hidden) { reveal(); return; } if (j + 1 < n) solveOne(j + 1); else done(); };
    showBtn.addEventListener("click", reveal);
    nextBtn2.addEventListener("click", go2);
    back2.addEventListener("click", () => { if (j > 0) solveOne(j - 1); });
    setKeys(e => {
      if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && !(e.target instanceof HTMLButtonElement))) { e.preventDefault(); go2(); }
      else if ((e.key === "ArrowLeft" || e.key === "PageUp") && j > 0) { e.preventDefault(); solveOne(j - 1); }
    });
    ctx.root.replaceChildren(h("div", { class: "game leader-wide runde-stage" },
      hud(pill(t("runde.solution", { n: j + 1, m: n }))),
      moveRule(),
      h("div", { class: "runde-q" }, h("span", { class: "runde-badge", "aria-hidden": "true" }, String(j + 1)),
        h("span", { class: "runde-text" }, it.q, h("span", { class: "eq-tail" }, it.expr ? " = " : " → "), ans)),
      h("div", { class: "row center" }, back2, showBtn, nextBtn2)));
  }
  function solveAll() {
    phase = "all";
    setKeys(e => { if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); done(); } });
    ctx.root.replaceChildren(h("div", { class: "game leader-wide" },
      h("h2", { class: "center" }, t("runde.allTitle")),
      h("ol", { class: "runde-list" }, items.map(it => h("li", null, statementText(it, it.a)))),
      h("p", { class: "muted center" }, t("runde.countHint", { n })),
      h("div", { class: "row center" }, h("button", { class: "btn primary xl", type: "button", onclick: done }, t("runde.finish")))));
  }
  function done() {
    phase = "done";
    setKeys(null);
    keepAwake(false);
    sfx("gong");
    ctx.finish({ big: "🎉", unit: t("runde.done"), lines: [rundeMotion() === "thumb" ? t("runde.done.text.thumb", { n }) : t("runde.done.text", { n })] });
  }

  /* ---------- Start ---------- */
  if (!n) { ctx.root.replaceChildren(h("div", { class: "center-stage" }, h("p", null, t("bingo.tooFew")))); return; }
  readyScreen(ctx, t("g.runde.intro", { n }), startTasks,
    h("div", { class: "row center" },
      h("button", { class: "btn ghost", type: "button", onclick: () => shareTemplate(n > 10 ? "answers20" : "answers10") }, "🖨️ " + t("tpl.answers", { n: n > 10 ? 20 : 10 }))));
}
