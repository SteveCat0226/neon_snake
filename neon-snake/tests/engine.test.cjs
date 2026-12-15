"use strict";
require("../engine.js");
const assert = require("node:assert/strict");
let passed = 0;
function test(name, body) {
  body();
  console.log(`PASS ${name}`);
  passed++;
}
function running() { const game = new SnakeEngine(24, () => 0); game.start(); return game; }
test("initial state and food placement", () => {
  const g = new SnakeEngine(); assert.equal(g.state, "ready"); assert.equal(g.score, 0); assert.equal(g.snake.length, 4);
  assert.ok(!g.snake.some(p => p.x === g.food.x && p.y === g.food.y));
});
test("ready and paused games do not move", () => {
  const g = new SnakeEngine(); const before = JSON.stringify(g.snake); assert.equal(g.step(), "idle");
  g.start(); g.pause(); assert.equal(g.step(), "idle"); assert.equal(JSON.stringify(g.snake), before);
});
test("normal movement preserves length", () => { const g = running(); const x = g.snake[0].x; assert.equal(g.step(), "move"); assert.equal(g.snake[0].x, x + 1); assert.equal(g.snake.length, 4); });
test("eating grows the snake and adds ten points", () => { const g = running(); g.food = { x: 13, y: 12 }; assert.equal(g.step(), "eat"); assert.equal(g.score, 10); assert.equal(g.snake.length, 5); assert.ok(!g.snake.some(p => p.x === g.food.x && p.y === g.food.y)); });
test("every thirty points increases speed", () => { const g = running(); for (let i = 0; i < 3; i++) { g.food = { x: g.snake[0].x + 1, y: g.snake[0].y }; g.step(); } assert.equal(g.level, 2); assert.equal(g.interval, 147); });
test("speed has a playable minimum", () => { const g = running(); g.score = 9990; assert.equal(g.interval, 65); });
test("direct reversal and invalid input are rejected", () => { const g = running(); assert.equal(g.turn("left"), false); assert.equal(g.turn("right"), false); assert.equal(g.turn("invalid"), false); g.step(); assert.equal(g.direction, "right"); });
test("rapid turns are applied one per tick", () => { const g = running(); assert.ok(g.turn("up")); assert.ok(g.turn("left")); assert.equal(g.turn("down"), false); g.step(); assert.equal(g.direction, "up"); assert.equal(g.snake[0].y, 11); g.step(); assert.equal(g.direction, "left"); assert.equal(g.snake[0].x, 11); });
test("queued reversal cannot bypass the direction rule", () => { const g = running(); g.turn("up"); assert.equal(g.turn("down"), false); g.step(); assert.equal(g.direction, "up"); });
test("turn input is ignored while paused", () => { const g = running(); g.pause(); assert.equal(g.turn("up"), false); g.start(); g.step(); assert.equal(g.direction, "right"); });
for (const [direction, head] of [["right", {x:23,y:12}], ["left", {x:0,y:12}], ["up", {x:12,y:0}], ["down", {x:12,y:23}]]) {
  test(`wall collision: ${direction}`, () => { const g = running(); g.direction = direction; g.snake = [head]; assert.equal(g.step(), "over"); assert.equal(g.state, "over"); assert.equal(g.step(), "idle"); });
}
test("self collision ends the game", () => { const g = running(); g.snake = [{x:4,y:4},{x:4,y:5},{x:5,y:5},{x:5,y:4},{x:6,y:4}]; g.direction = "right"; assert.equal(g.step(), "over"); });
test("moving into a vacating tail is legal", () => { const g = running(); g.snake = [{x:4,y:4},{x:4,y:5},{x:5,y:5},{x:5,y:4}]; g.direction = "right"; assert.equal(g.step(), "move"); assert.equal(g.snake.length, 4); });
test("resume preserves score, food, and position", () => { const g = running(); g.score = 20; const before = JSON.stringify([g.snake,g.food]); g.pause(); g.start(); assert.equal(g.state,"running"); assert.equal(g.score,20); assert.equal(JSON.stringify([g.snake,g.food]),before); });
test("restart clears the queue, score, speed, and body", () => { const g = running(); g.score = 100; g.turn("up"); g.reset(); assert.equal(g.score,0); assert.equal(g.interval,160); assert.equal(g.queue.length,0); assert.equal(g.snake.length,4); assert.equal(g.direction,"right"); assert.equal(g.state,"ready"); });
test("a full board wins without an infinite food loop", () => { const g = new SnakeEngine(6, () => 0); g.snake = []; for(let y=0;y<6;y++) for(let x=0;x<6;x++) if(x!==0 || y!==0) g.snake.push({x,y}); g.direction="left"; g.food={x:0,y:0}; g.start(); assert.equal(g.step(),"won"); assert.equal(g.snake.length,36); assert.equal(g.food,null); assert.equal(g.score,10); });
test("food can reach the final empty cell", () => { const g = running(); g.random=()=>0.999999; assert.equal(JSON.stringify(g.spawnFood()),JSON.stringify({x:23,y:23})); });
console.log(`\n${passed} engine tests passed.`);
