// RTMPose(26점)로 관절을 찾는다. 상체가 안 보여도 다리만으로 찾을 수 있다.
import * as ort from './ort.wasm.min.mjs';

const W = 192, H = 256, MEAN = [123.675, 116.28, 103.53], STD = [58.395, 57.12, 57.375];
const LEGS = [[11, 13, 15, 20], [12, 14, 16, 21]];   // 왼쪽, 오른쪽: 엉덩이, 무릎, 발목, 엄지발가락
const START = 0.35, KEEP = 0.3;                       // 새로 찾았다고 볼 점수, 계속 따라갈 점수
// 전체에서 못 찾으면 차례로 확대해 볼 칸 [x, y, 너비, 높이] (화면에 대한 비율)
const PARTS = [[0.2, 0.2, 0.6, 0.6], [0, 0.3, 0.5, 0.7], [0.5, 0.3, 0.5, 0.7], [0.25, 0.4, 0.5, 0.6], [0, 0, 0.6, 0.6], [0.4, 0, 0.6, 0.6]];

export async function createFinder(base) {
  ort.env.wasm.wasmPaths = base;
  ort.env.wasm.numThreads = 1;
  const net = await ort.InferenceSession.create(base + 'rtmpose.onnx', { executionProviders: ['wasm'] });
  const canvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const input = new Float32Array(3 * W * H);

  // 가장 높은 칸 둘레의 무게중심을 써서 한 칸보다 곱게 잰다
  function peak(t, i) {
    const m = t.dims[2], v = t.data, s = i * m;
    let b = s;
    for (let j = s + 1; j < s + m; j++) if (v[j] > v[b]) b = j;
    let sum = 0, at = 0;
    for (let j = Math.max(s, b - 3); j <= Math.min(s + m - 1, b + 3); j++) { const w = Math.max(0, v[j]); sum += w; at += w * (j - s); }
    return [(sum ? at / sum : b - s) / 2, v[b]];
  }

  // box 안을 deg만큼 돌려서 본다. 결과는 원래 그림의 픽셀 위치
  async function look(source, box, deg) {
    const a = deg * Math.PI / 180, cos = Math.round(Math.cos(a)), sin = Math.round(Math.sin(a)), side = deg % 180 !== 0;
    const k = Math.min(W / (side ? box.h : box.w), H / (side ? box.w : box.h)) / 1.25, cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    g.setTransform(k * cos, k * sin, -k * sin, k * cos, W / 2 - k * (cos * cx - sin * cy), H / 2 - k * (sin * cx + cos * cy));
    g.drawImage(source, 0, 0);
    const d = g.getImageData(0, 0, W, H).data, n = W * H;
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) input[j * n + i] = (d[4 * i + j] - MEAN[j]) / STD[j];
    const out = await net.run({ input: new ort.Tensor('float32', input, [1, 3, H, W]) });
    const points = Array.from({ length: 26 }, (_, i) => {
      const [x, sx] = peak(out.simcc_x, i), [y, sy] = peak(out.simcc_y, i), u = (x - W / 2) / k, v = (y - H / 2) / k;
      return { x: cx + u * cos + v * sin, y: cy - u * sin + v * cos, score: Math.min(sx, sy) };
    });
    return { points, deg, score: Math.max(...LEGS.map(l => l.reduce((s, j) => s + points[j].score, 0) / l.length)) };
  }
  async function best(source, box, turns) {
    let top = null;
    for (const deg of turns) { const r = await look(source, box, deg); if (!top || r.score > top.score) top = r; }
    return top;
  }
  function around(r) {
    const p = r.points.filter(q => q.score > KEEP), xs = p.map(q => q.x), ys = p.map(q => q.y);
    if (p.length < 4) return null;
    const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y, least = 0.35 * Math.max(w, h);
    return { x: x - Math.max(0, least - w) / 2, y: y - Math.max(0, least - h) / 2, w: Math.max(w, least), h: Math.max(h, least) };
  }

  let track = null, part = 0, count = 0;
  async function find(source, w, h) {
    if (track) {
      let r = await look(source, track.box, track.deg);
      // 자신이 없으면 가끔 다른 방향으로도 본다 (서 있다가 누웠을 때)
      if (r.score < 0.5 && ++count % 8 === 0) {
        const other = await best(source, track.box, [0, 90, 270, 180].filter(d => d !== track.deg));
        if (other.score > r.score + 0.1) r = other;
      }
      const box = r.score >= KEEP && around(r);
      track = box ? { box, deg: r.deg } : null;
      if (track) return r;
    }
    const [x, y, pw, ph] = PARTS[part++ % PARTS.length];
    for (const box of [{ x: 0, y: 0, w, h }, { x: x * w, y: y * h, w: pw * w, h: ph * h }]) {
      let r = await best(source, box, [0, 90, 270, 180]), near = around(r);
      if (r.score < 0.25 || !near) continue;
      r = await look(source, near, r.deg); near = around(r);   // 찾은 곳을 확대해서 다시 확인
      if (r.score < START || !near) continue;
      track = { box: near, deg: r.deg };
      return r;
    }
    return null;
  }
  return { find, reset() { track = null; } };
}
