// Reads a Dockerfile and builds an image from it, step by step, with the same
// cache rules as the real builder.

import { Files, join } from '../core/files';
import { copyInto, Shell } from '../core/shell';
import { Box, type Engine, type Spec } from './engine';
import type { Config, Health, History, Image } from './images';
import { launch } from './programs';
import { badRef, digest, parseRef, size3, Trouble } from './util';

export interface Step { n: number; op: string; args: string; raw: string; here?: string; }
export interface Warn { rule: string; text: string; line: number; }
export interface BuildOptions {
  /** other folders and images that the Dockerfile may name: a folder's files, or the name of an image */
  contexts?: Record<string, Files | string>;
  /** prints every step once it is over, one below the other, instead of a picture that changes */
  each?: (t: string) => void;
  context: Files | null; dockerfile: string; file: string; tags: string[]; args: Record<string, string>; target?: string; noCache?: boolean; pull?: boolean; secrets: Record<string, string>; labels?: Record<string, string>; plain?: boolean; show(text: string): void; wait(ms: number): Promise<void>; alive(): boolean; }
export interface Result { image: Image; warnings: Warn[]; steps: { text: string; cached: boolean }[]; }
/** A failed build; the message is everything the builder prints about it. */
export class BuildTrouble extends Error {}

const OPS = ['FROM', 'RUN', 'COPY', 'ADD', 'WORKDIR', 'ENV', 'ARG', 'CMD', 'ENTRYPOINT', 'EXPOSE', 'LABEL', 'USER', 'VOLUME', 'HEALTHCHECK', 'STOPSIGNAL', 'SHELL', 'ONBUILD', 'MAINTAINER'];
const near = (w: string) => OPS.find((o) => { let i = 0; let miss = Math.abs(o.length - w.length); for (const c of w) { if (o[i] === c) i++; else miss += 0.6; } return miss <= 1.6 && o[0] === w[0]; });

export function parseDockerfile(text: string, file = 'Dockerfile'): Step[] {
  const lines = text.split('\n'); const out: Step[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(#|$)/.test(lines[i])) continue;
    const n = i + 1; let raw = lines[i];
    while (/\\\s*$/.test(raw) && i + 1 < lines.length) { raw = raw.replace(/\\\s*$/, ''); i++; while (/^\s*#/.test(lines[i] ?? '')) i++; raw += ` ${(lines[i] ?? '').trim()}`; }
    const m = raw.trim().match(/^(\S+)\s*([\s\S]*)$/)!; const op = m[1].toUpperCase(); let here: string | undefined;
    if (!OPS.includes(op)) { const alike = near(op); throw new BuildTrouble(`${snippet(text, file, n)}ERROR: failed to build: failed to solve: dockerfile parse error on line ${n}: unknown instruction: ${m[1]}${alike ? ` (did you mean ${alike}?)` : ''}\n`); }
    const h = m[2].match(/<<-?\s*(['"]?)(\w+)\1/);
    if (h && ['RUN', 'COPY'].includes(op)) { const body: string[] = []; while (++i < lines.length && lines[i].trim() !== h[2]) body.push(lines[i]); here = `${body.join('\n')}\n`; }
    if (!m[2] && op !== 'CMD') throw new BuildTrouble(`${snippet(text, file, n)}ERROR: failed to build: failed to solve: dockerfile parse error on line ${n}: ${op} requires at least one argument\n`);
    out.push({ n, op, args: m[2].trim(), raw: raw.trim().replace(/\s+/g, ' '), here });
  }
  if (!out.length) throw new BuildTrouble('ERROR: failed to build: failed to solve: the Dockerfile cannot be empty\n');
  const first = out.find((s) => s.op !== 'ARG'); if (first && first.op !== 'FROM') throw new BuildTrouble(`${snippet(text, file, first.n)}ERROR: failed to build: failed to solve: dockerfile parse error on line ${first.n}: no build stage in current context\n`);
  return out;
}
export function snippet(text: string, file: string, n: number, around = 3): string {
  const l = text.split('\n'); const from = Math.max(1, n - around); const to = Math.min(l.length, n + around); const w = 4;
  return `${file}:${n}\n--------------------\n${Array.from({ length: to - from + 1 }, (_, i) => from + i).map((k) => `${String(k).padStart(w)} | ${k === n ? '>>>' : '   '} ${l[k - 1]}`).join('\n')}\n--------------------\n`;
}

const jsonList = (s: string): string[] | null => { if (!s.startsWith('[')) return null; try { const v = JSON.parse(s); return Array.isArray(v) && v.every((x) => typeof x === 'string') ? v : null; } catch { return null; } };
const subst = (s: string, env: Record<string, string>) => s.replace(/\\\$/g, '\u0000').replace(/\$\{(\w+)(?::([-+])([^}]*))?\}|\$(\w+)/g, (_m, a, op, d, b) => { const v = env[a ?? b]; if (op === '+') return v ? d : ''; return v || (op === '-' ? d : '') || ''; }).replace(/\u0000/g, '$');
const words = (s: string) => (s.match(/(?:"(?:\\.|[^"\\])*"|'[^']*'|\\.|[^\s"'])+/g) ?? []).map((w) => w.replace(/\\(\s)/g, '$1').replace(/"((?:\\.|[^"\\])*)"|'([^']*)'/g, (_m, a, b) => a ?? b));
const pairs = (s: string): [string, string][] => { const w = words(s); if (!w[0]?.includes('=')) return [[w[0], s.slice(s.indexOf(w[0]) + w[0].length).trim()]]; return w.map((x) => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)] as [string, string]; }); };
const secs = (s: string) => { let t = 0; for (const m of s.matchAll(/([\d.]+)(ms|s|m|h)/g)) t += +m[1] * ({ ms: 1, s: 1000, m: 60000, h: 3600000 }[m[2]] ?? 0); return t; };

export function ignored(list: string): (p: string) => boolean {
  const rules = list.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => { const no = l.startsWith('!'); const p = (no ? l.slice(1) : l).replace(/^\.?\//, '').replace(/\/$/, ''); const re = p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\/?/g, '\u0001').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]').replace(/\u0001/g, '(?:.*/)?'); return { no, re: new RegExp(`^${re}(?:/.*)?$`) }; });
  return (p) => { let out = false; for (const r of rules) if (r.re.test(p)) out = !r.no; return out; };
}

/** What a file would roughly weigh in the real image. */
const weight = (path: string, text: string) => (text === '\u007fELF' ? 2.4e6 : text.startsWith('#!sim') ? 7.6e6 : /node_modules\/[^/]+\/package\.json$/.test(path) ? ({ express: 4.1e6, vite: 38e6 }[path.split('/').slice(-2)[0]] ?? 2.6e6) : /site-packages\/\w+\/__init__/.test(path) ? 3.2e6 : /apt\/lists/.test(path) ? 21e6 : /apk\/APKINDEX/.test(path) ? 2.7e6 : Math.max(4096, Math.ceil(text.length / 4096) * 4096));

interface Stage { name: string; steps: Step[]; from: Step; index: number; }
interface Done { files: Files; config: Config; key: string; history: History[]; layers: string[]; added: number; base?: Image; env: Record<string, string>; args: Record<string, string>; }

export async function build(engine: Engine, o: BuildOptions): Promise<Result> {
  const t0 = engine.clock.now(); const text = o.dockerfile; const steps = parseDockerfile(text, o.file);
  for (const t of o.tags) { const b = badRef(t); if (b) throw new BuildTrouble(`ERROR: failed to build: invalid tag "${t}": ${b}\n`); }
  const globals: Record<string, string> = {}; const stages: Stage[] = []; const warnings: Warn[] = [];
  for (const s of steps) {
    if (s.op === 'FROM') { const as = s.args.match(/\s+as\s+(\S+)\s*$/i); if (as && /\sas\s/.test(s.args) && /^[A-Z]/.test(s.raw)) warnings.push({ rule: 'FromAsCasing', text: "'as' and 'FROM' keywords' casing do not match", line: s.n }); stages.push({ name: as?.[1] ?? '', steps: [], from: s, index: stages.length }); } else if (!stages.length) { for (const [k, v] of pairs(s.args.includes('=') ? s.args : `${s.args}=`)) globals[k] = o.args[k] ?? v; } else stages[stages.length - 1].steps.push(s);
  }
  lint(steps, warnings);
  const last = o.target ? stages.find((s) => s.name === o.target || String(s.index) === o.target) : stages[stages.length - 1];
  if (!last) throw new BuildTrouble(`ERROR: failed to build: failed to solve: target stage "${o.target}" could not be found\n`);
  const find = (n: string, before: number) => stages.find((s) => s.index < before && (s.name === n || String(s.index) === n));
  const other = o.contexts ?? {}; const shared = (n: string | undefined) => (n !== undefined && other[n] instanceof Files ? (other[n] as Files) : null); const real = (n: string) => (typeof other[n] === 'string' ? (other[n] as string) : n);
  const baseName = (s: Stage) => real(subst(s.from.args.replace(/--platform=\S+\s*/, '').replace(/\s+as\s+\S+\s*$/i, ''), globals).trim());
  const need = new Set<Stage>(); const visit = (s: Stage) => { if (need.has(s)) return; const b = find(baseName(s), s.index); if (b) visit(b); for (const x of s.steps) { const m = x.args.match(/--(?:from|mount=\S*from)=(\S+?)(?:[,\s]|$)/); const d = m && !(m[1] in other) && find(m[1], s.index); if (d) visit(d); } need.add(s); }; visit(last);
  const order = stages.filter((s) => need.has(s));

  // What the learner sees while it runs.
  const rows: { text: string; t: number; state: 'run' | 'done' | 'cached' | 'error'; sub?: string; out?: string; told?: boolean }[] = []; o.each?.('#0 building with "default" instance using docker driver\n\n');
  const total = () => rows.length;
  const draw = (state = '') => {
    if (o.each) { for (const [i, r] of rows.entries()) { if (r.state === 'run' || r.told) continue; r.told = true; const n = `#${i + 1}`; const say = (r.out ?? r.sub ?? '').split('\n').filter(Boolean); o.each(`${n} ${r.text}\n${say.map((x) => `${n} ${r.out ? `${(r.t * 0.9).toFixed(3)} ${x}` : `${x} done`}\n`).join('')}${n} ${r.state === 'cached' ? 'CACHED' : r.state === 'error' ? 'ERROR' : `DONE ${r.t.toFixed(1)}s`}\n\n`); } return; }
    const el = ((engine.clock.now() - t0) / 1000).toFixed(1); const W = Math.min(110, Math.max(36, Shell.cols));
    const line = (l: string, t: number) => { const s = `${t.toFixed(1)}s`; const room = W - s.length; return `${l.length > room - 1 ? l.slice(0, room - 1) : l.padEnd(room - 1)} ${s}`; };
    const head = `[+] Building ${el}s (${rows.filter((r) => r.state !== 'run').length}/${total()})${state}`;
    o.show(`${state ? `${head.padEnd(W - 14)}docker:default` : head}\n${rows.map((r) => line(` => ${r.state === 'cached' ? 'CACHED ' : r.state === 'error' ? 'ERROR ' : ''}${r.text}`, r.t) + (r.sub ? r.sub.split('\n').map((x) => `\n${line(` => => ${x}`, 0)}`).join('') : '')).join('\n')}\n`);
  };
  const row = async (label: string, ms: number, sub?: string) => { const r: (typeof rows)[number] = { text: label, t: 0, state: 'run', sub }; rows.push(r); draw(); await o.wait(ms); r.t = ms / 1000; r.state = 'done'; return r; };
  const die = (label: string, line: number, why: string, out = ''): never => { const r = rows[rows.length - 1]; if (r) r.state = 'error'; draw(); throw new BuildTrouble(`------\n > ${label}:\n${out}------\n${snippet(text, o.file, line)}ERROR: failed to build: failed to solve: ${why}\n`); };

  await row(`[internal] load build definition from ${o.file}`, 40, `transferring dockerfile: ${size3(text.length + 30)}`);
  const bases = new Map<string, Image>();
  for (const s of order) {
    const b = baseName(s); if (!b) die(`[internal] load build definition from ${o.file}`, s.from.n, 'base name (${}) should not be blank'); if (b === 'scratch' || find(b, s.index) || bases.has(b)) continue;
    const bad = badRef(b); const ref = parseRef(b); const label = `[internal] load metadata for ${ref.full}`; const had = engine.image(b);
    await row(label, had ? 20 : 500);
    if (bad) die(label, s.from.n, `failed to parse stage name "${b}": ${bad}`);
    const got = had && !o.pull ? { image: had } : await engine.find(ref);
    if (typeof got === 'string') die(label, s.from.n, `${b}: failed to resolve source metadata for ${ref.full}: ${ref.host === 'docker.io' && /denied/.test(got) ? 'pull access denied, repository does not exist or may require authorization: server message: insufficient_scope: authorization failed' : got.replace(/^.*?: (?=.*not found$)/, '')}`); else { bases.set(b, got.image); if (!had && ref.host === 'docker.io') engine.onEvent({ send: ['hub', 'images'], label: ref.short, color: 'blue', shape: 'box' }); }
  }
  const rule = ignored(o.context?.read('/.dockerignore') ?? ''); const ctx = new Files();
  await row('[internal] load .dockerignore', 20, `transferring context: ${size3((o.context?.read('/.dockerignore') ?? '').length + 2)}`);
  let sent = 0; if (o.context) for (const p of o.context.walk('/')) if (!rule(p.slice(1))) { ctx.write(p, o.context.read(p)!); sent += o.context.read(p)!.length; }
  if (o.context) for (const p of dirs(o.context)) if (!rule(p.slice(1))) ctx.mkdir(p);
  const usesCtx = order.some((s) => s.steps.some((x) => (x.op === 'COPY' || x.op === 'ADD') && !/--from=/.test(x.args) && !x.here));

  const named = Object.entries(other).filter(([k]) => order.some((s) => s.steps.some((x) => new RegExp(`(--from=|[=,]from=)${k}(?=[\\s,]|$)`).test(x.args)))); for (const [k, v] of named) if (v instanceof Files) await row(`[context ${k}] load .dockerignore`, 10, `transferring ${k}: 2B`);
  const done = new Map<Stage, Done>(); const report: Result['steps'] = [];
  let first = true;
  for (const s of order) {
    const b = baseName(s); const up = find(b, s.index); const im = bases.get(b);
    const layered = s.steps.filter((x) => ['RUN', 'COPY', 'ADD', 'WORKDIR'].includes(x.op)); const n = layered.length + (b === 'scratch' ? 0 : 1); let k = 0;
    const tag = order.length > 1 ? `${s.name || `stage-${s.index}`} ` : '';
    const label = (x: string) => `[${tag}${++k}/${n}] ${x}`;
    let d: Done;
    if (up) { const u = done.get(up)!; d = { ...u, files: u.files, config: structuredClone(u.config), history: [...u.history], layers: [...u.layers], env: { ...u.env }, args: {} }; k++; } else if (b === 'scratch') d = { files: new Files(), config: blank(), key: 'scratch', history: [], layers: [], added: 0, env: {}, args: {} };
    else {
      const env: Record<string, string> = {}; for (const e of im!.config.env) { const i = e.indexOf('='); env[e.slice(0, i)] = e.slice(i + 1); }
      d = { files: im!.files, config: structuredClone(im!.config), key: im!.id, history: [...im!.history], layers: [...im!.layers], added: 0, base: im, env, args: {} };
      await row(label(`FROM ${parseRef(b).full}`), engine.image(b) ? 20 : 900);
    }
    if (first && usesCtx) { await row('[internal] load build context', 30, `transferring context: ${size3(sent + 60)}`); first = false; }
    while (named.length) { const [k, v] = named.shift()!; if (v instanceof Files) await row(`[context ${k}] load from client`, 20, `transferring ${k}: ${size3(v.walk('/').reduce((n2, f) => n2 + v.read(f)!.length + 30, 0))}`); }
    let broken = !!o.noCache;
    const vars = () => ({ ...d.args, ...d.env });
    const note = (by: string, bytes = 0, layer?: string) => { d.history.push({ by, size: bytes, at: engine.clock.now(), comment: 'buildkit.dockerfile.v0', layer }); };
    /** Runs a step that makes a layer, or takes it from the cache. */
    const layer = async (x: Step, by: string, inputs: string, work: (say: (t: string) => void) => Promise<Files> | Files, ms: number) => {
      const key = digest(`${d.key}|${by}|${inputs}`); const old = engine.cache.get(key); const lab = label(subst(x.raw, x.op === 'RUN' ? {} : vars()).replace(/^(\w+)/, (w) => w.toUpperCase()));
      if (old && !broken) { rows.push({ text: lab, t: 0, state: 'cached' }); draw(); report.push({ text: x.raw, cached: true }); d.files = old.files; d.key = key; d.added += old.size; d.layers.push(old.layer); note(by, old.size, old.layer); return; }
      broken = true; const r: (typeof rows)[number] = { text: lab, t: 0, state: 'run' }; rows.push(r); draw();
      const start = engine.clock.now(); let out = '';
      const files = await work((t) => { out += t; const l = out.trimEnd().split('\n').slice(-4); r.sub = l.map((q) => `# ${q}`).join('\n'); draw(); });
      await o.wait(ms); r.sub = undefined; r.out = out; r.t = Math.max(ms, engine.clock.now() - start) / 1000; r.state = 'done';
      let bytes = 0; for (const p of files.walk('/')) { const v = files.read(p)!; if (d.files.read(p) !== v) bytes += weight(p, v); } if (!bytes) bytes = x.op === 'WORKDIR' ? 4096 : x.op === 'RUN' ? 4096 : 0;
      const id = digest(`${key}layer`); d.files = files; d.key = key; d.added += bytes; d.layers.push(id); engine.cache.set(key, { layer: id, files, size: bytes, out }); note(by, bytes, id); report.push({ text: x.raw, cached: false }); draw();
    };
    for (const x of s.steps) {
      if (!o.alive()) throw new BuildTrouble('ERROR: failed to build: failed to solve: Canceled: context canceled\n');
      const a = x.op === 'RUN' ? x.args : subst(x.args, vars());
      if (x.op === 'ARG') { for (const w of words(x.args)) { const i = w.indexOf('='); const name = i < 0 ? w : w.slice(0, i); const v = o.args[name] ?? (i < 0 ? globals[name] : subst(w.slice(i + 1), vars())); if (v !== undefined) d.args[name] = v; d.key = digest(`${d.key}|ARG ${name}=${v ?? ''}`); note(`ARG ${name}${v !== undefined ? `=${v}` : ''}`); } continue; }
      if (x.op === 'ENV') { for (const [name, v] of pairs(a)) { d.env[name] = v; d.config.env = [...d.config.env.filter((e) => !e.startsWith(`${name}=`)), `${name}=${v}`]; note(`ENV ${name}=${v}`); } d.key = digest(`${d.key}|ENV ${a}`); continue; }
      if (x.op === 'LABEL') { for (const [name, v] of pairs(a)) d.config.labels[name] = v; note(`LABEL ${a}`); d.key = digest(`${d.key}|LABEL ${a}`); continue; }
      if (x.op === 'WORKDIR') { const to = a.startsWith('/') ? join(a) : join(d.config.dir || '/', a); d.config.dir = to; await layer(x, `WORKDIR ${to}`, '', () => { if (d.files.isDir(to)) return d.files; const f = d.files.clone(); f.mkdir(to); return f; }, 30); continue; }
      if (x.op === 'USER') { d.config.user = a; note(`USER ${a}`); continue; }
      if (x.op === 'EXPOSE') { for (const p of words(a)) { const q = p.includes('/') ? p : `${p}/tcp`; if (!d.config.ports.includes(q)) d.config.ports.push(q); note(`EXPOSE ${q}`); } continue; }
      if (x.op === 'VOLUME') { const l = jsonList(a) ?? words(a); d.config.volumes = [...new Set([...d.config.volumes, ...l])]; note(`VOLUME [${l.join(' ')}]`); continue; }
      if (x.op === 'STOPSIGNAL') { d.config.stop = a; note(`STOPSIGNAL ${a}`); continue; }
      if (x.op === 'SHELL') { d.config.shell = jsonList(a) ?? undefined; note(`SHELL ${a}`); continue; }
      if (x.op === 'CMD' || x.op === 'ENTRYPOINT') { const l = jsonList(x.args); if (x.args.startsWith('[') && !l) die(`[internal] load build definition from ${o.file}`, x.n, `dockerfile parse error on line ${x.n}: unknown instruction in JSON form`); const v = l ?? [...(d.config.shell ?? ['/bin/sh', '-c']), x.args]; if (x.op === 'CMD') d.config.cmd = v; else { d.config.entry = v; if (im?.config.cmd.length && d.config.cmd === im.config.cmd) d.config.cmd = []; if (!s.steps.some((q) => q.op === 'CMD')) d.config.cmd = []; } note(`${x.op} [${v.map((q) => JSON.stringify(q)).join(' ')}]`); continue; }
      if (x.op === 'HEALTHCHECK') { d.config.health = health(a); note(`HEALTHCHECK ${a}`); continue; }
      if (x.op === 'MAINTAINER' || x.op === 'ONBUILD') { note(`${x.op} ${a}`); continue; }
      if (x.op === 'RUN') {
        const mounts = [...x.args.matchAll(/--mount=(\S+)/g)].map((m) => Object.fromEntries(m[1].split(',').map((q) => { const i = q.indexOf('='); return i < 0 ? [q, 'true'] : [q.slice(0, i), q.slice(i + 1).replace(/^"|"$/g, '')]; })) as Record<string, string>);
        const cmd = x.here ?? x.args.replace(/--(mount|network|security)=\S+\s*/g, ''); const l = jsonList(cmd); const shell = d.config.shell ?? ['/bin/sh', '-c']; const argv = l ?? [...shell, cmd];
        const used = Object.entries(d.args).filter(([, v]) => v !== undefined); const by = `RUN ${used.length ? `|${used.length} ${used.map(([p, v]) => `${p}=${v}`).join(' ')} ` : ''}${l ? l.join(' ') : `${shell.join(' ')} ${cmd.trim()}`} # buildkit`;
        const bound = mounts.filter((m) => m.type === 'bind').map((m) => sum(shared(m.from) ?? (m.from ? done.get(find(m.from, s.index)!)?.files ?? new Files() : ctx), m.source ?? '/')).join() + (mounts.length ? JSON.stringify(mounts) : '');
        await layer(x, by, bound, async (say) => {
          const image: Image = { id: d.key, digest: '', tags: [], config: { ...d.config, env: [...d.config.env], volumes: [] }, history: [], layers: [], files: d.files, disk: 0, content: 0, created: 0, arch: 'amd64' };
          const box = new Box(engine, { image, ref: '', cmd: argv, entry: [], env: { ...d.args, ...d.env }, labels: {}, nets: [], mounts: [], publish: [], policy: { name: 'no', max: 0 }, capDrop: [], capAdd: [], security: [], memory: 0, cpus: 0, pids: 0, extraHosts: {} } satisfies Spec);
          const abs = (x2: string) => (x2.startsWith('/') ? join(x2) : join(d.config.dir || '/', x2));
          for (const m of mounts) {
            const at = m.target ?? m.dst ?? m.destination ?? (m.type === 'secret' ? `/run/secrets/${m.id}` : '/');
            if (m.type === 'cache') { const id = `cache:${m.id ?? at}`; let c = engine.cache.get(id); if (!c) { c = { layer: '', files: new Files({ '/': '' }), size: 0, out: '' }; engine.cache.set(id, c); } box.fs.mounts.push({ at: abs(at), to: c.files, from: '/', ro: false }); }
            if (m.type === 'secret') { const v = o.secrets[m.id]; if (v === undefined) { if (m.required === 'true') die(rows[rows.length - 1].text, x.n, `secret ${m.id}: not found`); continue; } if (m.env) box.config.env.push(`${m.env}=${v}`); if (!m.env || m.target || m.dst) box.fs.mounts.push({ at, to: new Files({ '/s': v }), from: '/s', ro: true }); }
            if (m.type === 'bind') { const from = shared(m.from) ?? (m.from ? done.get(find(m.from, s.index)!)?.files ?? new Files() : ctx); box.fs.mounts.push({ at: abs(at), to: from, from: join(m.source ?? m.src ?? '/'), ro: true }); }
            if (m.type === 'tmpfs') box.fs.mounts.push({ at, to: new Files({ '/': '' }), from: '/', ro: false });
          }
          let out = ''; let code: number;
          try { const p = launch(box, { argv, out: (t) => { out += t; say(t); } }); code = await engine.front(p.done).then(() => p.done); } catch (e) { out += e instanceof Trouble ? e.message : String(e); code = 127; }
          if (code) die(rows[rows.length - 1].text, x.n, `process "${argv.join(' ')}" did not complete successfully: exit code: ${code}`, `${out.trimEnd().split('\n').slice(-10).map((q) => `0.142 ${q}`).join('\n')}\n`.replace(/^0\.142 \n$/, ''));
          return box.fs.flat();
        }, 120);
        continue;
      }
      // COPY and ADD
      const opts = [...a.matchAll(/(?:^|\s)--(\w+)(?:=(\S+))?/g)]; const opt = (n2: string) => opts.find((m) => m[1] === n2)?.[2]; const rest = a.replace(/(?:^|\s)--\w+(?:=\S+)?/g, ' ').trim(); const list = jsonList(rest) ?? words(rest);
      const lab = () => rows[rows.length - 1]?.text ?? '';
      const from = opt('from') && real(opt('from')!); let src: Files = ctx; const near = shared(from);
      if (near) src = near; else if (from) { const st = find(from, s.index); if (st) src = done.get(st)!.files; else { const g = engine.image(from) ?? (await engine.find(parseRef(from))); if (typeof g === 'string') { rows.push({ text: `[internal] load metadata for ${parseRef(from).full}`, t: 0, state: 'error' }); die(lab(), x.n, `${from}: ${g}`); } else src = 'image' in g ? g.image.files : g.files; } }
      if (x.here !== undefined) { const to = list[list.length - 1]; await layer(x, `COPY ${rest} # buildkit`, x.here, () => { const f = d.files.clone(); f.write(at(to), x.here!); return f; }, 30); continue; }
      if (list.length < 2) die(`[internal] load build definition from ${o.file}`, x.n, `dockerfile parse error on line ${x.n}: ${x.op} requires at least two arguments, but only one was provided. Destination could not be determined`);
      const to = list.pop()!; const target = at(to); function at(p: string) { return p.startsWith('/') ? join(p) : join(d.config.dir || '/', p); }
      const hits: string[] = [];
      for (const w of list) { const p = join(w); if (/[*?]/.test(w)) { const re = new RegExp(`^${p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]')}$`); const dir = join(p, '..'); const m = src.list(dir).map((q) => join(dir, q)).filter((q) => re.test(q)); hits.push(...m); if (!m.length && list.length === 1) { rows.push({ text: label(x.raw), t: 0, state: 'error' }); die(lab(), x.n, `lstat ${p}: no such file or directory`); } } else if (src.has(p)) hits.push(p); else { rows.push({ text: label(x.raw), t: 0, state: 'error' }); const hid = !from && o.context?.has(p); const m = `failed to compute cache key: failed to calculate checksum of ref ${digest(d.key).slice(0, 25)}::${digest(p).slice(0, 25)}: "${p}": not found`; if (hid) warnings.push({ rule: 'CopyIgnoredFile', text: `Attempting to Copy file "${w}" that is excluded by .dockerignore`, line: x.n }); die(lab(), x.n, m); } }
      const many = hits.length > 1 || /\/$/.test(to) || to === '.' || to.endsWith('/.') || d.files.isDir(target);
      await layer(x, `${x.op} ${from ? '' : ''}${list.join(' ')} ${to} # buildkit`, `${opt('chown') ?? ''}${hits.map((h) => sum(src, h)).join('|')}`, () => {
        const f = d.files.clone(); const made: string[] = [];
        for (const h of hits) { if (src.isFile(h)) { const t = many ? join(target, h.split('/').pop()!) : target; f.write(t, src.read(h)!); made.push(t); } else { copyInto(src, h, f, target); made.push(...src.walk(h).map((q) => join(target, q.slice(h === '/' ? 0 : h.length)))); } }
        const who = opt('chown'); if (who) { const u = who.split(':')[0]; const pw = (f.read('/etc/passwd') ?? '').split('\n').map((l) => l.split(':')); const name = pw.find((l) => l[0] === u || l[2] === u)?.[0] ?? u; if (!pw.some((l) => l[0] === u) && !/^\d+$/.test(u)) die(lab(), x.n, `unable to convert uid/gid chown string to host mapping: can't find uid for user ${u}: no such user: ${u}`); for (const m of made) f.chown(m, name); if (hits.some((h) => !src.isFile(h)) && !d.files.isDir(target)) f.chown(target, name); }
        return f;
      }, 30);
    }
    done.set(s, d);
  }
  const d = done.get(last)!; for (const [k, v] of Object.entries(o.labels ?? {})) d.config.labels[k] = v;
  const ex = await row('exporting to image', 90, 'exporting layers'); const id = digest(`${d.key}|${JSON.stringify(d.config)}`);
  ex.sub = `exporting layers\nexporting manifest sha256:${digest(`${id}m`)}\nexporting config sha256:${digest(`${id}c`)}\nexporting manifest list sha256:${id}${o.tags.map((t) => `\nnaming to ${parseRef(t).full}`).join('')}\nunpacking to ${parseRef(o.tags[0] ?? 'image').full}`; if (!o.tags.length) ex.sub = ex.sub.split('\n').slice(0, 4).join('\n');
  draw(' FINISHED');
  const image: Image = { id, digest: `sha256:${id}`, tags: [], arch: 'amd64', disk: Math.round((d.base?.disk ?? 0) + d.added * 1.32), content: Math.round((d.base?.content ?? 0) + d.added * 0.34 + (d.base ? 0 : 900)), created: engine.clock.now(), layers: d.layers, config: d.config, history: d.history, files: d.files, built: true };
  const kept = engine.addImage(image); for (const t of o.tags) engine.addImage(kept, parseRef(t).short);
  engine.tell('image', 'tag', `sha256:${id}`, o.tags[0] ?? '');
  return { image: kept, warnings, steps: report };
}
const dirs = (f: Files) => { const out: string[] = []; const go = (p: string) => { for (const n of f.list(p)) if (n.endsWith('/')) { const q = join(p, n); out.push(q); go(q); } }; go('/'); return out; };
const blank = (): Config => ({ env: ['PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'], cmd: [], entry: [], dir: '/', user: '', ports: [], volumes: [], stop: '', labels: {} });
const sum = (f: Files, p: string) => digest(f.walk(p).map((q) => `${q}=${f.read(q)}`).join('\n'));
export function health(a: string): Health | undefined {
  if (/^none$/i.test(a.trim())) return undefined;
  const o = (n: string) => a.match(new RegExp(`--${n}=(\\S+)`))?.[1]; const cmd = a.replace(/--[\w-]+=\S+\s*/g, '').replace(/^CMD\s+/i, '').trim(); const l = jsonList(cmd);
  return { test: l ? ['CMD', ...l] : ['CMD-SHELL', cmd], interval: secs(o('interval') ?? '30s'), timeout: secs(o('timeout') ?? '30s'), retries: +(o('retries') ?? 3), start: secs(o('start-period') ?? '0s') };
}
export { secs };

export function lint(steps: Step[], w: Warn[]) {
  const stages: { name: string; steps: Step[]; from: Step }[] = []; for (const s of steps) if (s.op === 'FROM') stages.push({ name: s.args.match(/\s+as\s+(\S+)\s*$/i)?.[1] ?? '', steps: [], from: s }); else stages[stages.length - 1]?.steps.push(s);
  for (const s of steps) {
    if (s.op === 'MAINTAINER') w.push({ rule: 'MaintainerDeprecated', text: 'Maintainer instruction is deprecated in favor of using label', line: s.n });
    if (s.op === 'ENV' && !words(s.args)[0]?.includes('=')) w.push({ rule: 'LegacyKeyValueFormat', text: '"ENV key=value" should be used instead of legacy "ENV key value" format', line: s.n });
    if ((s.op === 'CMD' || s.op === 'ENTRYPOINT') && !jsonList(s.args)) w.push({ rule: 'JSONArgsRecommended', text: `JSON arguments recommended for ${s.op} to prevent unintended behavior related to OS signals`, line: s.n });
    if ((s.op === 'ENV' || s.op === 'ARG') && /(?:^|\s)\w*(PASSWORD|SECRET|TOKEN|APIKEY|API_KEY|CREDENTIAL)\w*(?=[=\s]|$)/i.test(s.args)) { const k = s.args.match(/\w*(?:PASSWORD|SECRET|TOKEN|APIKEY|API_KEY|CREDENTIAL)\w*/i)![0]; w.push({ rule: 'SecretsUsedInArgOrEnv', text: `Do not use ARG or ENV instructions for sensitive data (${s.op} "${k}")`, line: s.n }); }
    if (s.op === 'WORKDIR' && !s.args.startsWith('/') && !s.args.startsWith('$') && !steps.some((q) => q.op === 'WORKDIR' && q.n < s.n)) w.push({ rule: 'WorkdirRelativePath', text: `Relative workdir "${s.args}" can have unexpected results if the base image changes`, line: s.n });
    if (/^[a-z]/.test(s.raw) && steps.some((q) => /^[A-Z]/.test(q.raw))) w.push({ rule: 'ConsistentInstructionCasing', text: `Command '${s.raw.split(' ')[0]}' should match the case of the command majority (uppercase)`, line: s.n });
  }
  const seen = new Set<string>(); for (const s of stages) { if (s.name && s.name !== s.name.toLowerCase()) w.push({ rule: 'StageNameCasing', text: `Stage name '${s.name}' should be lowercase`, line: s.from.n }); if (s.name && seen.has(s.name)) w.push({ rule: 'DuplicateStageName', text: `Duplicate stage name "${s.name}", stage names should be unique`, line: s.from.n }); seen.add(s.name); }
  for (const st of stages) for (const op of ['CMD', 'ENTRYPOINT']) { const l = st.steps.filter((s) => s.op === op); for (const s of l.slice(0, -1)) w.push({ rule: 'MultipleInstructionsDisallowed', text: `Multiple ${op} instructions should not be used in the same stage because only the last one will be used`, line: s.n }); }
  w.sort((a, b) => a.line - b.line);
}
