// The overhead camera: it rides along with the stone, then settles over the house.
import { VIEW } from './config.js';

export function createCamera() {
  const camera = { x: VIEW.houseCamX, shake: 0, offsetX: 0, offsetY: 0 };
  const clamp = (x) => Math.max(5.6, Math.min(VIEW.houseCamX, x));

  camera.follow = (targetX, dt) => {
    camera.x += (clamp(targetX) - camera.x) * Math.min(1, dt * 4.5);
    camera.shake = Math.max(0, camera.shake - dt * 2.6);
    const force = camera.shake * camera.shake * 9;
    camera.offsetX = Math.sin(performance.now() * 0.09) * force;
    camera.offsetY = Math.cos(performance.now() * 0.117) * force;
  };
  camera.jump = (targetX) => {
    camera.x = clamp(targetX);
  };
  camera.knock = (force) => {
    camera.shake = Math.min(1, camera.shake + force);
  };
  camera.toScreen = (x, y) => ({
    x: (x - camera.x) * VIEW.scale + VIEW.width / 2 + camera.offsetX,
    y: y * VIEW.scale + VIEW.sheetY + camera.offsetY,
  });
  camera.toSheetY = (screenY) => (screenY - VIEW.sheetY) / VIEW.scale;
  return camera;
}
