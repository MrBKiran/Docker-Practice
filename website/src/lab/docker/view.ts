// What the learner sees of the pretend Docker: hosts as platforms, images as
// slabs, containers with their program inside, networks as painted floors,
// volumes as drums, and gates where a port is published.

import type { Thing } from '../core/lab';
import type { Tone } from '../../engine/script';
import type { Box, Engine } from './engine';
import type { DockerSim } from './host';
import { parseRef } from './util';

const FIXED: Record<string, string> = { nginx: 'green', redis: 'red', postgres: 'blue', node: 'teal', python: 'yellow', alpine: 'sky', ubuntu: 'orange', debian: 'plum', busybox: 'sand', 'hello-world': 'yellow', registry: 'slate', 'traefik/whoami': 'plum', httpd: 'orange', golang: 'sky', 'curlimages/curl': 'sand' };
const PAINTS = ['blue', 'orange', 'plum', 'teal', 'green', 'yellow', 'red'];
const hash = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
const repo = (ref: string) => ref.replace(/^docker\.io\//, '').replace(/@sha256.*$/, '').replace(/:[^:/]*$/, '');
const paintOf = (ref: string) => FIXED[repo(ref)] ?? PAINTS[hash(repo(ref)) % PAINTS.length];
const NET = ['sky', 'green', 'yellow', 'plum', 'orange', 'teal'];
const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const plain = (ref: string) => { const r = parseRef(ref); return r.short; };

const W = 3; const D = 1.75; const GAPX = 0.45; const GAPZ = 0.5;

function look(b: Box): { lamp: string; tag: string; tone: Tone; o: number } {
  if (b.state === 'created') return { lamp: 'steel', tag: 'Created', tone: 'plain', o: 0.75 };
  if (b.state === 'exited') return { lamp: b.code ? 'bad' : 'steel', tag: `Stopped (${b.code})`, tone: b.code && b.code !== 137 && b.code !== 143 ? 'bad' : 'plain', o: 0.6 };
  if (b.state === 'restarting') return { lamp: 'bad', tag: 'Restarting', tone: 'warn', o: 0.8 };
  if (b.state === 'paused') return { lamp: 'yellow', tag: 'Paused', tone: 'warn', o: 1 };
  if (b.health) return { lamp: b.health.status === 'healthy' ? 'green' : b.health.status === 'unhealthy' ? 'bad' : 'yellow', tag: b.health.status === 'starting' ? 'Checking health' : b.health.status === 'healthy' ? 'Healthy' : 'Unhealthy', tone: b.health.status === 'healthy' ? 'good' : b.health.status === 'unhealthy' ? 'bad' : 'info', o: 1 };
  return { lamp: 'green', tag: '', tone: 'plain', o: 1 };
}
const USUAL = new Set(['bridge', 'host', 'none', 'ingress', 'docker_gwbridge']);

/** Everything on one host, laid out around x = 0. Returns the width it takes. */
function host(e: Engine, out: Thing[], many: boolean): { w: number; d: number; items: Thing[] } {
  const items: Thing[] = []; const id = (s: string) => (e.node ? `${e.node}:${s}` : s);
  const boxes = e.boxes.filter((b) => !(many && b.spec.labels['com.docker.swarm.task.id'] && !b.running)).slice(-12); const nets = e.nets.filter((n) => !USUAL.has(n.name));
  // Containers stand on the floor of the first network they joined.
  const homeOf = (b: Box) => { const l = b.nets.size ? [...b.nets.keys()] : b.spec.nets.map((n) => n.name); return nets.find((n) => l.includes(n.name))?.name ?? ''; };
  const groups = [{ name: '', list: boxes.filter((b) => !homeOf(b)) }, ...nets.map((n) => ({ name: n.name, list: boxes.filter((b) => homeOf(b) === n.name) }))].filter((g) => g.name || g.list.length);
  const cells = groups.map((g) => { const n = Math.max(1, g.list.length); const cols = n > 4 && !many ? 3 : Math.min(n, 2); return { ...g, cols, rows: Math.ceil(n / cols), w: cols * (W + GAPX) + 0.35 }; });
  const depth = Math.max(1, ...cells.map((c) => c.rows)) * (D + GAPZ) + 0.75; const midW = cells.reduce((s, c) => s + c.w + 0.4, -0.4);
  const images = many ? [] : [...e.images].sort((a, b) => a.created - b.created || 0).slice(-8); const vols = (many ? [] : e.vols).slice(-6); const binds = many ? [] : [...new Map(boxes.flatMap((b) => b.spec.mounts.filter((m) => m.type === 'bind' && !m.src.startsWith('/run/')).map((m) => [m.src, b]))).keys()].slice(0, 3);
  const front = vols.length + binds.length; const fw = front * 1.9; const top = 0.3; const bottom = front ? 2.3 : 0.6; const left = Math.max(many ? 4.9 : 6.6, midW, fw); const d0 = top + depth + bottom; const perCol = Math.max(2, Math.floor((d0 - 0.9) / 1.4)); const imgCols = Math.ceil(images.length / perCol); const imgW = imgCols * 2.35 + 0.3; const d = d0; const w = left + 0.8 + (images.length ? imgW + 0.3 : 0); const z0 = -d / 2; const mid = images.length ? -(imgW + 0.3) / 2 : 0;
  const sw = e.swarm; const me = sw?.me(e); const label = many ? `${e.hostname}${me ? (me.up ? (me.role === 'manager' ? (me.leader ? '  manager, leader' : '  manager') : '  worker') : '  switched off') : ''}` : 'Your Docker host';
  items.push({ id: id('host'), kind: 'host', at: [0, 0, 0], opts: { w, d, paint: me && !me.up ? 'ink' : me?.availability === 'drain' ? 'sand' : 'steel' }, state: { text: label, ...(me?.up && me.availability === 'drain' ? { tag: 'Drained', tone: 'warn' as Tone } : {}) } });
  // Images lie on the side that faces Docker Hub, flat, so that nothing hides them.
  if (images.length) {
    const zx = w / 2 - 0.4 - imgW / 2; items.push({ id: 'images', kind: 'zone', at: [zx, 0, 0], opts: { w: imgW, d: d - 0.7, paint: 'white', text: 'images', size: 0.26 } });
    images.forEach((im, i) => { const ref = im.tags[0] ?? ''; const col = Math.floor(i / perCol); const x = zx - imgW / 2 + 1.32 + col * 2.35; const z = z0 + 0.35 + 0.62 + (i % perCol) * 1.4; const paint = ref ? paintOf(ref) : 'steel'; const extra = Math.min(3, Math.max(0, im.layers.length - 1)); for (let k = 0; k < extra; k++) items.push({ id: `img:${im.id}:${k}`, kind: 'layer', at: [x, 0.06 + k * 0.1, z], opts: { w: 2.1, h: 0.09, d: 0.85, paint: k % 2 ? 'steel' : 'slate' } }); items.push({ id: `img:${im.id}`, kind: 'layer', at: [x, 0.06 + extra * 0.1, z], opts: { w: 2.1, h: 0.32, d: 0.85, paint }, state: { text: ref ? short(plain(ref), 21) : '<untagged>' } }); });
  }
  let x = mid - midW / 2;
  cells.forEach((c) => {
    const cx = x + c.w / 2; const cz = z0 + top + depth / 2; x += c.w + 0.4;
    if (c.name) items.push({ id: id(`net:${c.name}`), kind: 'zone', at: [cx, 0, cz], opts: { w: c.w, d: depth, paint: NET[nets.findIndex((n) => n.name === c.name) % NET.length], text: `network ${c.name}`, size: 0.26 } });
    c.list.forEach((b, i) => {
      const row = Math.floor(i / c.cols); const inRow = Math.min(c.cols, c.list.length - row * c.cols); const bx = cx + ((i % c.cols) - (inRow - 1) / 2) * (W + GAPX); const bz = z0 + top + 0.15 + D / 2 + row * (D + GAPZ) + (c.name ? 0.08 : 0); const l = look(b); const paint = paintOf(b.spec.ref); const task = b.spec.labels['com.docker.swarm.task.name'];
      const pub = b.ports.map((p) => `${p.host}:${p.port}`).slice(0, 2).join(' '); const t = b.spec.labels['com.docker.compose.service']; const nick = task ? task.split('.').slice(0, 2).join('.') : t && !b.spec.labels['com.docker.compose.named'] && b.spec.labels['com.docker.compose.oneoff'] !== 'True' ? b.name : b.name;
      items.push({ id: b.id, kind: 'container', at: [bx, c.name ? 0.06 : 0, bz], opts: { w: W, d: D, h: 1.6, paint }, state: { text: short(nick, 20), sub: pub, lamp: l.lamp, tag: l.tag, tone: l.tone, o: l.o } });
      items.push({ id: `${b.id}.i`, kind: 'layer', at: [0, 0.12, 0], opts: { in: b.id, w: W - 0.4, d: D - 0.45, h: 0.28, paint }, state: { text: '' } });
      if (b.running) items.push({ id: `${b.id}.p`, kind: 'process', at: [0, 0.42, -0.15], opts: { in: b.id, w: 1.55, h: 0.6 }, state: { text: short((b.main?.argv[0] ?? '').split('/').pop() ?? '', 13), spin: b.state === 'paused' ? 0 : 1 } });
      // Further networks are drawn as cables to the other floors.
      for (const n of b.nets.keys()) if (n !== c.name && nets.some((y) => y.name === n)) items.push({ id: `wire:${b.id}:${n}`, kind: 'wire', at: [0, 0, 0], opts: { arc: 0.6, r: 0.05, paint: 'yellow' }, from: b.id, to: id(`net:${n}`) });
      if (b.running && !many) [...new Set(b.ports.map((p) => p.host))].slice(0, 2).forEach((p, k) => items.push({ id: `port:${b.id}:${p}`, kind: 'port', at: [bx + (k ? 1.1 : 0) - (b.ports.length > 1 ? 0.5 : 0), 0, d / 2 + 0.02], opts: { paint: 'yellow', s: 0.8 }, state: { text: String(p) } }));
    });
  });
  const span = Math.max(front - 1, 0) * 1.9; let k = 0; const spot = () => mid - span / 2 + k++ * 1.9;
  for (const v of vols) { items.push({ id: `vol:${v.name}`, kind: 'drum', at: [spot(), 0, d / 2 - 1.15], opts: { paint: v.anon ? 'steel' : 'green', s: 0.8 }, state: { text: v.anon ? short(v.name, 7) : short(v.name, 14) } }); for (const b of boxes) if (b.spec.mounts.some((m) => m.type === 'volume' && m.name === v.name)) items.push({ id: `wire:${b.id}:v:${v.name}`, kind: 'wire', at: [0, 0, 0], opts: { arc: 0.35, r: 0.045, paint: v.anon ? 'steel' : 'green' }, from: b.id, to: `vol:${v.name}` }); }
  for (const p of binds) { items.push({ id: `bind:${p}`, kind: 'folder', at: [spot(), 0, d / 2 - 1.15], opts: { paint: 'sand', s: 0.8 }, state: { text: short(p.split('/').pop() || '/', 14) } }); for (const b of boxes) if (b.spec.mounts.some((m) => m.src === p)) items.push({ id: `wire:${b.id}:b:${p}`, kind: 'wire', at: [0, 0, 0], opts: { arc: 0.35, r: 0.045, paint: 'orange' }, from: b.id, to: `bind:${p}` }); }
  void out; return { w, d, items };
}

export function view(sim: DockerSim): Thing[] {
  const out: Thing[] = []; const many = sim.engines.length > 1; const all = sim.engines.map((e) => host(e, out, many)); const shift = (l: Thing[], dx: number, dz: number) => { for (const t of l) if (!t.opts?.in && t.kind !== 'wire') t.at = [t.at[0] + dx, t.at[1], t.at[2] + dz]; out.push(...l); };
  if (!many) {
    const { w, d, items } = all[0]; shift(items, 0, 0); const last = sim.lastLine; const pub = sim.engine.boxes.some((b) => b.running && b.ports.length);
    out.push({ id: 'laptop', kind: 'terminal', at: [-w / 2 - 2.3, 0, d / 2 - 1.6], opts: { w: 2.8, h: 1.7 }, state: { text: `$ ${short(last, 44).replace(/(.{20,24}) /, '$1 \\\n  ')}` } });
    if (pub) out.push({ id: 'browser', kind: 'browser', at: [-w / 2 - 2.3, 0, d / 2 + 1.4], opts: { w: 2.4, h: 1.5 }, state: { sub: sim.page.url, text: ` ${sim.page.title}` } });
    out.push({ id: 'hub', kind: 'registry', at: [w / 2 + 2.4, 0, -0.2], opts: { w: 2.9, text: 'Docker Hub' } });
    return out;
  }
  // Several hosts stand side by side, two in a row when there are many.
  const per = sim.engines.length > 3 ? 3 : sim.engines.length; const rows: number[][] = []; sim.engines.forEach((_, i) => { (rows[Math.floor(i / per)] ??= []).push(i); }); let z = 0;
  rows.forEach((r) => { const total = r.reduce((s, i) => s + all[i].w + 0.8, -0.8); const deep = Math.max(...r.map((i) => all[i].d)); let x = -total / 2; for (const i of r) { shift(all[i].items, x + all[i].w / 2, z); x += all[i].w + 0.8; } z += deep + 1.2; });
  const sw = sim.swarm; if (sw) for (const s of sw.services) for (const p of s.want.ports) if (p.mode === 'ingress') sim.engines.forEach((e) => { if (sw.me(e)?.up) { const h = out.find((t) => t.id === (e.node ? `${e.node}:host` : 'host'))!; const n = sw.services.flatMap((q) => q.want.ports).indexOf(p); out.push({ id: `port:${e.node}:${p.host}`, kind: 'port', at: [h.at[0] - 1 + n * 1.2, 0, h.at[2] + (h.opts!.d as number) / 2 + 0.02], opts: { paint: 'yellow', s: 0.8 }, state: { text: String(p.host) } }); } });
  out.push({ id: 'browser', kind: 'browser', at: [out[0].at[0] - 1.2, 0, z + 0.4], opts: { w: 2.4, h: 1.4 }, state: { sub: sim.page.url, text: ` ${sim.page.title}` } });
  return out;
}
