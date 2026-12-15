/* Pure game rules, shared by the browser and dependency-free tests. */
(function (root) {
  "use strict";
  const DIRECTIONS = Object.freeze({ up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } });
  class SnakeEngine {
    constructor(size = 24, random = Math.random) {
      this.size = size;
      this.random = random;
      this.reset();
    }
    reset() {
      const center = Math.floor(this.size / 2);
      this.snake = Array.from({ length: 4 }, (_, i) => ({ x: center - i, y: center }));
      this.direction = "right";
      this.queue = [];
      this.score = 0;
      this.state = "ready";
      this.food = this.spawnFood();
    }
    get level() { return Math.floor(this.score / 30) + 1; }
    get interval() { return Math.max(65, 160 - (this.level - 1) * 13); }
    start() { if (this.state === "ready" || this.state === "paused") this.state = "running"; }
    pause() { if (this.state === "running") this.state = "paused"; }
    turn(next) {
      if (!DIRECTIONS[next] || this.state !== "running" || this.queue.length >= 2) return false;
      const previous = this.queue.length ? this.queue[this.queue.length - 1] : this.direction;
      const a = DIRECTIONS[previous], b = DIRECTIONS[next];
      if (next === previous || (a.x + b.x === 0 && a.y + b.y === 0)) return false;
      this.queue.push(next);
      return true;
    }
    spawnFood() {
      const occupied = new Set(this.snake.map(p => p.y * this.size + p.x));
      const empty = [];
      for (let y = 0; y < this.size; y++) for (let x = 0; x < this.size; x++) {
        if (!occupied.has(y * this.size + x)) empty.push({ x, y });
      }
      return empty.length ? empty[Math.min(empty.length - 1, Math.floor(this.random() * empty.length))] : null;
    }
    step() {
      if (this.state !== "running") return "idle";
      if (this.queue.length) this.direction = this.queue.shift();
      const vector = DIRECTIONS[this.direction];
      const head = { x: this.snake[0].x + vector.x, y: this.snake[0].y + vector.y };
      const eating = this.food && head.x === this.food.x && head.y === this.food.y;
      // A non-growing tail vacates its cell on this same step.
      const body = eating ? this.snake : this.snake.slice(0, -1);
      if (head.x < 0 || head.y < 0 || head.x >= this.size || head.y >= this.size || body.some(p => p.x === head.x && p.y === head.y)) {
        this.state = "over";
        this.queue = [];
        return "over";
      }
      this.snake.unshift(head);
      if (eating) {
        this.score += 10;
        this.food = this.spawnFood();
        if (!this.food) { this.state = "won"; return "won"; }
        return "eat";
      }
      this.snake.pop();
      return "move";
    }
  }
  root.SnakeEngine = SnakeEngine;
})(typeof globalThis !== "undefined" ? globalThis : window);
