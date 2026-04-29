const canvas = document.getElementById('paintCanvas');
const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });

const controls = {
  nibSize: document.getElementById('nibSize'),
  nibAngle: document.getElementById('nibAngle'),
  inkFlow: document.getElementById('inkFlow'),
  wetness: document.getElementById('wetness'),
  smoothing: document.getElementById('smoothing'),
  undoBtn: document.getElementById('undoBtn'),
  redoBtn: document.getElementById('redoBtn'),
  clearBtn: document.getElementById('clearBtn'),
  exportBtn: document.getElementById('exportBtn')
};

const state = {
  drawing: false,
  pointerId: null,
  points: [],
  undoStack: [],
  redoStack: [],
  lastStamp: null,
  inkLevel: 1,
  paperGrain: null,
  brushCache: new Map(),
  dpr: Math.min(window.devicePixelRatio || 1, 2)
};

function resize() {
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.floor(rect.width * state.dpr);
  canvas.height = Math.floor(rect.height * state.dpr);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.scale(state.dpr, state.dpr);
  createPaperBackground();
}

function createPaperBackground() {
  const w = canvas.width / state.dpr;
  const h = canvas.height / state.dpr;
  const img = ctx.createImageData(w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = 229 + (Math.random() * 18 - 9);
    img.data[i] = n;
    img.data[i + 1] = n - 6;
    img.data[i + 2] = n - 18;
    img.data[i + 3] = 255;
  }
  state.paperGrain = img;
  ctx.putImageData(img, 0, 0);
}

function saveState() {
  if (state.undoStack.length > 30) state.undoStack.shift();
  state.undoStack.push(ctx.getImageData(0, 0, canvas.width / state.dpr, canvas.height / state.dpr));
  state.redoStack.length = 0;
}
function undo() {
  if (!state.undoStack.length) return;
  const current = ctx.getImageData(0, 0, canvas.width / state.dpr, canvas.height / state.dpr);
  state.redoStack.push(current);
  ctx.putImageData(state.undoStack.pop(), 0, 0);
}
function redo() {
  if (!state.redoStack.length) return;
  const current = ctx.getImageData(0, 0, canvas.width / state.dpr, canvas.height / state.dpr);
  state.undoStack.push(current);
  ctx.putImageData(state.redoStack.pop(), 0, 0);
}

function getBrushStamp(size, angleDeg) {
  const key = `${size|0}:${angleDeg|0}`;
  if (state.brushCache.has(key)) return state.brushCache.get(key);

  const c = document.createElement('canvas');
  const s = Math.ceil(size * 2.7);
  c.width = c.height = s;
  const b = c.getContext('2d');
  b.translate(s / 2, s / 2);
  b.rotate((angleDeg * Math.PI) / 180);

  const grad = b.createRadialGradient(0, 0, size * 0.1, 0, 0, size);
  grad.addColorStop(0, 'rgba(25,20,16,0.95)');
  grad.addColorStop(0.7, 'rgba(25,20,16,0.65)');
  grad.addColorStop(1, 'rgba(25,20,16,0)');
  b.fillStyle = grad;

  b.beginPath();
  b.ellipse(0, 0, size * 0.95, size * 0.36, 0, 0, Math.PI * 2);
  b.fill();

  state.brushCache.set(key, c);
  return c;
}

function stamp(x, y, pressure, velocity) {
  const size = Number(controls.nibSize.value);
  const angleBase = Number(controls.nibAngle.value);
  const flow = Number(controls.inkFlow.value);
  const wet = Number(controls.wetness.value);

  const dynAngle = angleBase + (Math.atan2(velocity.y, velocity.x) * 180) / Math.PI * 0.2;
  const stampSize = size * (0.68 + pressure * 0.58) * (1 + Math.min(velocity.m, 2) * 0.06);

  const mask = getBrushStamp(stampSize, dynAngle);
  const depletion = 0.002 + velocity.m * 0.0018;
  state.inkLevel = Math.max(0.2, state.inkLevel - depletion);

  const alpha = Math.min(1, flow * (0.5 + pressure * 0.7) * state.inkLevel);
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = alpha;
  ctx.drawImage(mask, x - mask.width / 2, y - mask.height / 2, mask.width, mask.height);

  ctx.globalAlpha = alpha * (0.22 + wet * 0.4);
  ctx.filter = 'blur(0.6px)';
  ctx.drawImage(mask, x - mask.width / 2, y - mask.height / 2, mask.width, mask.height);
  ctx.filter = 'none';

  state.lastStamp = { x, y };
}

function drawSegment(p0, p1) {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const dist = Math.hypot(dx, dy);
  const size = Number(controls.nibSize.value);
  const step = Math.max(0.9, size * 0.16);

  for (let t = 0; t <= dist; t += step) {
    const k = dist ? t / dist : 0;
    const x = p0.x + dx * k;
    const y = p0.y + dy * k;
    const pressure = p0.p + (p1.p - p0.p) * k;
    const vx = dx / Math.max(1, dist);
    const vy = dy / Math.max(1, dist);
    stamp(x, y, pressure, { x: vx, y: vy, m: dist / 12 });
  }
}

function smoothedPoint(a, b) {
  const s = Number(controls.smoothing.value);
  return {
    x: a.x + (b.x - a.x) * (1 - s),
    y: a.y + (b.y - a.y) * (1 - s),
    p: a.p + (b.p - a.p) * (1 - s)
  };
}

function pointFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: e.clientX - r.left,
    y: e.clientY - r.top,
    p: e.pressure > 0 ? e.pressure : 0.55
  };
}

canvas.addEventListener('pointerdown', (e) => {
  if (state.drawing) return;
  state.drawing = true;
  state.pointerId = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  saveState();
  state.inkLevel = 1;
  const p = pointFromEvent(e);
  state.points = [p];
  stamp(p.x, p.y, p.p, { x: 0, y: 0, m: 0 });
});
canvas.addEventListener('pointermove', (e) => {
  if (!state.drawing || e.pointerId !== state.pointerId) return;
  const p = pointFromEvent(e);
  const last = state.points[state.points.length - 1];
  const s = smoothedPoint(last, p);
  drawSegment(last, s);
  state.points.push(s);

  if (state.points.length % 12 === 0) {
    state.inkLevel = Math.min(1, state.inkLevel + 0.05);
  }
});
['pointerup', 'pointercancel', 'pointerleave'].forEach((name) => {
  canvas.addEventListener(name, (e) => {
    if (!state.drawing || e.pointerId !== state.pointerId) return;
    state.drawing = false;
    state.pointerId = null;
    canvas.releasePointerCapture(e.pointerId);
  });
});

controls.undoBtn.addEventListener('click', undo);
controls.redoBtn.addEventListener('click', redo);
controls.clearBtn.addEventListener('click', () => {
  saveState();
  createPaperBackground();
});
controls.exportBtn.addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `qalamforge-${Date.now()}.png`;
  a.click();
});

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key.toLowerCase() === 'z' && !e.shiftKey) {
    e.preventDefault(); undo();
  } else if ((e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'z') || (e.ctrlKey && e.key.toLowerCase() === 'y')) {
    e.preventDefault(); redo();
  }
});

window.addEventListener('resize', resize);
resize();
