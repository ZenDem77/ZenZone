import fs from 'node:fs';
import path from 'node:path';

const folder = path.resolve(import.meta.dirname, '../../assets/icons');

const draw = (size) => {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.scale(size / 512, size / 512);
  const sky = ctx.createRadialGradient(256, 220, 20, 256, 256, 370);
  sky.addColorStop(0, '#4a2f86');
  sky.addColorStop(0.55, '#1f1547');
  sky.addColorStop(1, '#0b0918');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 512);
  const gold = ctx.createLinearGradient(0, 130, 0, 382);
  gold.addColorStop(0, '#fff3c9');
  gold.addColorStop(1, '#e0a83a');
  ctx.strokeStyle = gold;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(256, 256, 176, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.shadowColor = '#e0a83a';
  ctx.shadowBlur = (26 * size) / 512;
  ctx.fillStyle = gold;
  ctx.beginPath();
  [[160, 154], [356, 154], [356, 184], [226, 326], [356, 326], [340, 360], [150, 360], [150, 330], [280, 188], [146, 188]].forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(404, 112);
  ctx.quadraticCurveTo(262, 262, 108, 400);
  ctx.quadraticCurveTo(252, 250, 404, 112);
  ctx.fill();
  return canvas.toDataURL('image/png').split(',')[1];
};

export default async (page) => {
  fs.mkdirSync(folder, { recursive: true });
  for (const size of [180, 192, 512]) fs.writeFileSync(path.join(folder, `icon-${size}.png`), Buffer.from(await page.evaluate(draw, size), 'base64'));
};
