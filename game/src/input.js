// Turns mouse and keyboard into a few plain intentions the game loop can read.
import { VIEW } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const state = { x: VIEW.width / 2, y: VIEW.height / 2, mouseDown: false, mouseMoved: false, presses: [], clicks: [], wheel: 0, held };

  const locate = (event) => {
    const box = canvas.getBoundingClientRect();
    state.x = ((event.clientX - box.left) / box.width) * VIEW.width;
    state.y = ((event.clientY - box.top) / box.height) * VIEW.height;
  };
  canvas.addEventListener('pointermove', (event) => {
    locate(event);
    state.mouseMoved = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    locate(event);
    if (event.button === 0) {
      canvas.setPointerCapture(event.pointerId);
      state.mouseDown = true;
      state.clicks.push({ x: state.x, y: state.y, button: 0 });
    } else {
      state.clicks.push({ x: state.x, y: state.y, button: 2 });
    }
  });
  window.addEventListener('pointerup', () => {
    state.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    state.wheel += Math.sign(event.deltaY);
  }, { passive: false });
  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.code)) event.preventDefault();
    if (!event.repeat) state.presses.push(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    state.mouseDown = false;
  });

  state.isHeld = (...codes) => codes.some((code) => held.has(code));
  state.endFrame = () => {
    state.presses.length = 0;
    state.clicks.length = 0;
    state.wheel = 0;
    state.mouseMoved = false;
  };
  return state;
}
