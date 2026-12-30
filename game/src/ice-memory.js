// The ice remembers: brooms and sliding stones polish lanes into the pebble, and frost slowly
// takes them back between ends. The physics reads this grid, the renderer paints it.
import { SHEET } from './config.js';

const CELL = 0.1;

export class IceMemory {
  constructor() {
    this.columns = Math.ceil(SHEET.length / CELL) + 1;
    this.rows = Math.ceil((SHEET.halfWidth * 2) / CELL) + 1;
    this.polish = new Float32Array(this.columns * this.rows);
  }

  polishAt(x, y) {
    const column = (x / CELL) | 0;
    const row = ((y + SHEET.halfWidth) / CELL) | 0;
    if (column < 0 || row < 0 || column >= this.columns || row >= this.rows) return 0;
    return this.polish[row * this.columns + column];
  }

  // Each pass closes part of the gap to a perfect shine, so a lane builds over several stones.
  rub(x, y, radius, amount) {
    const left = Math.max(0, Math.floor((x - radius) / CELL));
    const right = Math.min(this.columns - 1, Math.ceil((x + radius) / CELL));
    const top = Math.max(0, Math.floor((y - radius + SHEET.halfWidth) / CELL));
    const bottom = Math.min(this.rows - 1, Math.ceil((y + radius + SHEET.halfWidth) / CELL));
    for (let row = top; row <= bottom; row++) {
      for (let column = left; column <= right; column++) {
        const dx = column * CELL - x;
        const dy = row * CELL - SHEET.halfWidth - y;
        const reach = 1 - (dx * dx + dy * dy) / (radius * radius);
        if (reach <= 0) continue;
        const index = row * this.columns + column;
        this.polish[index] += (1 - this.polish[index]) * amount * reach;
      }
    }
  }

  frostOver(keep) {
    for (let i = 0; i < this.polish.length; i++) this.polish[i] *= keep;
  }

  clear() {
    this.polish.fill(0);
  }
}
