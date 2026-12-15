"use strict";
// A deterministic browser harness checks integration without extra packages.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const sources = ["engine.js", "game.js"].map(name => fs.readFileSync(path.join(root, name), "utf8"));
function harness({ blockedStorage = false, best = 0 } = {}) {
  const events = {}, timers = new Map(), elements = {}, buttons = [];
  let serial = 0, instance;
  function element(id, direction) {
    const handlers = {}, classes = new Set();
    return {
      id, handlers, dataset: { direction }, hidden: false, textContent: "", tagName: "BUTTON", children: [], attributes: {},
      addEventListener(name, handler) { (handlers[name] ||= []).push(handler); },
      dispatch(name, args = {}) { (handlers[name] || []).forEach(fn => fn({ button: 0, pointerId: 1, detail: 0, preventDefault() {}, ...args })); },
      setAttribute(name, value) { this.attributes[name] = value; },
      classList: { toggle(name, value) { value ? classes.add(name) : classes.delete(name); }, add(name) { classes.add(name); }, remove(name) { classes.delete(name); }, contains(name) { return classes.has(name); } },
      closest() { return this; }, setPointerCapture() {},
      getBoundingClientRect() { return { width: 480 }; },
      getContext() { return new Proxy({}, { get(target, property) { return target[property] || (() => {}); } }); }
    };
  }
  for (const match of html.matchAll(/id="([^"]+)"/g)) elements[match[1]] = element(match[1]);
  for (const match of html.matchAll(/data-direction="([^"]+)"/g)) buttons.push(element("", match[1]));
  elements["pace-bars"].children = Array.from({ length: 8 }, () => element(""));
  const store = new Map([["neon-snake-best-v1", String(best)]]);
  const document = { hidden: false, getElementById(id) { assert.ok(elements[id], `Missing HTML id: ${id}`); return elements[id]; }, querySelectorAll() { return buttons; }, addEventListener(name, fn) { (events[name] ||= []).push(fn); } };
  const context = vm.createContext({ console, document, Math, localStorage: { getItem(key) { if (blockedStorage) throw new Error("blocked"); return store.get(key) || null; }, setItem(key, value) { if (blockedStorage) throw new Error("blocked"); store.set(key, value); } }, setTimeout(fn, delay) { const id = ++serial; timers.set(id, {fn, delay}); return id; }, clearTimeout(id) { timers.delete(id); } });
  context.window = context; context.devicePixelRatio = 2;
  context.addEventListener = (name, fn) => { (events[name] ||= []).push(fn); };
  vm.runInContext(sources[0], context);
  const Engine = context.SnakeEngine;
  context.SnakeEngine = class extends Engine { constructor() { super(24, () => 0); instance = this; } };
  vm.runInContext(sources[1], context);
  return {
    elements, buttons, timers, store, document, get game() { return instance; },
    click(id) { elements[id].dispatch("click"); },
    emit(name, args = {}) { (events[name] || []).forEach(fn => fn(args)); },
    key(key, target) { this.emit("keydown", { key, code: key === " " ? "Space" : key, repeat: false, target: target || { tagName: "BODY", closest() { return null; } }, preventDefault() {} }); },
    tick() { const next = timers.entries().next().value; assert.ok(next, "Expected active timer"); timers.delete(next[0]); next[1].fn(); }
  };
}
let passed = 0;
function test(name, body) { body(); passed++; console.log(`PASS ${name}`); }
test("HTML IDs and initial scoreboard are connected", () => { const h = harness({best:70}); assert.equal(h.elements.score.textContent,"000"); assert.equal(h.elements["best-score"].textContent,"070"); assert.equal(h.timers.size,0); });
test("both start buttons, pause, and resume work", () => { for (const id of ["overlay-action","play-button"]) { const h=harness(); h.click(id); assert.equal(h.game.state,"running"); assert.equal(h.elements["board-overlay"].hidden,true); assert.equal(h.timers.size,1); h.tick(); const before=JSON.stringify(h.game.snake); h.click("play-button"); assert.equal(h.game.state,"paused"); assert.equal(h.timers.size,0); h.click("overlay-action"); assert.equal(h.game.state,"running"); assert.equal(JSON.stringify(h.game.snake),before); assert.equal(h.timers.size,1); } });
test("keyboard shortcuts and arrow input work", () => { const h=harness(); h.key("Enter"); h.key("ArrowUp"); h.tick(); assert.equal(h.game.direction,"up"); h.key(" "); assert.equal(h.game.state,"paused"); h.key("p"); assert.equal(h.game.state,"running"); h.key("r"); assert.equal(h.game.direction,"right"); assert.equal(h.game.score,0); });
test("every desktop and mobile direction button works", () => { const h=harness(); assert.equal(h.buttons.length,8); for (const button of h.buttons) { h.click("restart-button"); if (button.dataset.direction==="left" || button.dataset.direction==="right") h.game.direction="up"; button.dispatch("pointerdown"); h.tick(); assert.equal(h.game.direction,button.dataset.direction); button.dispatch("pointerup"); assert.equal(button.classList.contains("pressed"),false); } });
test("eating updates score, record, storage, and pace", () => { const h=harness(); h.click("play-button"); for(let i=0;i<3;i++){ h.game.food={x:h.game.snake[0].x+1,y:h.game.snake[0].y}; h.tick(); } assert.equal(h.elements.score.textContent,"030"); assert.equal(h.elements["best-score"].textContent,"030"); assert.equal(h.store.get("neon-snake-best-v1"),"30"); assert.equal(h.elements["new-best"].hidden,false); assert.equal(h.elements["level-label"].textContent,"LEVEL 02"); assert.equal([...h.timers.values()][0].delay,147); });
test("game over shows final score and can restart", () => { const h=harness(); h.click("play-button"); h.game.score=40; h.game.snake=[{x:23,y:12}]; h.tick(); assert.equal(h.game.state,"over"); assert.equal(h.timers.size,0); assert.equal(h.elements["overlay-title"].textContent,"Game Over"); assert.ok(h.elements["overlay-copy"].textContent.includes("040")); h.click("overlay-action"); assert.equal(h.game.state,"running"); assert.equal(h.game.score,0); assert.equal(h.timers.size,1); });
test("restart replaces the timer and keeps best score", () => { const h=harness({best:90}); h.click("play-button"); for(let i=0;i<8;i++) h.click("restart-button"); assert.equal(h.timers.size,1); assert.equal(h.elements["best-score"].textContent,"090"); });
test("hidden tabs and window blur automatically pause", () => { const h=harness(); h.click("play-button"); h.document.hidden=true; h.emit("visibilitychange"); assert.equal(h.game.state,"paused"); assert.equal(h.timers.size,0); h.document.hidden=false; h.emit("visibilitychange"); assert.equal(h.game.state,"paused"); h.click("play-button"); h.emit("blur"); assert.equal(h.game.state,"paused"); });
test("blocked storage does not break gameplay", () => { const h=harness({blockedStorage:true}); h.click("play-button"); h.game.food={x:13,y:12}; h.tick(); assert.equal(h.elements["best-score"].textContent,"010"); assert.equal(h.game.state,"running"); assert.ok(h.elements["footer-state"].textContent.includes("本次")); });
test("sound toggle works when Web Audio is unavailable", () => { const h=harness(); h.click("sound-button"); assert.equal(h.elements["sound-button"].attributes["aria-pressed"],"true"); h.click("sound-button"); assert.equal(h.elements["sound-button"].attributes["aria-pressed"],"false"); });
test("storage events refresh record from another tab", () => { const h=harness(); h.emit("storage",{key:"neon-snake-best-v1",newValue:"120"}); assert.equal(h.elements["best-score"].textContent,"120"); h.emit("storage",{key:"neon-snake-best-v1",newValue:"-1"}); assert.equal(h.elements["best-score"].textContent,"120"); });
test("focused buttons retain native Enter and Space activation", () => { const h=harness(); h.key("Enter",h.elements["play-button"]); assert.equal(h.game.state,"ready"); h.click("play-button"); h.key(" ",h.elements["play-button"]); assert.equal(h.game.state,"running"); });
console.log(`\n${passed} controller tests passed.`);
