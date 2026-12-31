// `docker compose`: starts, changes and removes a whole project from its file.
// Order of steps and wording were copied from Docker Compose 5.8.

import { Files, join } from '../core/files';
import type { Ctx } from '../core/shell';
import { parse, Usage, type Spec as Flags } from './args';
import { build, BuildTrouble, ignored } from './build';
import { envList, execIn, fetchImage, follow, policy, portSpec, portText, rows, usage as memUse } from './cli';
import { canon, ComposeTrouble, deps, emit, hash, limits, load, netName, order, split, span, UNSIMULATED, volName, type Project, type Service } from './composefile';
import type { Box, Engine, Mount, Spec } from './engine';
import { launch } from './programs';
import { ago, cut, freshId, mem, parseRef, quoteCmd, size3, stamp, table, Trouble } from './util';

const L = 'com.docker.compose.';
const DONE = new Set(['Created', 'Started', 'Running', 'Healthy', 'Removed', 'Stopped', 'Recreated', 'Built', 'Pulled', 'Exited', 'Killed', 'Restarted', 'Skipped', 'Paused', 'Unpaused', 'Pushed', 'Copied']);

/** The block of lines that Compose keeps redrawing while it works. */
class Board {
  private l = new Map<string, { state: string; from: number; to: number; note?: string }>(); private frames = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏'; private n = 0;
  constructor(private c: Ctx, private title: string, private plain: boolean) {}
  async step(id: string, state: string, ms = 0, note?: string) {
    const now = this.c.sh.clock.now(); const x = this.l.get(id) ?? { state, from: now, to: now }; x.state = state; x.to = now; x.note = note; this.l.set(id, x);
    if (this.plain) this.c.err(` ${id} ${state} ${note ?? ''}\n`); else this.draw();
    if (ms) await this.c.sleep(ms);
  }
  private draw() {
    const all = [...this.l]; const good = all.filter(([, x]) => DONE.has(x.state)).length; const w = Math.max(...all.map(([id, x]) => id.length + x.state.length + 1), 34); this.n++;
    this.c.live(`[+] ${this.title} ${good}/${all.length}\n${all.map(([id, x]) => { const t = `${id} ${x.state}`; return ` ${x.state === 'Error' ? '✘' : DONE.has(x.state) ? '✔' : this.frames[this.n % 10]} ${t}${' '.repeat(w - t.length + 3)}${((x.to - x.from) / 1000).toFixed(1)}s\n`; }).join('')}`);
  }
}

interface Top { p: Project; plain: boolean; open: (aim?: string[]) => Project; }
const lab = (b: Box, k: string) => b.spec.labels[L + k] ?? '';
const boxes = (e: Engine, project: string, svc?: string, once = false) => e.boxes.filter((b) => lab(b, 'project') === project && (!svc || lab(b, 'service') === svc) && (once || lab(b, 'oneoff') !== 'True')).sort((a, b) => +lab(a, 'container-number') - +lab(b, 'container-number'));
const short = (b: Box) => (b.spec.name && !lab(b, 'named') ? b.name.slice(lab(b, 'project').length + 1) : b.name);
const boxName = (p: Project, s: Service, n: number) => (s.raw.container_name ? String(s.raw.container_name) : `${p.name}-${s.name}-${n}`);
const warn = (c: Ctx, p: Project) => { for (const w of p.warnings) c.err(`WARN[0000] ${w} \n`); };

/** Where the files behind a secret or config are kept for a container to see. */
function inlined(p: Project, e: Engine, kind: 'secrets' | 'configs', k: string): string {
  const x = p[kind][k] ?? {}; if (x.external) throw new ComposeTrouble(`unsupported external ${kind.slice(0, -1)} ${k}`); if (x.file) { const f = join(p.dir, String(x.file)); if (!e.fs.isFile(f)) throw new Trouble(`invalid mount config for type "bind": bind source path does not exist: ${f}`, 1); return f; }
  const at = `/run/compose/${p.name}/${kind}/${k}`; const v = x.environment ? p.vars[String(x.environment)] : x.content; if (v === undefined) throw new ComposeTrouble(`environment variable "${x.environment}" required by ${kind.slice(0, -1)} "${k}" is not set`); e.fs.write(at, String(v)); return at;
}
function spec(p: Project, s: Service, n: number, e: Engine, extra: Partial<Spec> = {}, once = false): Spec {
  const r = s.raw; const image = e.image(s.image); if (!image) throw new Trouble(`No such image: ${parseRef(s.image).short}`, 1); const lim = limits(s);
  const mounts: Mount[] = s.mounts.map((m) => { if (m.type === 'bind' && !e.fs.has(m.src)) e.fs.mkdir(m.src); return { type: m.type, name: m.type === 'volume' && m.src ? volName(p, m.src) : '', src: m.type === 'bind' ? m.src : '', dst: m.dst, ro: m.ro }; });
  for (const [kind, l] of [['secrets', s.secrets], ['configs', s.configs]] as const) for (const x of l) mounts.push({ type: 'bind', name: '', src: inlined(p, e, kind, x.src), dst: x.dst, ro: true });
  const mode = s.mode; let nets: Spec['nets'] = s.nets.map((x) => ({ name: netName(p, x.key), aliases: once ? x.aliases : [s.name, ...x.aliases], ip: x.ip }));
  if (mode?.startsWith('service:')) { const o = boxes(e, p.name, mode.slice(8))[0]; nets = [{ name: `container:${o?.name}`, aliases: [] }]; } else if (mode) nets = [{ name: mode, aliases: [] }];
  const hosts: Record<string, string> = {}; for (const h of Array.isArray(r.extra_hosts) ? r.extra_hosts.map(String) : Object.entries(r.extra_hosts ?? {}).map(([k, v]) => `${k}=${v}`)) { const m = h.match(/^([^:=]+)[:=](.*)$/); if (m) hosts[m[1]] = m[2] === 'host-gateway' ? '172.17.0.1' : m[2]; }
  return {
    image, ref: s.image, name: boxName(p, s, n), cmd: s.command, entry: s.entry, env: { ...s.env }, dir: r.working_dir, user: r.user === undefined ? undefined : String(r.user), hostname: r.hostname, nets, mounts,
    publish: s.ports.map((x) => { const [a, b] = x.host.split('-').map(Number); return { ip: x.ip, host: a || 0, port: x.port, proto: x.proto, ...(b ? { most: b } : {}) }; }), expose: (r.expose ?? []).map((x: unknown) => (String(x).includes('/') ? String(x) : `${x}/tcp`)),
    policy: r.restart ? policy(String(r.restart)) : r.deploy?.restart_policy ? policy({ none: 'no', any: 'always', 'on-failure': 'on-failure' }[String(r.deploy.restart_policy.condition ?? 'any')]) : { name: 'no', max: 0 }, tty: !!r.tty, interactive: !!r.stdin_open, init: !!r.init, readonly: !!r.read_only, capAdd: r.cap_add ?? [], capDrop: r.cap_drop ?? [], privileged: !!r.privileged, security: r.security_opt ?? [],
    ...lim, health: s.health, stop: r.stop_signal, stopTimeout: r.stop_grace_period ? Math.round(span(r.stop_grace_period) / 1000) : undefined, extraHosts: hosts, logDriver: r.logging?.driver, logOpts: r.logging?.options, part: `${p.name}/${s.name}`,
    labels: { ...s.labels, [`${L}project`]: p.name, [`${L}service`]: s.name, [`${L}container-number`]: String(n), [`${L}config-hash`]: hash(s), [`${L}oneoff`]: once ? 'True' : 'False', [`${L}project.config_files`]: p.files.join(','), [`${L}project.working_dir`]: p.dir, [`${L}depends_on`]: Object.entries(s.needs).map(([d, c]) => `${d}:${c.condition}:${c.restart}`).join(','), ...(r.container_name ? { [`${L}named`]: '1' } : {}) }, ...extra,
  };
}

async function buildOne(p: Project, s: Service, c: Ctx, e: Engine, b: Board, o: { noCache?: boolean; pull?: boolean; args?: Record<string, string>; quiet?: boolean } = {}) {
  const x = s.build!; if (!e.fs.isDir(x.context)) throw new ComposeTrouble(`unable to prepare context: path "${x.context}" not found`);
  const file = x.dockerfile.startsWith('/') ? x.dockerfile : join(x.context, x.dockerfile); const text = x.inline ?? e.fs.read(file);
  await b.step(`Image ${s.image}`, 'Building');
  if (text === undefined) { await b.step(`Image ${s.image}`, 'Error'); throw new ComposeTrouble(`target ${s.name}: failed to solve: failed to read dockerfile: open ${x.dockerfile}: no such file or directory`); }
  const ctx = new Files(); for (const f of e.fs.walk(x.context)) ctx.write(x.context === '/' ? f : f.slice(x.context.length), e.fs.read(f)!);
  const secrets: Record<string, string> = {}; for (const k of x.secrets) secrets[k] = e.fs.read(inlined(p, e, 'secrets', k)) ?? '';
  try { await build(e, { context: ctx, dockerfile: text, file: x.dockerfile.split('/').pop()!, tags: [s.image], args: { ...x.args, ...o.args }, target: x.target, noCache: o.noCache, pull: o.pull, secrets, labels: { [`${L}project`]: p.name, [`${L}service`]: s.name }, show: (t) => { if (!o.quiet) c.live(t); }, wait: (ms) => c.sleep(ms), alive: () => !c.sh.stopped }); } catch (y) { if (y instanceof BuildTrouble) throw new ComposeTrouble(`target ${s.name}: ${y.message.replace(/^ERROR: failed to build: /, '')}`.trimEnd()); throw y; }
  if (!o.quiet) c.out('');
  await b.step(`Image ${s.image}`, 'Built');
}

interface UpOptions { build?: boolean; noBuild?: boolean; force?: boolean; keep?: boolean; noDeps?: boolean; scale?: Record<string, number>; orphans?: boolean; noStart?: boolean; pull?: string; wait?: boolean; onCreated?: (l: Box[]) => void; }
/** Brings the wanted services to what the file says. */
async function bring(t: Top, c: Ctx, e: Engine, some: string[], o: UpOptions, board: Board): Promise<Box[]> {
  const { p } = t; const list = some.length ? (o.noDeps ? some : order(p, some)) : order(p);
  for (const n of list) { const no = UNSIMULATED.find((k) => p.services[n].raw[k] !== undefined); if (no) throw new ComposeTrouble(`This practice page doesn't simulate ${no} (services.${n}). Try it on a real Docker.`); }
  if (!o.orphans) { const lost = e.boxes.filter((b) => lab(b, 'project') === p.name && (lab(b, 'oneoff') === 'True' || (!p.services[lab(b, 'service')] && !p.off.includes(lab(b, 'service'))))); if (lost.length) c.err(`WARN[0000] Found orphan containers ([${lost.map((b) => b.name).join(' ')}]) for this project. If you removed or renamed this service in your compose file, you can run this command with the --remove-orphans flag to clean it up. \n`); }
  // Images first: pull what is missing, build what has a Dockerfile.
  for (const n of list) {
    const s = p.services[n]; const have = e.image(s.image); const rule = o.pull ?? String(s.raw.pull_policy ?? 'missing');
    if (s.build && (o.build || !have || rule === 'build') && !o.noBuild) { await buildOne(p, s, c, e, board); continue; }
    if (s.build && !have) throw new ComposeTrouble(`no such image: ${s.image}`); if (s.build) continue;
    if (!have || rule === 'always') { if (!have && rule === 'never') throw new Trouble(`No such image: ${parseRef(s.image).short}`, 1); await board.step(`Image ${s.image}`, 'Pulling'); try { await fetchImage(s.image, { ...c, out: () => {}, err: () => {} }, e, { quiet: true, again: rule === 'always' }); } catch (x) { await board.step(`Image ${s.image}`, 'Error'); throw x; } await board.step(`Image ${s.image}`, 'Pulled'); }
  }
  for (const k of new Set(list.flatMap((n) => p.services[n].nets.map((x) => x.key)))) { const name = netName(p, k); const x = p.networks[k] ?? {}; if (e.net(name)) continue; if (x.external) throw new ComposeTrouble(`network ${name} declared as external, but could not be found`); await board.step(`Network ${name}`, 'Creating', 60); const sub = x.ipam?.config?.[0]?.subnet as string | undefined; e.network(name, { driver: x.driver ?? 'bridge', internal: !!x.internal, labels: { [`${L}project`]: p.name, [`${L}network`]: k }, ...(sub ? { base: sub.split('.').slice(0, 2).join('.'), subnet: sub } : {}) }); await board.step(`Network ${name}`, 'Created', 60); }
  for (const k of new Set(list.flatMap((n) => p.services[n].mounts.filter((m) => m.type === 'volume' && m.src).map((m) => m.src)))) { const name = volName(p, k); if (e.vols.some((v) => v.name === name)) continue; if (p.volumes[k]?.external) throw new ComposeTrouble(`external volume "${name}" not found`); await board.step(`Volume ${name}`, 'Creating'); e.volume(name, { [`${L}project`]: p.name, [`${L}volume`]: k }); await board.step(`Volume ${name}`, 'Created', 60); }
  const all: Box[] = []; const fresh = new Set<Box>();
  for (const n of list) {
    const s = p.services[n]; const want = o.scale?.[n] ?? s.copies; const now = boxes(e, p.name, n); const im = e.image(s.image); if (s.raw.container_name && want > 1) throw new ComposeTrouble(`WARNING: The "${n}" service is using the custom container name "${s.raw.container_name}". Docker requires each container to have a unique name. Remove the custom name to scale the service`);
    for (const b of now.slice(want)) { await board.step(`Container ${b.name}`, 'Stopping'); await e.stop(b); await board.step(`Container ${b.name}`, 'Stopped'); await board.step(`Container ${b.name}`, 'Removing'); e.remove(b, true); await board.step(`Container ${b.name}`, 'Removed'); }
    for (let i = 1; i <= want; i++) {
      const old = now.slice(0, want).find((b) => +lab(b, 'container-number') === i); let b = old;
      const changed = old && (lab(old, 'config-hash') !== hash(s) || old.spec.image !== im || o.force);
      if (old && changed && !o.keep) {
        await board.step(`Container ${old.name}`, 'Recreate'); const anon = old.spec.mounts.filter((m) => m.type === 'volume' && e.vols.find((v) => v.name === m.name)?.anon); if (old.running) await e.stop(old); e.remove(old, false);
        const sp = spec(p, s, i, e); for (const m of anon) { const same = sp.mounts.find((x) => x.dst === m.dst && x.type === 'volume'); if (same && !same.name) same.name = m.name; else if (!same) sp.mounts.push(m); } b = e.create(sp); await board.step(`Container ${b.name}`, 'Recreated', 120); fresh.add(b);
      } else if (!old) { const id = `Container ${boxName(p, s, i)}`; await board.step(id, 'Creating', 80); b = e.create(spec(p, s, i, e)); await board.step(id, 'Created', 80); fresh.add(b); } else if (old.running) await board.step(`Container ${old.name}`, 'Running');
      all.push(b!);
    }
  }
  if (o.orphans) for (const b of e.boxes.filter((x) => lab(x, 'project') === p.name && (lab(x, 'oneoff') === 'True' || !p.services[lab(x, 'service')]))) await gone(b, e, board, false);
  o.onCreated?.(all);
  if (!o.noStart) await starts(t, c, e, list, board, fresh, !!o.noDeps, !!o.wait);
  return all;
}
async function gone(b: Box, e: Engine, board: Board, vols: boolean, grace?: number) { const id = `Container ${b.name}`; await board.step(id, 'Stopping'); await hooks(b, 'pre_stop', e); await e.stop(b, grace); await board.step(id, 'Stopped', 40); await board.step(id, 'Removing'); e.remove(b, vols); await board.step(id, 'Removed', 40); }

const HOOKS = new WeakMap<Box, Service>();
/** Containers whose pre_start steps have all succeeded. */
const READY = new WeakSet<Box>();
/** Runs the commands a service wants just after its start or just before its stop. */
async function hooks(b: Box, kind: 'post_start' | 'pre_stop', e: Engine) { const s = HOOKS.get(b); if (!b.running) return; for (const h of s?.raw[kind] ?? []) { const argv = Array.isArray(h.command) ? h.command.map(String) : split(String(h.command)); const q = launch(b, { argv, out: () => {}, user: h.user === undefined ? undefined : String(h.user), cwd: h.working_dir, env: h.environment ? envList(Array.isArray(h.environment) ? h.environment.map(String) : Object.entries(h.environment).map(([k, v]) => `${k}=${v}`), {}) : undefined }); const code = await e.front(q.done).then(() => q.done); if (code) throw new ComposeTrouble(`${kind} hook exited with status ${code}`); } }

async function starts(t: Top, c: Ctx, e: Engine, list: string[], board: Board, fresh: Set<Box>, noDeps: boolean, wait: boolean) {
  const { p } = t;
  const until = async (ok: () => boolean) => { let n = 0; while (!ok() && !c.sh.stopped && n++ < 3000) await c.sleep(250); };
  const heal = async (n: string, cond: string, from: string) => {
    const l = boxes(e, p.name, n); for (const b of l) await board.step(`Container ${b.name}`, 'Waiting');
    for (const b of l) {
      const id = `Container ${b.name}`;
      if (cond === 'service_completed_successfully') { await until(() => !b.running && b.state !== 'restarting'); if (c.sh.stopped) return; if (b.code) { const m = `service "${n}" didn't complete successfully: exit ${b.code}`; await board.step(id, 'Error', 0, m); throw new ComposeTrouble(m); } await board.step(id, 'Exited'); continue; }
      if (!b.config.health) { await board.step(id, 'Error', 0, `container ${b.name} has no healthcheck configured`); throw new ComposeTrouble(`${from ? 'dependency failed to start: ' : ''}container ${b.name} has no healthcheck configured`); }
      await until(() => !b.running || b.health?.status !== 'starting'); if (c.sh.stopped) return;
      if (!b.running) { const m = `dependency failed to start: container ${b.name} exited (${b.code})`; await board.step(id, 'Error', 0, m); throw new ComposeTrouble(m); }
      if (b.health?.status === 'unhealthy') { const m = `dependency failed to start: container ${b.name} is unhealthy`; await board.step(id, 'Error', 0, m); throw new ComposeTrouble(m); } await board.step(id, 'Healthy');
    }
  };
  for (const n of list) {
    const s = p.services[n];
    if (!noDeps) for (const [d, x] of Object.entries(s.needs)) if (p.services[d] && x.condition !== 'service_started') { await heal(d, x.condition, n); if (c.sh.stopped) return; }
    const l = boxes(e, p.name, n);
    if (s.raw.pre_start && l.some((b) => !b.running && (fresh.has(b) || !READY.has(b)))) for (const h of s.raw.pre_start as Record<string, unknown>[]) {
      const id = `Container ${p.name}-${n}-pre_start-${(s.raw.pre_start as unknown[]).indexOf(h) + 1}`; const ref = h.image ? String(h.image) : s.image; await fetchImage(ref, { ...c, out: () => {}, err: () => {} }, e, { quiet: true }); await board.step(id, 'Starting');
      const sp = spec(p, { ...s, image: ref, ports: [], health: null }, 1, e, { name: id.slice(10), cmd: Array.isArray(h.command) ? h.command.map(String) : split(String(h.command ?? '')), entry: h.image ? undefined : [], user: h.user === undefined ? s.raw.user && String(s.raw.user) : String(h.user), policy: { name: 'no', max: 0 }, health: null }, true); const b = e.create(sp); await e.start(b); await until(() => !b.running); const { code } = b; const tail = b.logs.slice(-6).map((x) => x.s).join('\n'); e.remove(b, false);
      if (code) { await board.step(id, 'Error', 0, `exit ${code}`); throw new ComposeTrouble(`pre_start hook of service "${n}" exited with status ${code}${tail ? `\n${tail}` : ''}`); } await board.step(id, 'Exited');
    }
    for (const b of l) { READY.add(b); HOOKS.set(b, s); if (b.running) continue; const id = `Container ${b.name}`; await board.step(id, 'Starting', 160); try { await e.start(b); } catch (x) { await board.step(id, 'Error', 0, x instanceof Error ? x.message : ''); throw x; } await hooks(b, 'post_start', e); await board.step(id, 'Started', 100); }
  }
  if (wait) for (const n of list) { const l = boxes(e, p.name, n); if (l.some((b) => b.config.health)) await heal(n, 'service_healthy', ''); }
}

/** Shows what several containers print, each line with its container's name in front. */
async function attach(l: Box[], c: Ctx, o: { from?: Map<Box, number>; bare?: boolean; ends?: boolean; stamps?: boolean; hold?: boolean } = {}): Promise<'done' | 'stopped'> {
  const w = Math.max(...l.map((b) => short(b).length)); const tag = (b: Box) => (o.bare ? '' : `${short(b).padEnd(w)}  | `); const undo: (() => void)[] = [];
  const old = l.flatMap((b) => b.logs.slice(o.from?.get(b) ?? 0).map((x) => ({ ...x, b }))).sort((a, b) => a.t - b.t); for (const x of old) c.out(`${tag(x.b)}${o.stamps ? `${stamp(x.t)} ` : ''}${x.s}\n`);
  let left = l.filter((b) => b.running || b.state === 'restarting').length; let end = () => {}; const over = new Promise<void>((r) => { end = r; });
  if (o.ends) for (const b of l) if (!b.running && b.state === 'exited' && b.started) c.out(`${short(b)} exited with code ${b.code}\n`);
  if (!left && !o.hold) return 'done';
  for (const b of l) { const f = (x: { s: string; t: number } | null) => { if (x) c.out(`${tag(b)}${o.stamps ? `${stamp(x.t)} ` : ''}${x.s}\n`); else { if (o.ends) c.out(`${short(b)} exited with code ${b.code}\n`); if (b.state !== 'restarting' && !--left && !o.hold) end(); } }; b.watchers.add(f); undo.push(() => b.watchers.delete(f)); }
  // A test has nobody to press Ctrl+C, so there the wait ends by itself after a while.
  const how = await (c.sh.clock.fast ? (async () => { await (c.sh.meanwhile ? c.hold() : c.sleep(3000)); return left ? 'stopped' as const : 'done' as const; })() : c.wait(over)); for (const f of undo) f(); return how;
}

/** `behind` when the logs hold the terminal and the watching happens beside them. */
async function watch(t: Top, c: Ctx, e: Engine, some: string[], behind?: { over: boolean }): Promise<number> {
  const list = Object.values(t.p.services).filter((s) => s.watch.length && s.build && (!some.length || some.includes(s.name))); if (!list.length) { c.err('none of the selected services is configured for watch, consider setting a \'develop\' section\n'); return 1; }
  const snap = () => new Map(list.map((s) => [s.name, s.watch.map((w) => { const skip = ignored([e.fs.read(join(s.build!.context, '.dockerignore')) ?? '', ...w.ignore].join('\n')); const m = new Map<string, string>(); for (const f of e.fs.walk(w.path)) { const rel = f === w.path ? f.split('/').pop()! : f.slice(w.path.length + (w.path === '/' ? 0 : 1)); if (!skip(rel) && !rel.startsWith('.git/')) m.set(f, e.fs.read(f)!); } return m; })])); let was = snap();
  c.out('Watch enabled\n'); let n = 0;
  while (!c.sh.stopped && !behind?.over && !(c.sh.clock.fast && n++ > 30)) {
    await (behind ? Promise.race([c.sh.clock.later(500), c.sh.halt()]) : c.sleep(500)); const now = snap(); const redo: string[] = [];
    for (const s of list) for (const [i, w] of s.watch.entries()) {
      const a = was.get(s.name)![i]; const z = now.get(s.name)![i]; const news = [...z].filter(([f, x]) => a.get(f) !== x); const lost = [...a.keys()].filter((f) => !z.has(f)); if (!news.length && !lost.length) continue;
      if (w.action === 'rebuild') { if (!redo.includes(s.name)) redo.push(s.name); continue; }
      const l = boxes(e, t.p.name, s.name).filter((b) => b.running); const to = (f: string) => (f === w.path ? join(w.target ?? '/', e.fs.isFile(w.path) && w.target?.endsWith('/') ? f.split('/').pop()! : '') : join(w.target ?? '/', f.slice(w.path.length)));
      if (w.action !== 'restart') { c.out(`Syncing service "${s.name}" after ${news.length + lost.length} changes were detected\n`); for (const b of l) { for (const [f, x] of news) b.fs.write(to(f), x); for (const f of lost) b.fs.remove(to(f)); e.onEvent({ send: ['laptop', b.id], label: 'changed files', color: 'blue', shape: 'sheet' }); } }
      if (w.action.includes('restart')) { for (const b of l) { await e.stop(b); await e.start(b); } c.out(`service(s) ["${s.name}"] restarted\n`); }
      if (w.action === 'sync+exec') for (const b of l) await execIn(b, split(String((s.raw.develop.watch[i].exec ?? {}).command ?? 'true')), c, {});
    }
    if (redo.length) { c.out(`Rebuilding service(s) ${JSON.stringify(redo)} after changes were detected...\n`); const b = new Board(c, 'up', t.plain); try { await bring(t, c, e, redo, { build: true, noDeps: true }, b); c.out(`service(s) ${JSON.stringify(redo)} successfully built\n`); } catch (x) { c.err(`${x instanceof Error ? x.message : x}\n`); } }
    was = now; e.onChange();
  }
  return c.sh.stopped ? 130 : 0;
}

type Cmd = (args: string[], c: Ctx, e: Engine, t: Top) => Promise<number | void> | number | void;
const known = (t: Top, l: string[]) => { for (const n of l) if (!t.p.services[n]) throw new ComposeTrouble(`no such service: ${n}`); };
const picks = (t: Top, e: Engine, l: string[], back = false) => { known(t, l); const o = l.length ? order(t.p).filter((n) => l.includes(n)) : order(t.p); return (back ? o.reverse() : o).flatMap((n) => boxes(e, t.p.name, n)); };
const u = (s: string) => `docker compose ${s}`;
const UP: Flags = { 'detach,d': 'b', 'build': 'b', 'no-build': 'b', 'force-recreate': 'b', 'no-recreate': 'b', 'no-deps': 'b', 'scale': 'l', 'remove-orphans': 'b', 'no-start': 'b', 'wait': 'b', 'wait-timeout': 's', 'watch,w': 'b', 'pull': 's', 'quiet-pull': 'b', 'timeout,t': 's', 'abort-on-container-exit': 'b', 'exit-code-from': 's', 'no-color': 'b', 'no-log-prefix': 'b', 'always-recreate-deps': 'b', 'renew-anon-volumes,V': 'b', 'attach-dependencies': 'b', 'attach': 'l', 'no-attach': 'l', 'timestamps': 'b', 'menu': 'b', 'abort-on-container-failure': 'b', 'yes,y': 'b' };

const COMMANDS: Record<string, Cmd> = {
  up: async (args, c, e, t) => {
    const p = parse(args, UP, u('up [OPTIONS] [SERVICE...]'), { loose: true }); known(t, p.rest); const scale: Record<string, number> = {}; for (const s of p.l('scale')) { const [n, k] = s.split('='); known(t, [n]); scale[n] = +k; }
    const board = new Board(c, 'up', t.plain); const quiet = p.b('detach') || p.b('wait') || p.b('no-start'); const from = new Map<Box, number>();
    if (!order(t.p).length) { c.err('no service selected\n'); return 1; }
    const l = await bring(t, c, e, p.rest, { build: p.b('build'), noBuild: p.b('no-build'), force: p.b('force-recreate'), keep: p.b('no-recreate'), noDeps: p.b('no-deps'), scale, orphans: p.b('remove-orphans'), noStart: p.b('no-start'), pull: p.s('pull'), wait: p.b('wait'), onCreated: (x) => { for (const b of x) from.set(b, b.logs.length); if (!quiet) c.out(`Attaching to ${x.map(short).sort().join(', ')}\n`); } }, board);
    if (quiet) return 0; const seen = p.rest.length ? l.filter((b) => p.rest.includes(lab(b, 'service'))) : l;
    const side = { over: false }; const w = p.b('watch') ? watch(t, c, e, p.rest, side) : null; const chief = p.s('exit-code-from'); const abort = p.b('abort-on-container-exit') || chief;
    const how = abort ? await (async () => { const undo: (() => void)[] = []; const first = new Promise<void>((r) => { for (const b of l) { if (!b.running) r(); const f = (x: unknown) => { if (!x) r(); }; b.watchers.add(f); undo.push(() => b.watchers.delete(f)); } }); const logs = attach(l, c, { from, ends: true }); await c.wait(first); for (const f of undo) f(); void logs; return 'abort' as const; })() : await attach(seen, c, { from, ends: true, bare: p.b('no-log-prefix'), stamps: p.b('timestamps') }); side.over = true; if (w && !c.sh.clock.fast) await w;
    if (how === 'done') return 0;
    if (how === 'stopped') { c.sh.stopped = false; c.err('^CGracefully Stopping... press Ctrl+C again to force\n'); } else c.err('Aborting on container exit...\n');
    const b = new Board(c, 'stop', t.plain); for (const x of [...l].reverse()) if (x.running) { await b.step(`Container ${x.name}`, 'Stopping'); await e.stop(x, p.has('timeout') ? +p.s('timeout')! : undefined); await b.step(`Container ${x.name}`, 'Stopped'); }
    return how === 'stopped' ? 130 : chief ? boxes(e, t.p.name, chief)[0]?.code ?? 0 : Math.max(0, ...l.filter((x) => x.code !== 137 && x.code !== 143).map((x) => x.code));
  },
  down: async (args, c, e, t) => {
    const p = parse(args, { 'volumes,v': 'b', 'rmi': 's', 'remove-orphans': 'b', 'timeout,t': 's' }, u('down [OPTIONS] [SERVICES]'), { loose: true }); const board = new Board(c, 'down', t.plain); const grace = p.has('timeout') ? +p.s('timeout')! : undefined; const all = p.rest.length === 0;
    for (const b of picks(t, e, p.rest, true)) await gone(b, e, board, p.b('volumes'), grace); if (p.b('remove-orphans')) for (const b of e.boxes.filter((x) => lab(x, 'project') === t.p.name)) await gone(b, e, board, p.b('volumes'), grace);
    if (!all) return;
    for (const n of e.nets.filter((x) => x.labels[`${L}project`] === t.p.name)) { const id = `Network ${n.name}`; await board.step(id, 'Removing', 40); const busy = e.members(n); if (busy.length) { await board.step(id, 'Error', 0, 'Resource is still in use'); continue; } e.nets = e.nets.filter((x) => x !== n); e.tell('network', 'destroy', n.id, n.name); await board.step(id, 'Removed', 40); }
    if (p.b('volumes')) for (const v of e.vols.filter((x) => x.labels[`${L}project`] === t.p.name)) { const id = `Volume ${v.name}`; await board.step(id, 'Removing', 40); if (e.users(v).length) { await board.step(id, 'Error', 0, 'Resource is still in use'); continue; } e.vols = e.vols.filter((x) => x !== v); e.tell('volume', 'destroy', v.name, v.name); await board.step(id, 'Removed'); }
    const rmi = p.s('rmi'); if (rmi) for (const s of Object.values(t.p.services)) { const i = e.image(s.image); if (!i || (rmi === 'local' && s.raw.image)) continue; await board.step(`Image ${s.image}`, 'Removing'); if (!e.boxes.some((b) => b.spec.image === i)) { i.tags = i.tags.filter((x) => x !== parseRef(s.image).short); if (!i.tags.length) e.images = e.images.filter((x) => x !== i); } await board.step(`Image ${s.image}`, 'Removed'); }
  },
  ps: (args, c, e, t) => {
    const p = parse(args, { 'all,a': 'b', 'quiet,q': 'b', 'services': 'b', 'format': 's', 'status': 'l', 'filter': 'l', 'no-trunc': 'b', 'orphans': 'b' }, u('ps [OPTIONS] [SERVICE...]'), { loose: true }); known(t, p.rest); const st = [...p.l('status'), ...p.l('filter').filter((x) => x.startsWith('status=')).map((x) => x.slice(7))];
    let l = e.boxes.filter((b) => lab(b, 'project') === t.p.name && (!p.rest.length || p.rest.includes(lab(b, 'service')))).filter((b) => (st.length ? st.includes(b.state) : p.b('all') || b.running || b.state === 'restarting')); l = l.sort((a, b) => (a.name < b.name ? -1 : 1));
    if (p.b('services')) { c.out([...new Set(l.map((b) => lab(b, 'service')))].map((x) => `${x}\n`).join('')); return; } if (p.b('quiet')) { c.out(l.map((b) => `${b.id}\n`).join('')); return; }
    const now = e.clock.now(); const state = (b: Box) => (b.state === 'created' ? 'Created' : b.state === 'exited' ? `Exited (${b.code}) ${ago(now - b.finished)} ago` : b.state === 'restarting' ? `Restarting (${b.code}) ${ago(now - b.finished)} ago` : `Up ${ago(now - b.started)}${b.state === 'paused' ? ' (Paused)' : b.health ? ` (${b.health.status === 'starting' ? 'health: starting' : b.health.status})` : ''}`);
    rows(c, l.map((b) => ({ Name: b.name, Image: b.spec.ref, Command: `"${cut(quoteCmd(b.argv), 20)}"`, Service: lab(b, 'service'), RunningFor: `${ago(now - b.created)} ago`, Status: state(b), Ports: portText(b), ID: b.id.slice(0, 12), State: b.state, Health: b.health?.status ?? '', ExitCode: b.code, Project: t.p.name })), [['NAME', 'Name'], ['IMAGE', 'Image'], ['COMMAND', 'Command'], ['SERVICE', 'Service'], ['CREATED', 'RunningFor'], ['STATUS', 'Status'], ['PORTS', 'Ports']], p.s('format'));
  },
  logs: async (args, c, e, t) => {
    const p = parse(args, { 'follow,f': 'b', 'tail,n': 's', 'timestamps,t': 'b', 'no-log-prefix': 'b', 'no-color': 'b', 'since': 's', 'until': 's', 'index': 's' }, u('logs [OPTIONS] [SERVICE...]'), { loose: true }); known(t, p.rest); let l = e.boxes.filter((b) => lab(b, 'project') === t.p.name && (!p.rest.length || p.rest.includes(lab(b, 'service')))); if (p.s('index')) l = l.filter((b) => lab(b, 'container-number') === p.s('index')); if (!l.length) return;
    const n = p.s('tail'); const from = new Map(l.map((b) => [b, n && n !== 'all' ? Math.max(0, b.logs.length - +n) : 0])); const w = Math.max(...l.map((b) => short(b).length));
    if (p.b('follow')) { await attach(l, c, { from, bare: p.b('no-log-prefix'), stamps: p.b('timestamps') }); return; }
    for (const x of l.flatMap((b) => b.logs.slice(from.get(b)).map((y) => ({ ...y, b }))).sort((a, b) => a.t - b.t)) c.out(`${p.b('no-log-prefix') ? '' : `${short(x.b).padEnd(w)}  | `}${p.b('timestamps') ? `${stamp(x.t)} ` : ''}${x.s}\n`);
  },
  exec: async (args, c, e, t) => { const p = parse(args, { 'detach,d': 'b', 'no-tty,T': 'b', 'interactive,i': 'b', 'tty,t': 'b', 'user,u': 's', 'workdir,w': 's', 'env,e': 'l', 'index': 's', 'privileged': 'b' }, u('exec [OPTIONS] SERVICE COMMAND [ARGS...]')); if (p.rest.length < 2) throw new Usage(`requires at least 2 arg(s), only received ${p.rest.length}\n`, 1); const l = boxes(e, t.p.name, p.rest[0]).filter((b) => b.running); const b = p.s('index') ? l.find((x) => lab(x, 'container-number') === p.s('index')) : l[0]; if (!b) { c.err(`service "${p.rest[0]}" is not running\n`); return 1; } return execIn(b, p.rest.slice(1), c, { user: p.s('user'), cwd: p.s('workdir'), env: envList(p.l('env'), c.env), detach: p.b('detach'), tty: !p.b('no-tty') && !c.piped, stdin: true }); },
  run: async (args, c, e, t) => {
    const p = parse(args, { 'rm': 'b', 'detach,d': 'b', 'env,e': 'l', 'no-TTY,T': 'b', 'interactive,i': 'b', 'tty,t': 'b', 'no-deps': 'b', 'publish,p': 'l', 'service-ports,P': 'b', 'entrypoint': 's', 'name': 's', 'user,u': 's', 'workdir,w': 's', 'volume,v': 'l', 'build': 'b', 'label,l': 'l', 'quiet-pull': 'b', 'remove-orphans': 'b', 'use-aliases': 'b', 'pull': 's', 'quiet,q': 'b', 'cap-add': 'l', 'cap-drop': 'l' }, u('run [OPTIONS] SERVICE [COMMAND] [ARGS...]')); if (!p.rest.length) throw new Usage('requires at least 1 arg(s), only received 0\n', 1);
    const [n, ...cmd] = p.rest; const t2 = { ...t, p: t.open([n]) }; const s = t2.p.services[n]; if (!s) throw new ComposeTrouble(`no such service: ${n}`); const board = new Board(c, 'run', t.plain); const need = deps(s).filter((d) => t2.p.services[d]);
    if (need.length && !p.b('no-deps')) { const b = new Board(c, 'create', t.plain); await bring(t2, c, e, need, { orphans: false }, b); for (const [d, x] of Object.entries(s.needs)) if (x.condition === 'service_healthy' && t2.p.services[d]) for (const y of boxes(e, t2.p.name, d)) { await b.step(`Container ${y.name}`, 'Waiting'); while (y.running && y.health?.status === 'starting' && !c.sh.stopped) await c.sleep(250); if (y.health?.status !== 'healthy') throw new ComposeTrouble(`dependency failed to start: container ${y.name} is unhealthy`); await b.step(`Container ${y.name}`, 'Healthy'); } }
    if (s.build && (p.b('build') || !e.image(s.image))) await buildOne(t2.p, s, c, e, board); else if (!e.image(s.image)) { await board.step(`Image ${s.image}`, 'Pulling'); await fetchImage(s.image, { ...c, out: () => {}, err: () => {} }, e, { quiet: true }); await board.step(`Image ${s.image}`, 'Pulled'); }
    for (const x of s.nets) { const name = netName(t2.p, x.key); if (!e.net(name)) { await board.step(`Network ${name}`, 'Creating'); e.network(name, { internal: !!t2.p.networks[x.key]?.internal, labels: { [`${L}project`]: t2.p.name, [`${L}network`]: x.key } }); await board.step(`Network ${name}`, 'Created'); } } for (const m of s.mounts) if (m.type === 'volume' && m.src) e.volume(volName(t2.p, m.src), { [`${L}project`]: t2.p.name, [`${L}volume`]: m.src });
    const name = p.s('name') ?? `${t2.p.name}-${n}-run-${freshId().slice(0, 12)}`; const ent = p.s('entrypoint'); const sp = spec(t2.p, s, 1, e, { name, rm: p.b('rm'), policy: { name: 'no', max: 0 }, health: null, ...(cmd.length ? { cmd } : {}), ...(ent !== undefined ? { entry: split(ent), cmd } : {}), ...(p.s('user') ? { user: p.s('user') } : {}), ...(p.s('workdir') ? { dir: p.s('workdir') } : {}) }, true); Object.assign(sp.env, envList(p.l('env'), { ...t.p.vars, ...c.env })); if (!p.b('service-ports')) sp.publish = p.l('publish').flatMap(portSpec); if (p.b('use-aliases')) for (const x of sp.nets) x.aliases.push(n); const tty = !p.b('no-TTY') && !c.piped; sp.tty = tty; sp.interactive = true;
    if (!p.b('quiet')) { await board.step(`Container ${name}`, 'Creating', 80); } const b = e.create(sp); if (!p.b('quiet')) await board.step(`Container ${name}`, 'Created', 60); await e.start(b); if (p.b('detach')) { c.out(`${name}\n`); return 0; }
    const last = b.argv.filter((a) => !/entrypoint\.sh$/.test(a)); if (tty && b.main) { for (let i = 0; i < 4; i++) await Promise.resolve(); const { enter } = await import('./cli'); if (b.main && enter(b, b.main, last, c, (code) => { b.main?.finish(code); })) return 0; }
    const how = await follow(b, c, 0); if (how === 'stopped') { c.sh.stopped = false; await e.stop(b); return 130; } return b.code;
  },
  stop: async (args, c, e, t) => { const p = parse(args, { 'timeout,t': 's' }, u('stop [OPTIONS] [SERVICE...]'), { loose: true }); const b = new Board(c, 'stop', t.plain); for (const x of picks(t, e, p.rest, true)) { if (!x.running && x.state !== 'restarting') continue; await b.step(`Container ${x.name}`, 'Stopping'); await hooks(x, 'pre_stop', e); await e.stop(x, p.has('timeout') ? +p.s('timeout')! : undefined); await b.step(`Container ${x.name}`, 'Stopped'); } },
  start: async (args, c, e, t) => { const p = parse(args, { 'wait': 'b', 'wait-timeout': 's' }, u('start [OPTIONS] [SERVICE...]'), { loose: true }); known(t, p.rest); const list = p.rest.length ? order(t.p, p.rest) : order(t.p); if (!list.some((n) => boxes(e, t.p.name, n).length)) { c.err(`service "${list[0]}" has no container to start\n`); return 1; } await starts(t, c, e, list, new Board(c, 'start', t.plain), new Set(), false, p.b('wait')); },
  restart: async (args, c, e, t) => { const p = parse(args, { 'timeout,t': 's', 'no-deps': 'b' }, u('restart [OPTIONS] [SERVICE...]'), { loose: true }); known(t, p.rest); const b = new Board(c, 'restart', t.plain); const list = p.rest.length ? order(t.p).filter((n) => p.rest.includes(n) || (!p.b('no-deps') && Object.entries(t.p.services[n].needs).some(([d, x]) => x.restart && p.rest.includes(d)))) : order(t.p); for (const n of list) for (const x of boxes(e, t.p.name, n)) { await b.step(`Container ${x.name}`, 'Restarting', 60); await e.stop(x, p.has('timeout') ? +p.s('timeout')! : undefined); await e.start(x); await b.step(`Container ${x.name}`, 'Started'); } },
  kill: async (args, c, e, t) => { const p = parse(args, { 'signal,s': 's', 'remove-orphans': 'b' }, u('kill [OPTIONS] [SERVICE...]'), { loose: true }); const b = new Board(c, 'kill', t.plain); for (const x of picks(t, e, p.rest, true)) if (x.running) { await b.step(`Container ${x.name}`, 'Killing', 60); await e.kill(x, p.s('signal') ?? 'SIGKILL'); await b.step(`Container ${x.name}`, 'Killed'); } },
  pause: async (args, c, e, t) => { const b = new Board(c, 'pause', t.plain); for (const x of picks(t, e, args)) if (x.state === 'running') { x.state = 'paused'; await b.step(`Container ${x.name}`, 'Paused'); } },
  unpause: async (args, c, e, t) => { const b = new Board(c, 'unpause', t.plain); for (const x of picks(t, e, args)) if (x.state === 'paused') { x.state = 'running'; await b.step(`Container ${x.name}`, 'Unpaused'); } },
  rm: async (args, c, e, t) => { const p = parse(args, { 'force,f': 'b', 'stop,s': 'b', 'volumes,v': 'b' }, u('rm [OPTIONS] [SERVICE...]'), { loose: true }); let l = picks(t, e, p.rest, true); const b = new Board(c, 'remove', t.plain); if (p.b('stop')) for (const x of l) await e.stop(x); l = l.filter((x) => !x.running); if (!l.length) { c.out('No stopped containers\n'); return; } c.out(`Going to remove ${l.map((x) => x.name).join(', ')}\n`); for (const x of l) { await b.step(`Container ${x.name}`, 'Removing', 40); e.remove(x, p.b('volumes')); await b.step(`Container ${x.name}`, 'Removed'); } },
  build: async (args, c, e, t) => { const p = parse(args, { 'no-cache': 'b', 'pull': 'b', 'build-arg': 'l', 'quiet,q': 'b', 'push': 'b', 'with-dependencies': 'b', 'progress': 's', 'memory,m': 's', 'ssh': 's', 'check': 'b', 'builder': 's', 'print': 'b' }, u('build [OPTIONS] [SERVICE...]'), { loose: true }); known(t, p.rest); const l = Object.values(t.p.services).filter((s) => s.build && (!p.rest.length || p.rest.includes(s.name))); if (!l.length) { c.err('No services to build\n'); return 0; } const b = new Board(c, 'build', t.plain); for (const s of l) await buildOne(t.p, s, c, e, b, { noCache: p.b('no-cache'), pull: p.b('pull'), args: envList(p.l('build-arg'), c.env), quiet: p.b('quiet') }); },
  pull: async (args, c, e, t) => { const p = parse(args, { 'quiet,q': 'b', 'ignore-pull-failures': 'b', 'include-deps': 'b', 'ignore-buildable': 'b', 'policy': 's' }, u('pull [OPTIONS] [SERVICE...]'), { loose: true }); known(t, p.rest); const b = new Board(c, 'pull', t.plain); for (const s of Object.values(t.p.services)) { if (p.rest.length && !p.rest.includes(s.name)) continue; if (s.build) { await b.step(`Image ${s.image}`, 'Skipped', 0, 'No image to be pulled'); continue; } await b.step(`Image ${s.image}`, 'Pulling'); try { await fetchImage(s.image, { ...c, out: () => {}, err: () => {} }, e, { quiet: true, again: true }); } catch (x) { await b.step(`Image ${s.image}`, 'Error'); throw x; } await b.step(`Image ${s.image}`, 'Pulled'); } },
  config: (args, c, _e, t) => { const p = parse(args, { 'quiet,q': 'b', 'services': 'b', 'volumes': 'b', 'networks': 'b', 'images': 'b', 'profiles': 'b', 'environment': 'b', 'variables': 'b', 'format': 's', 'hash': 's', 'no-interpolate': 'b', 'output,o': 's', 'no-normalize': 'b', 'no-path-resolution': 'b', 'resolve-image-digests': 'b', 'no-consistency': 'b', 'no-env-resolution': 'b' }, u('config [OPTIONS] [SERVICE...]'), { loose: true }); known(t, p.rest); if (p.b('quiet')) return; const line = (l: string[]) => { c.out(l.map((x) => `${x}\n`).join('')); }; const s = Object.values(t.p.services); if (p.b('services')) return line(s.map((x) => x.name)); if (p.b('images')) return line([...new Set(s.map((x) => x.image))]); if (p.b('volumes')) return line(Object.keys(t.p.volumes).sort()); if (p.b('networks')) return line([...new Set(s.flatMap((x) => x.nets.map((n) => n.key)))].sort()); if (p.b('profiles')) return line([...new Set(s.flatMap((x) => x.profiles))].sort()); if (p.b('environment')) return line(Object.entries({ ...t.p.vars, ...c.env }).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${v}`)); if (p.has('hash')) return line(s.filter((x) => p.s('hash') === '*' || p.s('hash')!.split(',').includes(x.name)).map((x) => `${x.name} ${hash(x)}`)); const y = canon(p.rest.length ? { ...t.p, services: Object.fromEntries(order(t.p, p.rest).sort().map((n) => [n, t.p.services[n]])) } : t.p); const text = p.s('format') === 'json' ? `${JSON.stringify(y, null, 2)}\n` : emit(y); if (p.s('output')) c.fs.write(c.sh.path(p.s('output')!), text); else c.out(text); },
  top: (args, c, e, t) => { const out: string[][] = [['SERVICE', '#', 'UID', 'PID', 'PPID', 'C', 'STIME', 'TTY', 'TIME', 'CMD']]; for (const b of picks(t, e, args).sort((a, z) => (a.name < z.name ? -1 : 1))) if (b.running) for (const q of [...b.procs].sort((x, y) => x.pid - y.pid)) out.push([lab(b, 'service'), lab(b, 'container-number'), b.who(q.user).name, String(b.outer + q.pid), String(b.outer + (q.pid === 1 ? -20 : 1)), '0', new Date(b.started).toISOString().slice(11, 16), '?', '00:00:00', q.argv.join(' ')]); c.out(table(out)); },
  images: (args, c, e, t) => { known(t, args); const l = e.boxes.filter((b) => lab(b, 'project') === t.p.name && (!args.length || args.includes(lab(b, 'service')))).sort((a, b) => (a.name < b.name ? -1 : 1)); c.out(table([['CONTAINER', 'REPOSITORY', 'TAG', 'PLATFORM', 'IMAGE ID', 'SIZE', 'CREATED'], ...l.map((b) => { const r = parseRef(b.spec.ref); return [b.name, r.short.replace(/:[^:/]*$/, ''), r.tag, 'linux/amd64', b.spec.image.id.slice(0, 12), size3(b.spec.image.disk), `${ago(e.clock.now() - b.spec.image.created)} ago`]; })])); },
  port: (args, c, e, t) => { const p = parse(args, { 'index': 's', 'protocol': 's' }, u('port [OPTIONS] SERVICE PRIVATE_PORT'), { loose: true }); known(t, p.rest.slice(0, 1)); const b = boxes(e, t.p.name, p.rest[0])[+(p.s('index') ?? 1) - 1]; if (!b) { c.err(`service "${p.rest[0]}" is not running\n`); return 1; } const x = b.ports.find((q) => q.port === +p.rest[1]); if (!x) { c.err(`no port ${p.rest[1]}/tcp for container ${b.name}${b.ports.length ? `: ${b.ports.map((q) => `${q.ip || '0.0.0.0'}:${q.host}->${q.port}/${q.proto}`).join(', ')}` : ''}\n`); return 1; } c.out(`${x.ip || '0.0.0.0'}:${x.host}\n`); return 0; },
  scale: async (args, c, e, t) => { const p = parse(args, { 'no-deps': 'b' }, u('scale [SERVICE=REPLICAS...]'), { loose: true }); const scale: Record<string, number> = {}; for (const s of p.rest) { const [n, k] = s.split('='); if (k === undefined || !/^\d+$/.test(k)) { c.err(`invalid scale specifier: ${s}\n`); return 1; } known(t, [n]); scale[n] = +k; } await bring(t, c, e, Object.keys(scale), { scale, noDeps: p.b('no-deps') }, new Board(c, 'scale', t.plain)); return 0; },
  create: async (args, c, e, t) => { const p = parse(args, { 'build': 'b', 'force-recreate': 'b', 'no-recreate': 'b', 'pull': 's', 'scale': 'l', 'no-build': 'b', 'remove-orphans': 'b' }, u('create [OPTIONS] [SERVICE...]'), { loose: true }); known(t, p.rest); await bring(t, c, e, p.rest, { build: p.b('build'), force: p.b('force-recreate'), noStart: true }, new Board(c, 'create', t.plain)); },
  wait: async (args, c, e, t) => { let code = 0; for (const b of picks(t, e, args)) { if (b.running) await follow(b, { ...c, out: () => {}, err: () => {} }); c.out(`container "${b.name}" exited with status code ${b.code}\n`); code = b.code; } return code; },
  watch: async (args, c, e, t) => { const p = parse(args, { 'no-up': 'b', 'prune': 'b', 'quiet': 'b' }, u('watch [SERVICE...]'), { loose: true }); known(t, p.rest); if (!p.b('no-up')) await bring(t, c, e, p.rest, { build: true }, new Board(c, 'up', t.plain)); return watch(t, c, e, p.rest); },
  volumes: (args, c, e, t) => { const p = parse(args, { 'quiet,q': 'b', 'format': 's' }, u('volumes [OPTIONS] [SERVICE...]'), { loose: true }); const l = e.vols.filter((v) => v.labels[`${L}project`] === t.p.name); rows(c, l.map((v) => ({ Driver: 'local', Name: v.name })), [['DRIVER', 'Driver'], ['VOLUME NAME', 'Name']], p.s('format'), p.b('quiet') ? 'Name' : undefined); },
  stats: async (args, c, e, t) => { const p = parse(args, { 'no-stream': 'b', 'all,a': 'b', 'format': 's', 'no-trunc': 'b' }, u('stats [OPTIONS] [SERVICE]'), { loose: true }); const l = picks(t, e, p.rest).filter((b) => b.running); const lim = 8142848 * 1024; const draw = () => table([['CONTAINER ID', 'NAME', 'CPU %', 'MEM USAGE / LIMIT', 'MEM %', 'NET I/O', 'BLOCK I/O', 'PIDS'], ...l.map((b) => { const m = memUse(b); return [b.id.slice(0, 12), b.name, `${(b.procs.length * 0.04).toFixed(2)}%`, `${mem(m)} / ${mem(b.spec.memory || lim)}`, `${((m / (b.spec.memory || lim)) * 100).toFixed(2)}%`, '1.17kB / 126B', '0B / 0B', String(b.procs.length)]; })]); if (p.b('no-stream') || c.piped || c.sh.clock.fast) { c.out(draw()); return; } while (!c.sh.stopped) { c.live(draw()); await c.sleep(1000); } },
  cp: async (args, c, e, t) => { const { copyInto } = await import('../core/shell'); if (args.length < 2) throw new Usage('requires 2 args\n', 1); const side = (s: string) => { const m = s.match(/^([\w.-]+):(.*)$/); if (!m) return { fs: c.fs as Files, path: c.sh.path(s), box: null as Box | null }; const b = boxes(e, t.p.name, m[1])[0]; if (!b) throw new ComposeTrouble(`no container found for service "${m[1]}"`); return { fs: b.fs as Files, path: join(m[2]), box: b }; }; const [a, z] = args.slice(-2).map(side); if (!a.fs.has(a.path)) throw new Trouble(`Could not find the file ${a.path} in container ${a.box?.id ?? ''}`, 1); const to = z.fs.isDir(z.path) ? join(z.path, a.path.split('/').pop()!) : z.path; if (a.fs.isFile(a.path)) z.fs.write(to, a.fs.read(a.path)!); else copyInto(a.fs, a.path, z.fs, to); const id = (a.box ?? z.box)!.name; const b = new Board(c, 'copy', t.plain); await b.step(`Container ${id}`, 'Copying'); await b.step(`Container ${id}`, 'Copied'); },
};
const LATER = ['bridge', 'publish', 'commit', 'export', 'events', 'attach', 'push', 'alpha', 'convert'];
const SAY: Record<string, string> = { build: 'Build or rebuild services', config: 'Parse, resolve and render compose file in canonical format', cp: 'Copy files/folders between a service container and the local filesystem', create: 'Creates containers for a service', down: 'Stop and remove containers, networks', exec: 'Execute a command in a running container', images: 'List images used by the created containers', kill: 'Force stop service containers', logs: 'View output from containers', ls: 'List running compose projects', pause: 'Pause services', port: 'List port mappings or print the public port for a specific mapping for the service', ps: 'List containers', pull: 'Pull service images', restart: 'Restart service containers', rm: 'Removes stopped service containers', run: 'Run a one-off command on a service', scale: 'Scale services ', start: 'Start services', stats: "Display a live stream of container(s) resource usage statistics", stop: 'Stop services', top: 'Display the running processes', unpause: 'Unpause services', up: 'Create and start containers', version: 'Show the Docker Compose version information', volumes: 'List volumes', wait: 'Block until containers of all (or specified) services stop.', watch: 'Watch build context for service and rebuild/refresh containers when files are updated' };

export async function compose(args: string[], c: Ctx, e: Engine): Promise<number> {
  const o = { files: [] as string[], profiles: [] as string[], envFiles: [] as string[], name: undefined as string | undefined, dir: undefined as string | undefined, plain: false };
  try {
    const p = parse(args, { 'file,f': 'l', 'project-name,p': 's', 'profile': 'l', 'env-file': 'l', 'project-directory': 's', 'progress': 's', 'ansi': 's', 'parallel': 's', 'dry-run': 'b', 'compatibility': 'b', 'all-resources': 'b', 'verbose': 'b', 'version,v': 'b', 'help,h': 'b' }, 'docker compose [OPTIONS] COMMAND');
    Object.assign(o, { files: p.l('file'), profiles: p.l('profile'), envFiles: p.l('env-file'), name: p.s('project-name'), dir: p.s('project-directory'), plain: p.s('progress') === 'plain' });
    const [name, ...rest] = p.rest; if (p.b('version') || name === 'version') { c.out(rest.includes('--short') ? '5.8.1\n' : 'Docker Compose version v5.8.1\n'); return 0; }
    if (!name || p.b('help') || name === 'help') { c.out(`Usage:  docker compose [OPTIONS] COMMAND\n\nDefine and run multi-container applications with Docker\n\nCommands this practice page knows:\n${Object.entries(SAY).map(([k, v]) => `  ${k.padEnd(10)} ${v}\n`).join('')}`); return 0; }
    if (rest.includes('--help') && name !== 'run' && name !== 'exec') { c.out(`Usage:  docker compose ${name} [OPTIONS]\n\n${SAY[name] ?? ''}\n\nThe full list of options is in Docker's documentation:\nhttps://docs.docker.com/reference/cli/docker/compose/${name}/\n`); return 0; }
    if (p.b('dry-run')) { c.err("This practice page doesn't simulate --dry-run. Use docker compose config to check a file.\n"); return 1; }
    if (name === 'ls') { const q = parse(rest, { 'all,a': 'b', 'quiet,q': 'b', 'format': 's', 'filter': 's' }, u('ls [OPTIONS]')); const m = new Map<string, Box[]>(); for (const b of e.boxes) if (lab(b, 'project')) m.set(lab(b, 'project'), [...(m.get(lab(b, 'project')) ?? []), b]); const l = [...m].filter(([, x]) => q.b('all') || x.some((b) => b.running)).sort(([a], [b]) => (a < b ? -1 : 1)); if (q.b('quiet')) { c.out(l.map(([n]) => `${n}\n`).join('')); return 0; } const st = (x: Box[]) => { const k = new Map<string, number>(); for (const b of x) k.set(b.state, (k.get(b.state) ?? 0) + 1); return [...k].sort().map(([a, n]) => `${a}(${n})`).join(', '); }; c.out([['NAME', 'STATUS', 'CONFIG FILES'], ...l.map(([n, x]) => [n, st(x), lab(x[0], 'project.config_files')])].map((r) => `${r[0].padEnd(20)}${r[1].padEnd(20)}${r[2]}\n`).join('')); return 0; }
    const f = COMMANDS[name]; if (!f) { c.err(LATER.includes(name) ? `This practice page doesn't simulate docker compose ${name}. Try it on a real Docker.\n` : `unknown docker command: "compose ${name}"\n`); return 1; }
    const open = (aim?: string[]) => load({ fs: e.fs, cwd: c.sh.cwd, env: c.env, files: o.files, name: o.name, profiles: o.profiles, envFiles: o.envFiles, dir: o.dir, aim });
    // Naming a service on the command line switches its profile on.
    const plainArgs = rest.filter((a) => !a.startsWith('-')); let pr: Project; try { pr = open(['up', 'create', 'pull', 'build', 'start', 'stop', 'down', 'logs', 'ps', 'rm', 'restart', 'kill', 'run', 'exec', 'port', 'watch', 'scale'].includes(name) ? plainArgs.map((x) => x.split('=')[0]) : []); } catch (x) { if (!(x instanceof ComposeTrouble) || !o.name || !/no configuration file/.test(x.message)) throw x; pr = { name: o.name, dir: c.sh.cwd, files: [], services: {}, off: [], networks: {}, volumes: {}, secrets: {}, configs: {}, warnings: [], vars: {} }; }
    warn(c, pr); return (await f(rest, c, e, { p: pr, plain: o.plain, open })) ?? 0;
  } catch (x) { if (x instanceof ComposeTrouble) { c.err(`${x.message}\n`); return x.code; } if (x instanceof Trouble) throw new Trouble(x.message, 1); throw x; }
}
