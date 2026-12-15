/* NEON SNAKE — standalone browser controller. No network or dependencies. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const game = new SnakeEngine();
  const canvas = $("game-canvas");
  const ctx = canvas.getContext("2d");
  const storageKey = "neon-snake-best-v1";
  let best = 0, savedBest = true, sound = false, audio = null, timer = null, logicalSize = 576;
  let sessionRecord = false;
  try {
    const stored = Number(localStorage.getItem(storageKey));
    if (Number.isSafeInteger(stored) && stored >= 0) best = stored;
  } catch (_) { savedBest = false; }
  const format = value => String(value).padStart(3, "0");
  function announce(message) { $("announcer").textContent = message; }
  function updateBest() {
    if (game.score <= best) return;
    best = game.score;
    sessionRecord = true;
    try { localStorage.setItem(storageKey, String(best)); } catch (_) { savedBest = false; }
  }
  function tone(kind) {
    if (!sound) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      audio = audio || new AudioContext();
      if (audio.state === "suspended") audio.resume().catch(() => {});
      const oscillator = audio.createOscillator(), gain = audio.createGain();
      const now = audio.currentTime, end = kind === "over" ? .3 : .12;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(kind === "eat" ? 580 : kind === "over" ? 180 : 360, now);
      oscillator.frequency.exponentialRampToValueAtTime(kind === "over" ? 65 : 900, now + end);
      gain.gain.setValueAtTime(.055, now);
      gain.gain.exponentialRampToValueAtTime(.001, now + end);
      oscillator.connect(gain); gain.connect(audio.destination);
      oscillator.start(now); oscillator.stop(now + end);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    } catch (_) { /* Audio is optional; the game remains playable. */ }
  }
  function roundRect(x, y, width, height, radius, fill) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r); ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }
  function draw() {
    const size = logicalSize, cell = size / game.size;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "#0b141a"; ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "#1c2d343d"; ctx.lineWidth = .65;
    ctx.beginPath();
    for (let i = 1; i < game.size; i++) { const v = i * cell; ctx.moveTo(v, 0); ctx.lineTo(v, size); ctx.moveTo(0, v); ctx.lineTo(size, v); }
    ctx.stroke();
    ctx.fillStyle = "#33504c5e";
    for (let y = 2; y < game.size; y += 4) for (let x = 2; x < game.size; x += 4) { ctx.beginPath(); ctx.arc(x * cell, y * cell, .8, 0, Math.PI * 2); ctx.fill(); }
    if (game.food) {
      const x = (game.food.x + .5) * cell, y = (game.food.y + .5) * cell;
      ctx.shadowColor = "#ff826f"; ctx.shadowBlur = cell * .8;
      ctx.fillStyle = "#ff826f"; ctx.beginPath(); ctx.arc(x, y, cell * .3, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.strokeStyle = "#ff826f40"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x, y, cell * .46, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#ffd5c7"; ctx.beginPath(); ctx.arc(x - cell * .08, y - cell * .1, cell * .07, 0, Math.PI * 2); ctx.fill();
    }
    game.snake.slice().reverse().forEach((p, reverseIndex) => {
      const index = game.snake.length - 1 - reverseIndex;
      const light = index === 0 ? 78 : 60 - Math.min(index * .7, 18);
      ctx.shadowColor = "#a2f3ba"; ctx.shadowBlur = index === 0 ? cell * .6 : 0;
      roundRect(p.x * cell + cell * .065, p.y * cell + cell * .065, cell * .87, cell * .87, cell * .2, `hsl(140, ${index === 0 ? 76 : 45}%, ${light}%)`);
    });
    ctx.shadowBlur = 0;
    const head = game.snake[0], cx = (head.x + .5) * cell, cy = (head.y + .5) * cell;
    const vectors = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, [dx, dy] = vectors[game.direction];
    ctx.fillStyle = "#173c2a";
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + dx * cell * .2 + dy * side * cell * .2, cy + dy * cell * .2 + dx * side * cell * .2, cell * .065, 0, Math.PI * 2); ctx.fill(); }
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    logicalSize = Math.max(1, rect.width);
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(logicalSize * ratio); canvas.height = Math.round(logicalSize * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); draw();
  }
  function renderUI() {
    const state = game.state, running = state === "running", paused = state === "paused", ended = state === "over" || state === "won";
    $("score").textContent = format(game.score); $("best-score").textContent = format(best);
    $("new-best").hidden = !sessionRecord;
    $("level-label").textContent = `LEVEL ${String(game.level).padStart(2, "0")}`;
    $("pace-value").textContent = `${(160 / game.interval).toFixed(1)}×`;
    Array.from($("pace-bars").children).forEach((bar, i) => bar.classList.toggle("active", i < Math.min(game.level, 8)));
    $("game-status").textContent = running ? "遊戲進行中" : paused ? "已暫停" : state === "won" ? "挑戰成功" : ended ? "遊戲結束" : "準備就緒";
    $("status-dot").className = `status-dot${paused ? " paused" : ended ? " over" : ""}`;
    $("play-label").textContent = running ? "暫停遊戲" : paused ? "繼續遊戲" : ended ? "再玩一次" : "開始遊戲";
    $("play-key").textContent = running || paused ? "SPACE" : "ENTER";
    $("play-icon").setAttribute("d", running ? "M6 4h3v12H6zM12 4h3v12h-3z" : "M7 4.5 15 10l-8 5.5z");
    $("board-overlay").hidden = running;
    $("overlay-symbol").textContent = paused ? "Ⅱ" : state === "won" ? "✦" : ended ? "↺" : "↗";
    $("overlay-eyebrow").textContent = paused ? "TAKE A BREATHER." : state === "won" ? "PERFECT RUN." : ended ? sessionRecord ? "A NEW PERSONAL BEST." : "THERE'S ALWAYS ONE MORE." : "ONE MORE BITE.";
    $("overlay-title").textContent = paused ? "休息一下。" : state === "won" ? "完美通關！" : ended ? "Game Over" : "準備出發？";
    $("overlay-copy").textContent = paused ? "你的冒險，隨時都能繼續。" : ended ? `最終分數 ${format(game.score)}${sessionRecord ? " · 你創下了新紀錄！" : " · 下一局，再進一步。"}` : "從一小步，走向你的新紀錄。";
    $("overlay-action-label").textContent = paused ? "繼續遊戲" : ended ? "再玩一次" : "開始遊戲";
    $("overlay-hint").textContent = paused ? "或按 Space / P 繼續" : "或按 Enter 開始";
    $("footer-state").textContent = !savedBest ? "此環境僅保留本次紀錄" : running ? "保持專注" : paused ? "稍作休息" : ended ? "下一局見" : "隨時開始";
  }
  function clearTimer() { if (timer !== null) clearTimeout(timer); timer = null; }
  function schedule() {
    clearTimer();
    if (game.state !== "running") return;
    timer = setTimeout(() => {
      timer = null;
      const result = game.step();
      if (result === "eat" || result === "won") { updateBest(); tone("eat"); renderUI(); }
      if (result === "over" || result === "won") { if (result === "over") tone("over"); renderUI(); announce(`遊戲${result === "won" ? "通關" : "結束"}，最終分數 ${game.score} 分。${sessionRecord ? "新最高紀錄！" : ""}`); }
      draw(); schedule();
    }, game.interval);
  }
  function start() {
    if (game.state === "over" || game.state === "won") { game.reset(); sessionRecord = false; }
    game.start(); tone("start"); renderUI(); draw(); schedule(); announce("遊戲開始，使用方向鍵控制。");
  }
  function pause() { if (game.state !== "running") return; game.pause(); clearTimer(); renderUI(); announce("遊戲已暫停。"); }
  function togglePlay() { if (game.state === "running") pause(); else start(); }
  function restart() { clearTimer(); game.reset(); sessionRecord = false; start(); }
  $("play-button").addEventListener("click", togglePlay);
  $("overlay-action").addEventListener("click", start);
  $("restart-button").addEventListener("click", restart);
  $("sound-button").addEventListener("click", () => {
    sound = !sound; $("sound-button").setAttribute("aria-pressed", String(sound)); $("sound-label").textContent = sound ? "音效已開啟" : "音效已關閉";
    if (sound) tone("start");
  });
  const keyMap = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
  const directionButtons = Array.from(document.querySelectorAll("[data-direction]"));
  function highlight(direction, active) { directionButtons.filter(b => b.dataset.direction === direction).forEach(button => button.classList.toggle("pressed", active)); }
  document.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || event.target.isContentEditable) return;
    if (keyMap[event.key]) { event.preventDefault(); game.turn(keyMap[event.key]); highlight(keyMap[event.key], true); return; }
    // Preserve native activation when a button is focused (one action per key).
    if ((event.key === "Enter" || event.code === "Space") && event.target.closest("button, a")) return;
    if (event.code === "Space" || event.key.toLowerCase() === "p") { event.preventDefault(); if (!event.repeat) togglePlay(); }
    else if (event.key.toLowerCase() === "r") { event.preventDefault(); if (!event.repeat) restart(); }
    else if (event.key === "Enter") { event.preventDefault(); if (!event.repeat && game.state !== "running") start(); }
  });
  document.addEventListener("keyup", event => { if (keyMap[event.key]) highlight(keyMap[event.key], false); });
  directionButtons.forEach(button => {
    // Pointer input is immediate; click handles keyboard/assistive activation.
    button.addEventListener("pointerdown", event => { if (event.button !== 0) return; event.preventDefault(); game.turn(button.dataset.direction); button.classList.add("pressed"); button.setPointerCapture(event.pointerId); });
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) button.addEventListener(name, () => button.classList.remove("pressed"));
    button.addEventListener("click", event => { if (event.detail === 0) game.turn(button.dataset.direction); });
  });
  function unfocus() { pause(); directionButtons.forEach(button => button.classList.remove("pressed")); }
  document.addEventListener("visibilitychange", () => { if (document.hidden) unfocus(); });
  window.addEventListener("blur", unfocus);
  window.addEventListener("storage", event => { if (event.key !== storageKey) return; const value = Number(event.newValue); if (Number.isSafeInteger(value) && value > best) { best = value; renderUI(); } });
  window.addEventListener("resize", resize);
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe($("board-wrap"));
  renderUI(); resize();
})();
