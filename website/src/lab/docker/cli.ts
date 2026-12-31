// The `docker` command: reads what was typed, asks the pretend engine, and
// prints what the real command prints. Formats were copied from Docker 29.10.

import type { Command, Ctx } from '../core/shell';
import { Shell } from '../core/shell';
import { gotpl, TemplateTrouble } from '../core/gotpl';
import { join } from '../core/files';
import { parse, Usage, type Spec as Flags } from './args';
import { build, BuildTrouble, secs } from './build';
import { compose } from './compose';
import { Box, type Engine, type Mount, type Policy, type Spec } from './engine';
import type { Image } from './images';
import { launch, Proc, shellIn } from './programs';
import { ago, badRef, cut, freshId, mem, parseMem, parseRef, quoteCmd, size, size3, stamp, table, Trouble } from './util';
import { lintText } from './lint';
import { swarmCommands } from './swarm';

export type Sub = (args: string[], c: Ctx, e: Engine) => number | void | Promise<number | void>;
const daemon = (m: string) => `Error response from daemon: ${m}\n`;
const need = (rest: string[], n: number, cmd: string, usage: string) => { if (rest.length < n) throw new Usage(`docker: '${cmd}' requires at least ${n} argument${n > 1 ? 's' : ''}\n\nUsage:  ${usage}\n\nSee '${cmd} --help' for more information\n`, 1); };

// Containers

const RUN: Flags = { 'name': 's', 'detach,d': 'b', 'interactive,i': 'b', 'tty,t': 'b', 'publish,p': 'l', 'publish-all,P': 'b', 'expose': 'l', 'env,e': 'l', 'env-file': 'l', 'volume,v': 'l', 'mount': 'l', 'tmpfs': 'l', 'network': 'l', 'net': 'l', 'network-alias': 'l', 'ip': 's', 'rm': 'b', 'restart': 's', 'entrypoint': 's', 'workdir,w': 's', 'user,u': 's', 'hostname,h': 's', 'label,l': 'l', 'init': 'b', 'read-only': 'b', 'cap-add': 'l', 'cap-drop': 'l', 'privileged': 'b', 'security-opt': 'l', 'memory,m': 's', 'memory-swap': 's', 'memory-reservation': 's', 'cpus': 's', 'cpu-shares,c': 's', 'cpuset-cpus': 's', 'pids-limit': 's', 'health-cmd': 's', 'health-interval': 's', 'health-timeout': 's', 'health-retries': 's', 'health-start-period': 's', 'health-start-interval': 's', 'no-healthcheck': 'b', 'stop-signal': 's', 'stop-timeout': 's', 'add-host': 'l', 'log-driver': 's', 'log-opt': 'l', 'pull': 's', 'quiet,q': 'b', 'platform': 's', 'volumes-from': 'l', 'gpus': 's', 'attach,a': 'l', 'cidfile': 's', 'dns': 'l', 'pid': 's', 'ipc': 's', 'userns': 's', 'uts': 's', 'device': 'l', 'ulimit': 'l', 'shm-size': 's', 'cgroupns': 's', 'group-add': 'l', 'oom-kill-disable': 'b', 'runtime': 's', 'sysctl': 'l', 'use-api-socket': 'b' };
const RUN_USE = 'docker run [OPTIONS] IMAGE [COMMAND] [ARG...]';

export function portSpec(s: string): { ip: string; host: number; port: number; proto: string }[] {
  const [body, proto = 'tcp'] = s.split('/'); const p = body.split(':'); const cont = p.pop()!; const host = p.pop() ?? ''; const ip = p.join(':').replace(/^\[|\]$/g, '');
  const range = (x: string) => { const m = x.match(/^(\d+)(?:-(\d+))?$/); return m ? [+m[1], +(m[2] ?? m[1])] : null; }; const c = range(cont); const h = host ? range(host) : [0, 0];
  if (!c || !h || c[1] > 65535 || h[1] > 65535) throw new Usage(`docker: invalid ${!c ? 'containerPort' : 'hostPort'}: ${!c ? cont : host}\n\nRun 'docker run --help' for more information\n`);
  return Array.from({ length: c[1] - c[0] + 1 }, (_, i) => ({ ip, host: host ? h[0] + i : 0, port: c[0] + i, proto }));
}
export function volumeSpec(s: string, c: Ctx, e: Engine): Mount {
  const p = s.split(':'); let src = p.length > 1 ? p[0] : ''; const dst = p.length > 1 ? p[1] : p[0]; const o = p[2] ?? '';
  if (!dst.startsWith('/')) throw new Usage(`docker: Error response from daemon: invalid volume specification: '${s}': invalid mount config for type "volume": invalid mount path: '${dst}' mount path must be absolute\n\nRun 'docker run --help' for more information\n`);
  const ro = /(^|,)(ro|readonly)(,|$)/.test(o);
  if (/^[./~]/.test(src)) { src = c.sh.path(src.replace(/^~/, c.env.HOME ?? '/root')); if (!e.fs.has(src)) e.fs.mkdir(src); return { type: 'bind', name: '', src, dst: join(dst), ro }; }
  if (src && !/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(src)) throw new Usage(`docker: Error response from daemon: create ${src}: "${src}" includes invalid characters for a local volume name, only "[a-zA-Z0-9][a-zA-Z0-9_.-]" are allowed. If you intended to pass a host directory, use absolute path\n\nRun 'docker run --help' for more information\n`);
  return { type: 'volume', name: src, src: '', dst: join(dst), ro };
}
export function mountSpec(s: string, c: Ctx, e: Engine): Mount {
  const m = Object.fromEntries(s.split(',').map((x) => { const i = x.indexOf('='); return i < 0 ? [x, 'true'] : [x.slice(0, i), x.slice(i + 1)]; })) as Record<string, string>;
  const type = (m.type ?? 'volume') as Mount['type']; const src = m.src ?? m.source ?? ''; const dst = m.dst ?? m.target ?? m.destination ?? ''; const ro = 'ro' in m || 'readonly' in m;
  if (!dst) throw new Usage(`invalid argument "${s}" for "--mount" flag: target is required\n\nUsage:  ${RUN_USE}\n\nRun 'docker run --help' for more information\n`);
  if (type === 'bind') { const p = c.sh.path(src.replace(/^~/, c.env.HOME ?? '/root')); if (!e.fs.has(p)) throw new Trouble(`invalid mount config for type "bind": bind source path does not exist: ${p}`); return { type, name: '', src: p, dst: join(dst), ro }; }
  return { type, name: type === 'volume' ? src : '', src: type === 'image' ? src : '', dst: join(dst), ro };
}
export function policy(s?: string): Policy { if (!s || s === 'no') return { name: 'no', max: 0 }; const [n, m] = s.split(':'); if (!['always', 'on-failure', 'unless-stopped'].includes(n)) throw new Trouble(`invalid restart policy: unknown policy '${n}'; use one of 'no', 'always', 'on-failure', or 'unless-stopped'`); return { name: n as Policy['name'], max: +(m ?? 0) }; }
export const envList = (l: string[], env: Record<string, string>) => { const o: Record<string, string> = {}; for (const x of l) { const i = x.indexOf('='); if (i >= 0) o[x.slice(0, i)] = x.slice(i + 1); else if (env[x] !== undefined) o[x] = env[x]; } return o; };
export const envFile = (text: string) => { const o: Record<string, string> = {}; for (const l of text.split('\n')) { const t = l.trim(); if (!t || t.startsWith('#')) continue; const i = t.indexOf('='); if (i > 0) o[t.slice(0, i).trim()] = t.slice(i + 1); } return o; };

/** Gets an image, pulling it first when it isn't here. */
export async function fetchImage(ref: string, c: Ctx, e: Engine, o: { run?: boolean; quiet?: boolean; again?: boolean } = {}): Promise<Image> {
  const have = e.image(ref); if (have && !o.again) return have;
  const bad = badRef(ref); if (bad) throw new Trouble(bad === 'invalid reference format' ? 'invalid reference format' : `invalid reference format: ${bad}`);
  const r = parseRef(ref);
  if (o.run && !o.quiet) c.err(`Unable to find image '${r.short}' locally\n`);
  const got = await e.find(r); if (typeof got === 'string') throw new Trouble(got);
  await pull(ref, got.image, got.from, c, e, !!o.run, !!o.quiet);
  return e.image(ref)!;
}
async function pull(ref: string, im: Image, from: string, c: Ctx, e: Engine, running: boolean, quiet: boolean) {
  const r = parseRef(ref); const say = running ? c.err : c.out; const known = e.images.some((x) => x.id === im.id); const path = r.path;
  if (!quiet) say(`${r.tag || r.digest}: Pulling from ${path}\n`);
  if (!known) {
    e.onEvent({ send: [from, 'images'], label: r.short, color: 'blue', shape: 'box' });
    const have = new Set(e.images.flatMap((x) => x.layers)); const l = im.layers.map((x) => x.slice(0, 12));
    if (!quiet) for (let step = 0; step <= l.length; step++) { c.live(`${l.map((x, i) => `${x}: ${have.has(im.layers[i]) ? 'Already exists' : i < step ? 'Pull complete' : i === step ? 'Downloading' : 'Waiting'}`).join('\n')}\n`); await c.sleep(Math.min(420, 1400 / l.length)); } else await c.sleep(700);
  }
  const it = e.addImage(im, r.tag ? r.short : undefined);
  if (!quiet) say(`Digest: ${it.digest}\nStatus: ${known ? 'Image is up to date for' : 'Downloaded newer image for'} ${r.short || ref}\n${running ? '' : `${r.full}\n`}`); else if (!running) c.out(`${r.full}\n`);
  e.tell('image', 'pull', r.short, r.short);
}

async function makeSpec(args: string[], c: Ctx, e: Engine, cmd: 'run' | 'create'): Promise<{ spec: Spec; detach: boolean; p: ReturnType<typeof parse> }> {
  const p = parse(args, RUN, `docker ${cmd} [OPTIONS] IMAGE [COMMAND] [ARG...]`); need(p.rest, 1, `docker ${cmd}`, `docker ${cmd} [OPTIONS] IMAGE [COMMAND] [ARG...]`);
  const no = (['gpus', 'runtime', 'device', 'userns'] as const).find((x) => p.has(x)); if (no) throw new Usage(`This practice page doesn't simulate --${no}. Try it on a real Docker.\n`);
  const [ref, ...rest] = p.rest; const mounts: Mount[] = [];
  const publish = p.l('publish').flatMap(portSpec); const pol = policy(p.s('restart'));
  if (p.b('rm') && pol.name !== 'no') throw new Usage('docker: conflicting options: cannot specify both --restart and --rm\n\nRun \'docker run --help\' for more information\n');
  const env: Record<string, string> = {}; for (const f of p.l('env-file')) { const t = c.fs.read(c.sh.path(f)); if (t === undefined) throw new Usage(`docker: open ${f}: no such file or directory\n\nRun 'docker run --help' for more information\n`); Object.assign(env, envFile(t)); } Object.assign(env, envList(p.l('env'), c.env));
  const image = await fetchImage(ref, c, e, { run: true, quiet: p.b('quiet'), again: p.s('pull') === 'always' });
  for (const v of p.l('volume')) mounts.push(volumeSpec(v, c, e)); for (const v of p.l('mount')) mounts.push(mountSpec(v, c, e)); for (const v of p.l('tmpfs')) mounts.push({ type: 'tmpfs', name: '', src: '', dst: join(v.split(':')[0]), ro: false });
  for (const v of p.l('volumes-from')) { const [n, m] = v.split(':'); for (const x of e.box(n).spec.mounts) mounts.push({ ...x, ro: x.ro || m === 'ro' }); }
  const nets = [...p.l('network'), ...p.l('net')].map((n) => { const m = n.includes('=') ? Object.fromEntries(n.split(',').map((x) => x.split('='))) as Record<string, string> : { name: n }; return { name: m.name, aliases: [...p.l('network-alias'), ...(m.alias ? [m.alias] : [])], ip: p.s('ip') }; });
  if (p.l('network-alias').length && !nets.length) throw new Trouble('network-scoped alias is supported only for containers in user defined networks');
  if (nets.some((n) => ['host', 'none'].includes(n.name)) && nets.length > 1) throw new Trouble(`conflicting options: cannot attach both user-defined and non-user-defined network-modes`);
  const hosts: Record<string, string> = {}; for (const h of p.l('add-host')) { const m = h.match(/^([^:=]+)[:=](.*)$/); if (m) hosts[m[1]] = m[2] === 'host-gateway' ? '172.17.0.1' : m[2]; }
  const h = p.s('health-cmd'); const memory = p.s('memory') ? parseMem(p.s('memory')!) : 0; if (Number.isNaN(memory)) throw new Usage(`invalid argument "${p.s('memory')}" for "-m, --memory" flag: invalid size: '${p.s('memory')}'\n\nUsage:  ${RUN_USE}\n\nRun 'docker run --help' for more information\n`);
  const entry = p.s('entrypoint');
  const spec: Spec = {
    image, ref, name: p.s('name'), cmd: rest, entry: entry === undefined ? undefined : entry ? [entry] : [], env, labels: envList(p.l('label').map((l) => (l.includes('=') ? l : `${l}=`)), {}), dir: p.s('workdir'), user: p.s('user'), hostname: p.s('hostname'), nets, mounts, publish, publishAll: p.b('publish-all'), expose: p.l('expose').map((x) => (x.includes('/') ? x : `${x}/tcp`)),
    policy: pol, rm: p.b('rm'), tty: p.b('tty'), interactive: p.b('interactive'), init: p.b('init'), readonly: p.b('read-only'), capAdd: p.l('cap-add'), capDrop: p.l('cap-drop'), pidOf: p.s('pid')?.startsWith('container:') ? e.box(p.s('pid')!.slice(10)).id : p.s('pid'), privileged: p.b('privileged'), security: p.l('security-opt'), memory, cpus: +(p.s('cpus') ?? 0), pids: +(p.s('pids-limit') ?? 0),
    health: p.b('no-healthcheck') ? null : h ? { test: ['CMD-SHELL', h], interval: secs(p.s('health-interval') ?? '30s'), timeout: secs(p.s('health-timeout') ?? '30s'), retries: +(p.s('health-retries') ?? 3), start: secs(p.s('health-start-period') ?? '0s') } : undefined,
    stop: p.s('stop-signal'), stopTimeout: p.has('stop-timeout') ? +p.s('stop-timeout')! : undefined, extraHosts: hosts, logDriver: p.s('log-driver'), logOpts: envList(p.l('log-opt'), {}),
  };
  return { spec, detach: p.b('detach'), p };
}

/** Streams what a container prints until it ends or Ctrl+C. */
export async function follow(b: Box, c: Ctx, from = b.logs.length): Promise<'done' | 'stopped'> {
  for (const l of b.logs.slice(from)) (l.err ? c.err : c.out)(`${l.s}\n`);
  if (!b.running && b.state !== 'restarting') return 'done';
  let end = () => {}; const over = new Promise<void>((r) => { end = r; });
  const w = (l: { s: string; err: boolean } | null) => { if (l) (l.err ? c.err : c.out)(`${l.s}\n`); else if (b.state !== 'restarting') end(); };
  b.watchers.add(w); const how = await c.wait(over); b.watchers.delete(w); return how;
}
/** Opens a prompt inside a container for `-it`. */
export function enter(b: Box, p: Proc, argv: string[], c: Ctx, onExit: (code: number) => void): boolean {
  const name = argv[0].split('/').pop()!; const sh = c.sh;
  if (['sh', 'bash', 'ash'].includes(name) && argv.length === 1) { p.front = true; const inner = shellIn(p, name === 'bash' ? 'bash' : 'sh'); inner.o.onExit = onExit; p.onFinish.push(() => { inner.closed = true; if (sh.inner === inner) sh.inner = null; }); sh.open(inner); return true; }
  const r = b.store.repl as { kind: string; user?: string; db?: string; host?: string; run: (l: string) => string } | undefined;
  if (r) { delete b.store.repl; const inner: Shell = new Shell({ fs: b.fs, clock: sh.clock, prompt: () => (r.kind === 'psql' ? `${r.db}=# ` : `${r.host}:6379> `), repl: (l) => { if (/^(\\q|exit|quit)$/i.test(l.trim())) { inner.closed = true; return; } inner.onOut(r.run(l), 'out'); }, onExit }); sh.open(inner); if (r.kind === 'psql') c.out('psql (18.7)\nType "help" for help.\n\n'); return true; }
  return false;
}

const run: Sub = async (args, c, e) => {
  const { spec, detach } = await makeSpec(args, c, e, 'run');
  const b = e.create(spec); const argv = b.argv;
  try { await e.start(b); } catch (x) { if (detach && x instanceof Trouble && x.code === 125) c.out(`${b.id}\n`); throw x; }
  if (detach) { c.out(`${b.id}\n`); return 0; }
  const last = argv.filter((a) => !/entrypoint\.sh$/.test(a));
  if (spec.tty && spec.interactive && b.main) {
    await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
    if (b.main && enter(b, b.main, last, c, (code) => { b.main?.finish(code); })) return 0;
  }
  const how = await follow(b, c, 0);
  if (how === 'stopped') { c.out('^C'); await e.kill(b, 'SIGINT'); if (b.running) { c.err('\n(The program ignores Ctrl+C, so it goes on in the background. Stop it with docker stop.)\n'); return 130; } }
  return b.code;
};
const create: Sub = async (args, c, e) => { const { spec } = await makeSpec(args, c, e, 'create'); c.out(`${e.create(spec).id}\n`); };

const status = (b: Box, e: Engine) => {
  const n = e.clock.now(); const h = b.health ? ` (${b.health.status === 'starting' ? 'health: starting' : b.health.status})` : '';
  if (b.state === 'created') return 'Created'; if (b.state === 'restarting') return `Restarting (${b.code}) ${ago(n - b.finished)} ago`; if (b.state === 'exited') return `Exited (${b.code}) ${ago(n - b.finished)} ago`;
  return `Up ${ago(n - b.started)}${b.state === 'paused' ? ' (Paused)' : h}`;
};
export const portText = (b: Box) => { const pub = b.ports.map((p) => `${p.ip || '0.0.0.0'}:${p.host}->${p.port}/${p.proto}`); const more = b.running ? [...new Set([...b.config.ports, ...(b.spec.expose ?? [])])].filter((x) => !b.ports.some((p) => `${p.port}/${p.proto}` === x)) : []; return [...(b.running ? pub : []), ...more].join(', '); };
const cmdText = (b: Box, whole = false) => { const s = quoteCmd(b.argv); return `"${whole ? s : cut(s, 20)}"`; };
const boxRow = (b: Box, e: Engine, whole = false) => ({ ID: whole ? b.id : b.id.slice(0, 12), Image: b.spec.ref, Command: cmdText(b, whole), CreatedAt: stamp(b.created), RunningFor: `${ago(e.clock.now() - b.created)} ago`, Status: status(b, e), State: b.state, Ports: portText(b), Names: b.name, Labels: Object.entries(b.config.labels).map(([k, v]) => `${k}=${v}`).join(','), Mounts: b.spec.mounts.map((m) => m.name || m.src).join(','), Networks: [...b.nets.keys()].join(',') || b.spec.nets.map((n) => n.name).join(',') || 'bridge', Size: `${size(b.fs.changes().filter(([k]) => k !== 'D').reduce((s, [, p]) => s + (b.fs.read(p)?.length ?? 0), 0))} (virtual ${size3(b.spec.image.disk)})` });
/** Prints rows, or what --format asks for. */
export function rows<T extends Record<string, unknown>>(c: Ctx, all: T[], cols: [string, keyof T & string][], fmt?: string, quiet?: keyof T & string) {
  if (quiet) { c.out(all.map((r) => `${r[quiet]}\n`).join('')); return; }
  if (!fmt || fmt === 'table') { c.out(table([cols.map((x) => x[0]), ...all.map((r) => cols.map((x) => String(r[x[1]])))])); return; }
  if (fmt === 'json') { c.out(all.map((r) => `${JSON.stringify(r)}\n`).join('')); return; }
  if (fmt.startsWith('table ')) { const f = fmt.slice(6).replace(/\\t/g, '\t'); const heads = Object.fromEntries(Object.keys(all[0] ?? Object.fromEntries(cols.map((x) => [x[1], '']))).map((k) => [k, cols.find((x) => x[1] === k)?.[0] ?? k.replace(/([a-z])([A-Z])/g, '$1 $2').toUpperCase()])); c.out(table([gotpl(f, heads).split('\t'), ...all.map((r) => gotpl(f, r).split('\t'))])); return; }
  for (const r of all) c.out(`${gotpl(fmt, r)}\n`);
}
const filters = (l: string[]) => l.map((f) => { const i = f.indexOf('='); return [f.slice(0, i), f.slice(i + 1)] as const; });
const ps: Sub = (args, c, e) => {
  const p = parse(args, { 'all,a': 'b', 'quiet,q': 'b', 'no-trunc': 'b', 'filter,f': 'l', 'format': 's', 'latest,l': 'b', 'last,n': 's', 'size,s': 'b' }, 'docker ps [OPTIONS]');
  let l = [...e.boxes].reverse(); const f = filters(p.l('filter')); const some = p.b('latest') || p.has('last');
  if (!p.b('all') && !some && !f.some(([k]) => k === 'status' || k === 'exited')) l = l.filter((b) => b.running || b.state === 'restarting');
  for (const [k, v] of f) l = l.filter((b) => (k === 'name' ? new RegExp(v).test(b.name) : k === 'status' ? b.state === v : k === 'id' ? b.id.startsWith(v) : k === 'ancestor' ? b.spec.ref === v || b.spec.ref.split(':')[0] === v || b.spec.image.id.startsWith(v) : k === 'label' ? (v.includes('=') ? b.config.labels[v.split('=')[0]] === v.slice(v.indexOf('=') + 1) : v in b.config.labels) : k === 'exited' ? b.state === 'exited' && b.code === +v : k === 'network' ? b.nets.has(v) || b.spec.nets.some((n) => n.name === v) : k === 'health' ? b.health?.status === v : k === 'volume' ? b.spec.mounts.some((m) => m.name === v || m.dst === v) : true));
  if (p.b('latest')) l = l.slice(0, 1); if (p.has('last')) l = l.slice(0, +p.s('last')!);
  const cols: [string, keyof ReturnType<typeof boxRow>][] = [['CONTAINER ID', 'ID'], ['IMAGE', 'Image'], ['COMMAND', 'Command'], ['CREATED', 'RunningFor'], ['STATUS', 'Status'], ['PORTS', 'Ports'], ['NAMES', 'Names']]; if (p.b('size')) cols.push(['SIZE', 'Size']);
  rows(c, l.map((b) => boxRow(b, e, p.b('no-trunc'))), cols, p.s('format'), p.b('quiet') ? 'ID' : undefined);
};

/** Runs something for each name and collects the errors, like the real command. */
const each = async (names: string[], c: Ctx, f: (n: string) => unknown, tail = ''): Promise<number> => { let code = 0; const bad: string[] = []; for (const n of names) { try { const r = await f(n); c.out(`${typeof r === 'string' ? r : n}\n`); } catch (x) { if (!(x instanceof Trouble)) throw x; c.err(daemon(x.message)); bad.push(n); code = 1; } } if (bad.length && tail) c.err(`${tail}${bad.join(', ')}\n`); return code; };
const start: Sub = async (args, c, e) => { const p = parse(args, { 'attach,a': 'b', 'interactive,i': 'b' }, 'docker start [OPTIONS] CONTAINER [CONTAINER...]', { loose: true }); need(p.rest, 1, 'docker start', 'docker start [OPTIONS] CONTAINER [CONTAINER...]'); if (p.b('attach')) { const b = e.box(p.rest[0]); const from = b.logs.length; await e.start(b); if (p.b('interactive') && b.main && enter(b, b.main, b.argv, c, (code) => b.main?.finish(code))) return 0; await follow(b, c, from); return b.code; } return each(p.rest, c, (n) => e.start(e.box(n)), 'failed to start containers: '); };
const stop: Sub = async (args, c, e) => { const p = parse(args, { 'time,t': 's', 'timeout': 's', 'signal,s': 's' }, 'docker stop [OPTIONS] CONTAINER [CONTAINER...]', { loose: true }); need(p.rest, 1, 'docker stop', 'docker stop [OPTIONS] CONTAINER [CONTAINER...]'); const t = p.s('timeout') ?? p.s('time'); return each(p.rest, c, (n) => e.stop(e.box(n), t === undefined ? undefined : +t, p.s('signal'))); };
const restart: Sub = async (args, c, e) => { const p = parse(args, { 'time,t': 's', 'timeout': 's', 'signal,s': 's' }, 'docker restart [OPTIONS] CONTAINER [CONTAINER...]', { loose: true }); need(p.rest, 1, 'docker restart', 'docker restart [OPTIONS] CONTAINER [CONTAINER...]'); const t = p.s('timeout') ?? p.s('time'); return each(p.rest, c, async (n) => { const b = e.box(n); await e.stop(b, t === undefined ? undefined : +t); await e.start(b); }); };
const kill: Sub = async (args, c, e) => { const p = parse(args, { 'signal,s': 's' }, 'docker kill [OPTIONS] CONTAINER [CONTAINER...]', { loose: true }); need(p.rest, 1, 'docker kill', 'docker kill [OPTIONS] CONTAINER [CONTAINER...]'); return each(p.rest, c, (n) => { const b = e.box(n); if (!b.running) throw new Trouble(`cannot kill container: ${n}: container ${b.id} is not running`); return e.kill(b, p.s('signal') ?? 'SIGKILL'); }); };
const rm: Sub = async (args, c, e) => { const p = parse(args, { 'force,f': 'b', 'volumes,v': 'b', 'link,l': 'b' }, 'docker rm [OPTIONS] CONTAINER [CONTAINER...]', { loose: true }); need(p.rest, 1, 'docker rm', 'docker rm [OPTIONS] CONTAINER [CONTAINER...]'); if (p.b('force')) p.rest = p.rest.filter((n) => e.peek(n)); return each(p.rest, c, (n) => { const b = e.box(n); if ((b.running || b.state === 'restarting') && !p.b('force')) throw new Trouble(`cannot remove container "${b.name}": container is ${b.state}: stop the container before removing or force remove`); e.remove(b, p.b('volumes')); }); };
const pause: Sub = (args, c, e) => each(args, c, (n) => { const b = e.box(n); if (!b.running) throw new Trouble(`container ${b.id} is not running`); if (b.state === 'paused') throw new Trouble(`container ${b.id} is already paused`); b.state = 'paused'; e.tell('container', 'pause', b.id, b.name); });
const unpause: Sub = (args, c, e) => each(args, c, (n) => { const b = e.box(n); if (b.state !== 'paused') throw new Trouble(`Container ${b.id} is not paused`); b.state = 'running'; e.tell('container', 'unpause', b.id, b.name); });
const rename: Sub = (args, _c, e) => { need(args, 2, 'docker rename', 'docker rename CONTAINER NEW_NAME'); const b = e.box(args[0]); if (e.peek(args[1])) throw new Trouble(`Error when allocating new name: Conflict. The container name "/${args[1]}" is already in use by container "${e.peek(args[1])!.id}". You have to remove (or rename) that container to be able to reuse that name.`, 1); b.name = args[1]; e.tell('container', 'rename', b.id, b.name); };
const wait: Sub = async (args, c, e) => { for (const n of args) { const b = e.box(n); if (b.running) await follow(b, { ...c, out: () => {}, err: () => {} }); c.out(`${b.code}\n`); } };
const port: Sub = (args, c, e) => { need(args, 1, 'docker port', 'docker port CONTAINER [PRIVATE_PORT[/PROTO]]'); const b = e.box(args[0]); const l = b.ports.filter((p) => !args[1] || `${p.port}/${p.proto}`.startsWith(args[1].includes('/') ? args[1] : `${args[1]}/`)); if (args[1] && !l.length) { c.err(`Error: No public port '${args[1].includes('/') ? args[1] : `${args[1]}/tcp`}' published for ${args[0]}\n`); return 1; } c.out(l.map((p) => `${args[1] ? '' : `${p.port}/${p.proto} -> `}${p.ip || '0.0.0.0'}:${p.host}\n`).join('')); return 0; };
const logs: Sub = async (args, c, e) => {
  const p = parse(args, { 'follow,f': 'b', 'tail,n': 's', 'timestamps,t': 'b', 'since': 's', 'until': 's', 'details': 'b' }, 'docker logs [OPTIONS] CONTAINER', { loose: true }); need(p.rest, 1, 'docker logs', 'docker logs [OPTIONS] CONTAINER'); const b = e.box(p.rest[0]);
  if (b.spec.logDriver === 'none') { c.err(daemon('configured logging driver does not support reading')); return 1; }
  let l = b.logs; const since = p.s('since'); if (since) { const t = /^\d+[smh]/.test(since) ? e.clock.now() - secs(since) : Date.parse(since); l = l.filter((x) => x.t >= t); } const n = p.s('tail'); if (n && n !== 'all') l = +n ? l.slice(-n) : [];
  for (const x of l) (x.err ? c.err : c.out)(`${p.b('timestamps') ? `${stamp(x.t)} ` : ''}${x.s}\n`); if (p.b('follow')) { if (!c.sh.clock.fast) await follow(b, c); } return 0;
};
export async function execIn(b: Box, argv: string[], c: Ctx, o: { user?: string; cwd?: string; env?: Record<string, string>; detach?: boolean; tty?: boolean; stdin?: boolean }): Promise<number> {
  if (!b.running) { c.err(daemon(`container ${b.id} is not running`)); return 1; }
  if (b.state === 'paused') { c.err(daemon(`Container ${b.name} is paused, unpause the container before exec`)); return 1; }
  let q: Proc; try { q = launch(b, { argv, out: (s, err) => { if (!o.detach) (err ? c.err : c.out)(s); }, user: o.user, cwd: o.cwd, env: o.env, front: true, stdin: o.stdin ? c.stdin : undefined }); } catch (x) { if (x instanceof Trouble) { c.err(`${x.message}\n`); return x.code; } throw x; }
  if (o.detach) return 0;
  if (o.tty) { const name = argv[0].split('/').pop()!; if (['sh', 'bash', 'ash'].includes(name) && argv.length === 1) { const s = new Proc(b, argv, () => {}, { user: o.user, cwd: o.cwd, env: o.env, front: true }); enter(b, s, argv, c, (code) => s.finish(code)); return 0; } }
  const how = await c.wait(q.done); if (how === 'stopped') { q.finish(130); return 130; }
  const code = await q.done; if (code === -1) { if (o.tty) { const s = new Proc(b, argv, () => {}, { front: true }); enter(b, s, argv, c, () => s.finish(0)); } return 0; } return code;
}
const exec: Sub = async (args, c, e) => { const p = parse(args, { 'interactive,i': 'b', 'tty,t': 'b', 'detach,d': 'b', 'user,u': 's', 'workdir,w': 's', 'env,e': 'l', 'env-file': 'l', 'privileged': 'b' }, 'docker exec [OPTIONS] CONTAINER COMMAND [ARG...]'); need(p.rest, 2, 'docker exec', 'docker exec [OPTIONS] CONTAINER COMMAND [ARG...]'); return execIn(e.box(p.rest[0]), p.rest.slice(1), c, { user: p.s('user'), cwd: p.s('workdir'), env: envList(p.l('env'), c.env), detach: p.b('detach'), tty: p.b('tty'), stdin: p.b('interactive') }); };
const top: Sub = (args, c, e) => { need(args, 1, 'docker top', 'docker top CONTAINER [ps OPTIONS]'); const b = e.box(args[0]); if (!b.running) throw new Trouble(`container ${b.id} is not running`, 1); const t = new Date(b.started).toISOString().slice(11, 16); const w = [20, 20, 20, 20, 20, 20, 20]; const line = (l: string[]) => `${l.map((x, i) => (i < 7 ? x.padEnd(w[i]) : x)).join('')}\n`; c.out(line(['UID', 'PID', 'PPID', 'C', 'STIME', 'TTY', 'TIME', 'CMD'])); for (const q of [...b.procs].sort((x, y) => x.pid - y.pid)) c.out(line([b.who(q.user).name, String(b.outer + q.pid), String(b.outer + (q.pid === 1 ? -20 : 1)), '0', t, '?', '00:00:00', q.argv.join(' ')])); };
export const usage = (b: Box) => b.procs.reduce((s, q) => s + q.mem, 0) * 1024 ** 2;
/** How much of a CPU a container uses. A loop that never rests takes all it may. */
const cpuOf = (b: Box, e: Engine) => { const jitter = (e.clock.now() % 7) / 100; const hot = b.procs.filter((q) => /while (:|true); ?do (:|true); ?done|^yes\b|^dd if=\/dev\/(zero|urandom)/.test(q.argv.join(' '))).length; return hot ? Math.min(hot, b.spec.cpus || 4) * (100 - jitter * 9) + jitter : b.procs.length * 0.03 + jitter; };
const stats: Sub = async (args, c, e) => {
  const p = parse(args, { 'no-stream': 'b', 'all,a': 'b', 'format': 's', 'no-trunc': 'b' }, 'docker stats [OPTIONS] [CONTAINER...]', { loose: true });
  const shot = () => { const l = p.rest.length ? p.rest.map((n) => e.box(n)) : e.boxes.filter((b) => b.running); return l.map((b) => { const u = b.running ? usage(b) : 0; const lim = b.spec.memory || 8142848 * 1024; return { Container: b.id.slice(0, 12), ID: b.id.slice(0, 12), Name: b.name, CPUPerc: b.running ? `${cpuOf(b, e).toFixed(2)}%` : '0.00%', MemUsage: `${mem(u)} / ${mem(lim)}`, MemPerc: `${((u / lim) * 100).toFixed(2)}%`, NetIO: '1.17kB / 126B', BlockIO: '0B / 0B', PIDs: String(b.procs.length) }; }); };
  const cols: [string, 'ID' | 'Name' | 'CPUPerc' | 'MemUsage' | 'MemPerc' | 'NetIO' | 'BlockIO' | 'PIDs'][] = [['CONTAINER ID', 'ID'], ['NAME', 'Name'], ['CPU %', 'CPUPerc'], ['MEM USAGE / LIMIT', 'MemUsage'], ['MEM %', 'MemPerc'], ['NET I/O', 'NetIO'], ['BLOCK I/O', 'BlockIO'], ['PIDS', 'PIDs']];
  const draw = () => { let s = ''; rows({ ...c, out: (x) => { s += x; } }, shot(), cols, p.s('format')); return s; };
  if (p.b('no-stream') || c.piped || c.sh.clock.fast) { c.out(draw()); return 0; }
  while (!c.sh.stopped) { c.live(draw()); await c.sleep(1000); } return 0;
};
const cp: Sub = (args, c, e) => {
  const p = parse(args, { 'archive,a': 'b', 'quiet,q': 'b', 'follow-link,L': 'b' }, 'docker cp [OPTIONS] CONTAINER:SRC_PATH DEST_PATH', { loose: true }); need(p.rest, 2, 'docker cp', 'docker cp [OPTIONS] CONTAINER:SRC_PATH DEST_PATH|-\n\tdocker cp [OPTIONS] SRC_PATH|- CONTAINER:DEST_PATH');
  const side = (s: string) => { const m = s.match(/^([\w.-]+):(.*)$/); if (!m) return { fs: c.fs, path: c.sh.path(s), box: null, raw: s }; const b = e.box(m[1]); return { fs: b.fs, path: join(m[2].startsWith('/') ? m[2] : `/${m[2]}`), box: b, raw: m[2] }; }; const [a, z] = p.rest.map(side);
  if (!a.box === !z.box) { c.err(a.box ? 'copying between containers is not supported\n' : 'must specify at least one container source\n'); return 1; }
  if (!a.fs.has(a.path)) { c.err(a.box ? daemon(`Could not find the file ${a.path} in container ${a.box.name}`) : `lstat ${a.path}: no such file or directory\n`); return 1; }
  const into = z.fs.isDir(z.path) && !/\/\.$/.test(p.rest[0]) ? join(z.path, a.path.split('/').pop()!) : z.path; let n = 0; if (a.fs.isFile(a.path)) { z.fs.write(into, a.fs.read(a.path)!); n = a.fs.read(a.path)!.length; } else { z.fs.mkdir(into); for (const f of a.fs.walk(a.path)) { z.fs.write(join(into, f.slice(a.path.length)), a.fs.read(f)!); n += a.fs.read(f)!.length; } }
  if (!p.b('quiet')) c.err(`Successfully copied ${size(Math.max(2048, n + 1536))} to ${z.box ? `${z.box.name}:${z.path}` : z.path}\n`); e.onChange(); return 0;
};
const diff: Sub = (args, c, e) => { need(args, 1, 'docker diff', 'docker diff CONTAINER'); c.out(e.box(args[0]).fs.changes().map(([k, p]) => `${k} ${p}\n`).join('')); };
const commit: Sub = (args, c, e) => { const p = parse(args, { 'message,m': 's', 'author,a': 's', 'change,c': 'l', 'pause,p': 'b', 'no-pause': 'b' }, 'docker commit [OPTIONS] CONTAINER [REPOSITORY[:TAG]]', { loose: true }); need(p.rest, 1, 'docker commit', 'docker commit [OPTIONS] CONTAINER [REPOSITORY[:TAG]]'); const b = e.box(p.rest[0]); const id = freshId(); const base = b.spec.image; const n = b.fs.changes().filter(([k]) => k !== 'D').reduce((s, [, q]) => s + (b.fs.read(q)?.length ?? 0), 4096); const im: Image = { ...base, id, digest: `sha256:${id}`, tags: [], files: b.fs.flat(), created: e.clock.now(), config: { ...structuredClone(base.config), env: [...b.config.env], cmd: b.config.cmd, entry: b.config.entry, dir: b.config.dir, user: b.config.user }, layers: [...base.layers, freshId()], history: [...base.history, { by: b.argv.join(' '), size: n, at: e.clock.now(), comment: p.s('message') ?? '' }], disk: base.disk + n, content: base.content + Math.round(n / 3), built: true }; e.addImage(im, p.rest[1] ? parseRef(p.rest[1]).short : undefined); e.tell('container', 'commit', b.id, b.name); c.out(`sha256:${id}\n`); };
const update: Sub = (args, c, e) => { const p = parse(args, { 'memory,m': 's', 'memory-swap': 's', 'cpus': 's', 'restart': 's', 'pids-limit': 's', 'memory-reservation': 's', 'cpu-shares,c': 's' }, 'docker update [OPTIONS] CONTAINER [CONTAINER...]', { loose: true }); need(p.rest, 1, 'docker update', 'docker update [OPTIONS] CONTAINER [CONTAINER...]'); return each(p.rest, c, (n) => { const b = e.box(n); if (p.s('memory')) { const m = parseMem(p.s('memory')!); if (b.spec.memory && m > b.spec.memory && !p.has('memory-swap')) throw new Trouble(`Cannot update container ${b.id}: Memory limit should be smaller than already set memoryswap limit, update the memoryswap at the same time`); b.spec.memory = m; } if (p.s('cpus')) b.spec.cpus = +p.s('cpus')!; if (p.s('restart')) b.spec.policy = policy(p.s('restart')); if (p.s('pids-limit')) b.spec.pids = +p.s('pids-limit')!; e.onChange(); }); };
const prune = (title: string, f: (p: ReturnType<typeof parse>, c: Ctx, e: Engine) => number, warn: string): Sub => async (args, c, e) => { const p = parse(args, { 'force,f': 'b', 'all,a': 'b', 'filter': 'l', 'volumes': 'b' }, `docker ${title} prune [OPTIONS]`, { loose: true }); if (!p.b('force')) { c.out(`${warn.replace('%A', p.b('all') ? 'all images without at least one container associated to them' : 'all dangling images')}\nAre you sure you want to continue? [y/N] y\n`); } const n = f(p, c, e); c.out(`Total reclaimed space: ${size(n)}\n`); e.onChange(); return 0; };
const pruneBoxes = (c: Ctx, e: Engine) => { const l = e.boxes.filter((b) => !b.running && b.state !== 'restarting'); if (l.length) c.out(`Deleted Containers:\n${l.map((b) => `${b.id}\n`).join('')}\n`); for (const b of l) e.remove(b, false); return l.length * 4096; };
const pruneNets = (c: Ctx, e: Engine) => { const l = e.nets.filter((n) => !['bridge', 'host', 'none', 'ingress', 'docker_gwbridge'].includes(n.name) && !e.boxes.some((b) => b.nets.has(n.name) || b.spec.nets.some((x) => x.name === n.name))); if (l.length) c.out(`Deleted Networks:\n${l.map((n) => `${n.name}\n`).join('')}\n`); e.nets = e.nets.filter((n) => !l.includes(n)); return 0; };
const pruneVols = (c: Ctx, e: Engine, all: boolean) => { const l = e.vols.filter((v) => (all || v.anon) && !e.users(v).length); if (l.length) c.out(`Deleted Volumes:\n${l.map((v) => `${v.name}\n`).join('')}\n`); e.vols = e.vols.filter((v) => !l.includes(v)); return l.reduce((s, v) => s + v.files.walk('/').reduce((q, f) => q + v.files.read(f)!.length, 0), 0); };
const pruneImages = (c: Ctx, e: Engine, all: boolean, f: string[] = []) => { const l = e.images.filter((i) => (all || !i.tags.length) && f.every((x) => !x.startsWith('label=') || x.slice(6).split('=')[0] in i.config.labels) && !e.boxes.some((b) => b.spec.image === i)); if (l.length) c.out(`Deleted Images:\n${l.map((i) => `${i.tags.map((t) => `untagged: ${t}\n`).join('')}deleted: sha256:${i.id}\n`).join('')}\n`); e.images = e.images.filter((i) => !l.includes(i)); return l.reduce((s, i) => s + i.content, 0); };
const pruneCache = (e: Engine) => { let n = 0; for (const [k, v] of e.cache) { n += v.size; e.cache.delete(k); } return n; };

// Images

const inUse = (i: Image, e: Engine) => e.boxes.some((b) => b.spec.image === i);
const images: Sub = (args, c, e) => {
  const p = parse(args, { 'all,a': 'b', 'quiet,q': 'b', 'filter,f': 'l', 'format': 's', 'no-trunc': 'b', 'digests': 'b', 'tree': 'b' }, 'docker image ls [OPTIONS] [REPOSITORY[:TAG]]', { loose: true }); let l = e.images.flatMap((i) => (i.tags.length ? i.tags : ['']).map((t) => ({ i, t })));
  const pat = (x: string) => new RegExp(`^${x.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}$`);
  if (p.rest[0]) l = l.filter(({ t }) => pat(p.rest[0]).test(t) || pat(p.rest[0]).test(t.replace(/:[^:/]*$/, '')));
  let bare = p.b('all'); for (const [k, v] of filters(p.l('filter'))) { if (k === 'dangling') { bare = v === 'true'; l = l.filter(({ t }) => (t === '') === (v === 'true')); } if (k === 'reference') l = l.filter(({ t }) => pat(v).test(t) || pat(v).test(t.replace(/:[^:/]*$/, ''))); if (k === 'label') l = l.filter(({ i }) => (v.includes('=') ? i.config.labels[v.split('=')[0]] === v.slice(v.indexOf('=') + 1) : v in i.config.labels)); }
  if (!bare) l = l.filter(({ t }) => t);
  const data = l.map(({ i, t }) => { const at = t.lastIndexOf(':'); return { Image: t || '<untagged>', ID: p.b('no-trunc') ? `sha256:${i.id}` : i.id.slice(0, 12), Repository: t ? t.slice(0, at) : '<none>', Tag: t ? t.slice(at + 1) : '<none>', Digest: i.digest, CreatedSince: `${ago(e.clock.now() - i.created)} ago`, CreatedAt: new Date(i.created).toISOString().replace('T', ' ').slice(0, 19) + ' +0000 UTC', Size: size3(i.disk), at: i.created, disk: size3(i.disk), content: size3(i.content), extra: inUse(i, e) ? ' U  ' : '    ' }; });
  if (p.b('quiet')) { c.out([...new Set([...data].sort((a, b) => b.at - a.at).map((d) => d.ID))].map((x) => `${x}\n`).join('')); return; }
  const fmt = p.s('format'); data.sort((a, b) => a.Image.localeCompare(b.Image));
  if (p.b('digests') && !fmt) { rows(c, data.sort((a, b) => b.at - a.at), [['REPOSITORY', 'Repository'], ['TAG', 'Tag'], ['DIGEST', 'Digest'], ['IMAGE ID', 'ID'], ['CREATED', 'CreatedSince'], ['SIZE', 'Size']], ''); return; }
  if (fmt) { const pub = data.map(({ at: _a, disk: _d, content: _c, extra: _e, ...r }) => r); rows(c, pub, [['REPOSITORY', 'Repository'], ['TAG', 'Tag'], ['IMAGE ID', 'ID'], ['CREATED', 'CreatedSince'], ['SIZE', 'Size'], ['DIGEST', 'Digest']], fmt); return; }
  const w = (f: (d: (typeof data)[number]) => string, h: string) => Math.max(h.length, ...data.map((d) => f(d).length)); const a = w((d) => d.Image, 'IMAGE');
  c.out(`${'IMAGE'.padEnd(a)}   ID             DISK USAGE   CONTENT SIZE   EXTRA\n${data.map((d) => `${d.Image.padEnd(a)}   ${d.ID.padEnd(12)}   ${d.disk.padStart(10)}   ${d.content.padStart(12)}   ${d.extra}\n`).join('')}`);
};
const pullCmd: Sub = async (args, c, e) => { const p = parse(args, { 'quiet,q': 'b', 'all-tags,a': 'b', 'platform': 's' }, 'docker pull [OPTIONS] NAME[:TAG|@DIGEST]', { loose: true }); need(p.rest, 1, 'docker pull', 'docker pull [OPTIONS] NAME[:TAG|@DIGEST]'); const ref = p.rest[0]; const bad = badRef(ref); if (bad) { c.err(`invalid reference format${bad.startsWith('repository') ? `: ${bad}` : ''}\n`); return 1; } if (!/:[^/]*$|@/.test(ref) && !p.b('quiet')) c.out('Using default tag: latest\n'); const got = await e.find(parseRef(ref)); if (typeof got === 'string') throw new Trouble(got, 1); await pull(ref, got.image, got.from, c, e, false, p.b('quiet')); return 0; };
const push: Sub = async (args, c, e) => {
  const p = parse(args, { 'all-tags,a': 'b', 'quiet,q': 'b' }, 'docker push [OPTIONS] NAME[:TAG]', { loose: true }); need(p.rest, 1, 'docker push', 'docker push [OPTIONS] NAME[:TAG]'); const r = parseRef(p.rest[0]); if (!/:[^/]*$/.test(p.rest[0])) c.out('Using default tag: latest\n'); c.out(`The push refers to repository [${r.host}/${r.path}]\n`);
  const im = e.images.find((i) => i.tags.includes(r.short)); if (!im) { c.err(`tag does not exist: ${r.short}\n`); return 1; }
  if (r.host === 'docker.io') { c.err(`push access denied, repository does not exist or may require authorization: server message: insufficient_scope: authorization failed\n(This practice page never signs in anywhere, so nothing can be pushed to Docker Hub from here. Push to a registry that you run on localhost:5000 instead.)\n`); return 1; }
  const s = e.shelf(r.host); if (!s) { c.err(`failed to do request: Head "http://${r.host}/v2/${r.path}/blobs/${im.digest}": dial tcp 127.0.0.1:${r.host.split(':')[1] ?? 80}: connect: connection refused\n`); return 1; }
  const have = new Set([...s[1].values()].flatMap((x) => x.layers)); e.onEvent({ send: ['images', s[0].id], label: r.short, color: 'blue', shape: 'box' }); const l = im.layers;
  for (let k = 0; k <= l.length; k++) { c.live(`${l.map((x, i) => `${x.slice(0, 12)}: ${have.has(x) ? 'Already exists' : i < k ? 'Pushed' : 'Pushing'}`).join('\n')}\n`); await c.sleep(Math.min(250, 900 / l.length)); }
  s[1].set(`${r.path}:${r.tag}`, { ...im, tags: [] }); c.out(`${r.tag}: digest: ${im.digest} size: ${856 + l.length * 150}\n`); e.tell('image', 'push', r.short, r.short); return 0;
};
const tag: Sub = (args, _c, e) => { need(args, 2, 'docker tag', 'docker tag SOURCE_IMAGE[:TAG] TARGET_IMAGE[:TAG]'); const i = e.image(args[0]); if (!i) throw new Trouble(`No such image: ${parseRef(args[0]).short}`, 1); const bad = badRef(args[1]); if (bad) throw new Usage(`Error parsing reference: "${args[1]}" is not a valid repository/tag: ${bad.startsWith('repo') ? `invalid reference format: ${bad}` : bad}\n`, 1); e.addImage(i, parseRef(args[1]).short); e.tell('image', 'tag', i.id, args[1]); };
const rmi: Sub = (args, c, e) => {
  const p = parse(args, { 'force,f': 'b', 'no-prune': 'b' }, 'docker rmi [OPTIONS] IMAGE [IMAGE...]', { loose: true }); need(p.rest, 1, 'docker rmi', 'docker rmi [OPTIONS] IMAGE [IMAGE...]'); let code = 0;
  for (const n of p.rest) {
    const i = e.image(n); const r = parseRef(n); if (!i) { if (!p.b('force')) { c.err(daemon(`No such image: ${r.short}`)); code = 1; } continue; } const named = i.tags.includes(r.short);
    if (named && i.tags.length > 1) { i.tags = i.tags.filter((t) => t !== r.short); c.out(`Untagged: ${r.short}\n`); continue; }
    const u = e.boxes.find((b) => b.spec.image === i); if (u && (!p.b('force') || u.running)) { c.err(daemon(`conflict: unable to delete ${named ? r.short : i.id.slice(0, 12)} (${u.running && p.b('force') ? 'cannot be forced' : 'must be forced'}) - container ${u.id.slice(0, 12)} is using its referenced image ${i.id.slice(0, 12)}`)); code = 1; continue; }
    if (!named && i.tags.length > 1 && !p.b('force')) { c.err(daemon(`conflict: unable to delete ${n} (must be forced) - image is referenced in multiple repositories`)); code = 1; continue; }
    for (const t of i.tags) c.out(`Untagged: ${t}\n`); c.out(`Deleted: sha256:${i.id}\n`); e.images = e.images.filter((x) => x !== i); e.tell('image', 'delete', i.id, n);
  } return code;
};
const history: Sub = (args, c, e) => {
  const p = parse(args, { 'no-trunc': 'b', 'quiet,q': 'b', 'format': 's', 'human,H': 'b' }, 'docker history [OPTIONS] IMAGE', { loose: true }); need(p.rest, 1, 'docker history', 'docker history [OPTIONS] IMAGE'); const i = e.image(p.rest[0]); if (!i) throw new Trouble(`No such image: ${parseRef(p.rest[0]).short}`, 1); const whole = p.b('no-trunc');
  const l = [...i.history].reverse().map((h, k) => ({ ID: k ? '<missing>' : whole ? `sha256:${i.id}` : i.id.slice(0, 12), CreatedSince: `${ago(e.clock.now() - h.at)} ago`, CreatedAt: stamp(h.at), CreatedBy: whole ? h.by : cut(h.by, 45), Size: size3(h.size), Comment: h.comment ?? '' })); rows(c, l, [['IMAGE', 'ID'], ['CREATED', 'CreatedSince'], ['CREATED BY', 'CreatedBy'], ['SIZE', 'Size'], ['COMMENT', 'Comment']], p.s('format'), p.b('quiet') ? 'ID' : undefined);
};
const save: Sub = (args, c, e) => { const p = parse(args, { 'output,o': 's', 'platform': 's' }, 'docker save [OPTIONS] IMAGE [IMAGE...]', { loose: true }); need(p.rest, 1, 'docker save', 'docker save [OPTIONS] IMAGE [IMAGE...]'); const list = p.rest.map((n) => { const i = e.image(n); if (!i) throw new Trouble(`reference does not exist`, 1); return { ...i, files: i.files.all(), tags: [parseRef(n).short] }; }); const out = p.s('output'); const text = `IMAGETAR${JSON.stringify(list)}`; if (out) { c.fs.write(c.sh.path(out), text); return 0; } if (!c.piped) { c.err('cowardly refusing to save to a terminal. Use the -o flag or redirect\n'); return 1; } c.out(text); return 0; };
const load: Sub = async (args, c, e) => { const p = parse(args, { 'input,i': 's', 'quiet,q': 'b' }, 'docker load [OPTIONS]', { loose: true }); const f = p.s('input'); const t = f ? c.fs.read(c.sh.path(f)) : c.stdin; if (t === undefined) { c.err(`open ${f}: no such file or directory\n`); return 1; } if (!t.startsWith('IMAGETAR')) { c.err(t ? daemon('unrecognized image format') : 'requested load from stdin, but stdin is empty\n'); return 1; } const { Files } = await import('../core/files'); for (const i of JSON.parse(t.slice(8)) as (Omit<Image, 'files'> & { files: Record<string, string> })[]) { const tags = i.tags; const im = e.addImage({ ...i, tags: [], files: new Files(i.files) }); for (const g of tags) { e.addImage(im, g); c.out(`Loaded image: ${g}\n`); } } return 0; };
const exportBox: Sub = (args, c, e) => { const p = parse(args, { 'output,o': 's' }, 'docker export [OPTIONS] CONTAINER', { loose: true }); need(p.rest, 1, 'docker export', 'docker export [OPTIONS] CONTAINER'); const b = e.box(p.rest[0]); const t = `TAR${JSON.stringify(Object.fromEntries(Object.entries(b.fs.flat().all()).filter(([k]) => !k.endsWith('/')).map(([k, v]) => [k.slice(1), v])))}`; const o = p.s('output'); if (o) c.fs.write(c.sh.path(o), t); else if (c.piped) c.out(t); else { c.err('cowardly refusing to save to a terminal. Use the -o flag or redirect\n'); return 1; } return 0; };
const search: Sub = (args, c) => { const known: [string, string, string, string][] = [['nginx', 'Official build of Nginx.', '21450', '[OK]'], ['redis', 'Redis is the world’s fastest data platform f…', '13780', '[OK]'], ['postgres', 'The PostgreSQL object-relational database sy…', '14920', '[OK]'], ['node', 'Node.js is a JavaScript-based platform for s…', '14210', '[OK]'], ['python', 'Python is an interpreted, interactive, objec…', '10390', '[OK]'], ['alpine', 'A minimal Docker image based on Alpine Linux…', '11690', '[OK]'], ['ubuntu', 'Ubuntu is a Debian-based Linux operating sys…', '17820', '[OK]']]; const q = args.find((a) => !a.startsWith('-')) ?? ''; c.out(table([['NAME', 'DESCRIPTION', 'STARS', 'OFFICIAL'], ...known.filter((k) => k[0].includes(q)).map((k) => [k[0], k[1].padEnd(45), k[2], k[3]])])); };

const buildCmd: Sub = async (args, c, e) => {
  const p = parse(args, { 'tag,t': 'l', 'file,f': 's', 'build-arg': 'l', 'target': 's', 'no-cache': 'b', 'pull': 'b', 'quiet,q': 'b', 'progress': 's', 'secret': 'l', 'label': 'l', 'platform': 's', 'load': 'b', 'push': 'b', 'check': 'b', 'debug,D': 'b', 'output,o': 'l', 'cache-from': 'l', 'cache-to': 'l', 'provenance': 's', 'sbom': 's', 'build-context': 'l', 'builder': 's', 'network': 's', 'no-cache-filter': 'l', 'call': 's', 'ssh': 'l', 'iidfile': 's', 'annotation': 'l', 'attest': 'l', 'metadata-file': 's' }, 'docker buildx build [OPTIONS] PATH | URL | -', { loose: true });
  if (p.rest.length !== 1) { c.err("ERROR: docker: 'docker buildx build' requires 1 argument\n\nUsage:  docker buildx build [OPTIONS] PATH | URL | -\n\nRun 'docker buildx build --help' for more information\n"); return 1; }
  const no = ['platform', 'push', 'output', 'cache-to', 'cache-from', 'sbom', 'provenance', 'attest'].find((x) => p.has(x)); if (no) { c.err(`This practice page doesn't simulate --${no}. The practice terminal in your codespace runs the real builder.\n`); return 1; }
  const at = p.rest[0]; if (/^(https?:|git@|git:)/.test(at)) { c.err("This practice page can't fetch a build from the internet. Build from a folder here instead.\n"); return 1; }
  const dir = at === '-' ? '' : c.sh.path(at); if (at !== '-' && !c.fs.isDir(dir)) { c.err(`ERROR: failed to build: unable to prepare context: path "${at}" not found\n`); return 1; }
  const f = p.s('file'); const file = f === '-' ? '-' : f ?? 'Dockerfile'; const path = f ? c.sh.path(f) : join(dir, 'Dockerfile'); const text = at === '-' || f === '-' ? c.stdin : c.fs.read(path);
  if (text === undefined) { c.err(`ERROR: failed to build: failed to solve: failed to read dockerfile: open ${file.split('/').pop()}: no such file or directory\n`); return 1; }
  const { Files } = await import('../core/files'); const ctx = new Files(); if (dir) { for (const x of c.fs.walk(dir)) ctx.write(x.slice(dir === '/' ? 0 : dir.length), c.fs.read(x)!); const go = (d: string) => { for (const n of c.fs.list(join(dir, d))) if (n.endsWith('/')) { ctx.mkdir(join(d, n)); go(join(d, n)); } }; go('/'); }
  const secrets: Record<string, string> = {}; for (const s of p.l('secret')) { const m = Object.fromEntries(s.split(',').map((x) => x.split('='))) as Record<string, string>; const src = m.src ?? m.source; const v = m.env ? c.env[m.env] : src ? c.fs.read(c.sh.path(src)) : c.env[m.id]; if (v === undefined) { c.err(`ERROR: failed to build: failed to stat ${src ? c.sh.path(src) : m.id}: no such file or directory\n`); return 1; } secrets[m.id] = v; }
  const contexts: Record<string, InstanceType<typeof Files> | string> = {};
  for (const x of p.l('build-context')) {
    const i = x.indexOf('='); if (i < 0) { c.err(`ERROR: failed to build: invalid context value: ${x}, expected key=value\n`); return 1; } const v = x.slice(i + 1); if (v.startsWith('docker-image://')) { contexts[x.slice(0, i)] = v.slice(15); continue; }
    if (/^(https?:|git@|git:)/.test(v)) { c.err("This practice page can't fetch a context from the internet. Name a folder here instead.\n"); return 1; }
    const d = c.sh.path(v); if (!c.fs.isDir(d)) { c.err(`ERROR: failed to build: unable to prepare context: path "${v}" not found\n`); return 1; } const f2 = new Files(); for (const y of c.fs.walk(d)) f2.write(y.slice(d === '/' ? 0 : d.length), c.fs.read(y)!); contexts[x.slice(0, i)] = f2;
  }
  const quiet = p.b('quiet');
  try {
    if (p.b('check')) { const { parseDockerfile } = await import('./build'); const w = lintText(parseDockerfile(text, file), text, file); const n = w.split('\nWARNING: ').length; c.out(w ? `Check complete, ${n} warning${n > 1 ? 's have' : ' has'} been found!\n\n${w}` : 'Check complete, no warnings found.\n'); return w ? 1 : 0; }
    const r = await build(e, { contexts, ...(!quiet && ['plain', 'rawjson'].includes(p.s('progress') ?? '') ? { each: (t: string) => c.err(t) } : {}), context: dir ? ctx : null, dockerfile: text, file: file.split('/').pop()!, tags: p.l('tag'), args: envList(p.l('build-arg'), c.env), target: p.s('target'), noCache: p.b('no-cache'), pull: p.b('pull'), secrets, labels: envList(p.l('label'), {}), show: (t) => { if (!quiet) c.live(t); }, wait: (ms) => c.sleep(ms), alive: () => !c.sh.stopped });
    if (quiet) c.out(`sha256:${r.image.id}\n`); else if (r.warnings.length) c.err(`\n ${r.warnings.length} warning${r.warnings.length > 1 ? 's' : ''} found (use docker --debug to expand):\n${r.warnings.map((w) => ` - ${w.rule}: ${w.text} (line ${w.line})\n`).join('')}`);
    if (!p.l('tag').length && !quiet) c.err('\n'); return 0;
  } catch (x) { if (!(x instanceof BuildTrouble)) throw x; c.err(x.message); return 1; }
};

// Volumes, networks, the system

const volume: Record<string, Sub> = {
  create: (args, c, e) => { const p = parse(args, { 'driver,d': 's', 'label': 'l', 'name': 's', 'opt,o': 'l' }, 'docker volume create [OPTIONS] [VOLUME]', { loose: true }); const n = p.rest[0] ?? p.s('name'); if (n && !/^[a-zA-Z0-9][a-zA-Z0-9_.-]+$/.test(n)) throw new Trouble(n.length < 2 ? 'create ' + n + ': volume name is too short, names should be at least two alphanumeric characters' : `create ${n}: "${n}" includes invalid characters for a local volume name, only "[a-zA-Z0-9][a-zA-Z0-9_.-]" are allowed. If you intended to pass a host directory, use absolute path`, 1); c.out(`${e.volume(n ?? freshId(), envList(p.l('label'), {}), !n).name}\n`); },
  ls: (args, c, e) => { const p = parse(args, { 'quiet,q': 'b', 'filter,f': 'l', 'format': 's' }, 'docker volume ls [OPTIONS]', { loose: true }); let l = [...e.vols]; for (const [k, v] of filters(p.l('filter'))) l = l.filter((x) => (k === 'dangling' ? !e.users(x).length === (v === 'true') : k === 'name' ? x.name.includes(v) : k === 'label' ? v.split('=')[0] in x.labels : true)); l.sort((a, b) => a.name.localeCompare(b.name)); const d = l.map((v) => ({ Driver: v.driver, Name: v.name, Scope: 'local', Labels: Object.entries(v.labels).map((x) => x.join('=')).join(','), Mountpoint: `/var/lib/docker/volumes/${v.name}/_data` })); if (p.b('quiet') || p.s('format')) { rows(c, d, [['DRIVER', 'Driver'], ['VOLUME NAME', 'Name']], p.s('format'), p.b('quiet') ? 'Name' : undefined); return; } c.out(`DRIVER    VOLUME NAME\n${d.map((v) => `${v.Driver.padEnd(10)}${v.Name}\n`).join('')}`); },
  inspect: (args, c, e) => { const p = parse(args, { 'format,f': 's' }, 'docker volume inspect [OPTIONS] VOLUME [VOLUME...]', { loose: true }); need(p.rest, 1, 'docker volume inspect', 'docker volume inspect [OPTIONS] VOLUME [VOLUME...]'); return show(p.rest, p.s('format'), c, (n) => { const v = e.vols.find((x) => x.name === n); return v && { CreatedAt: `${stamp(v.created).slice(0, 19)}Z`, Driver: 'local', Labels: Object.keys(v.labels).length ? v.labels : null, Mountpoint: `/var/lib/docker/volumes/${v.name}/_data`, Name: v.name, Options: null, Scope: 'local' }; }, (n) => daemon(`get ${n}: no such volume`)); },
  rm: (args, c, e) => { const p = parse(args, { 'force,f': 'b' }, 'docker volume rm [OPTIONS] VOLUME [VOLUME...]', { loose: true }); need(p.rest, 1, 'docker volume rm', 'docker volume rm [OPTIONS] VOLUME [VOLUME...]'); return each(p.rest, c, (n) => { const v = e.vols.find((x) => x.name === n); if (!v) { if (p.b('force')) return; throw new Trouble(`get ${n}: no such volume`); } const u = e.users(v); if (u.length) throw new Trouble(`remove ${n}: volume is in use - [${u.map((b) => b.id).join(', ')}]`); e.vols = e.vols.filter((x) => x !== v); e.tell('volume', 'destroy', n, n); }); },
  prune: prune('volume', (p, c, e) => pruneVols(c, e, p.b('all')), 'WARNING! This will remove anonymous local volumes not used by at least one container.'),
};
const network: Record<string, Sub> = {
  create: (args, c, e) => { const p = parse(args, { 'driver,d': 's', 'internal': 'b', 'subnet': 'l', 'gateway': 'l', 'ip-range': 'l', 'label': 'l', 'attachable': 'b', 'opt,o': 'l', 'ipv6': 'b' }, 'docker network create [OPTIONS] NETWORK', { loose: true }); need(p.rest, 1, 'docker network create', 'docker network create [OPTIONS] NETWORK'); const n = p.rest[0]; if (e.nets.some((x) => x.name === n)) throw new Trouble(`network with name ${n} already exists`, 1); const d = p.s('driver') ?? 'bridge'; if (['macvlan', 'ipvlan'].includes(d)) { c.err(`This practice page doesn't simulate the ${d} driver.\n`); return 1; } if (d === 'overlay' && !e.nets.some((x) => x.name === 'ingress')) throw new Trouble('This node is not a swarm manager. Use "docker swarm init" or "docker swarm join" to connect this node to swarm and try again.', 1); if (!['bridge', 'overlay'].includes(d)) throw new Trouble(`could not find plugin ${d} in v2 plugin registry: plugin not found`, 1); const s = p.s('subnet'); if (d === 'overlay' && e.swarm) { if (e.swarm.me(e)?.role !== 'manager') throw new Trouble('Cannot create a multi-host network from a worker node. Please create the network from a manager node.', 1); c.out(`${e.swarm.network(n, { internal: p.b('internal'), labels: envList(p.l('label'), {}), attachable: p.b('attachable') }).id}\n`); return 0; } const net = e.network(n, { driver: d, internal: p.b('internal'), labels: envList(p.l('label'), {}), attachable: p.b('attachable'), scope: d === 'overlay' ? 'swarm' : 'local', ...(s ? { base: s.split('.').slice(0, 2).join('.'), subnet: s } : {}) }); c.out(`${net.id}\n`); return 0; },
  ls: (args, c, e) => { const p = parse(args, { 'quiet,q': 'b', 'filter,f': 'l', 'format': 's', 'no-trunc': 'b' }, 'docker network ls [OPTIONS]', { loose: true }); let l = [...e.nets].sort((a, b) => a.name.localeCompare(b.name)); for (const [k, v] of filters(p.l('filter'))) l = l.filter((n) => (k === 'driver' ? n.driver === v : k === 'name' ? n.name.includes(v) : k === 'type' ? (v === 'custom') !== ['bridge', 'host', 'none'].includes(n.name) : true)); const d = l.map((n) => ({ ID: p.b('no-trunc') ? n.id : n.id.slice(0, 12), Name: n.name, Driver: n.driver, Scope: n.scope, Internal: String(n.internal) })); rows(c, d, [['NETWORK ID', 'ID'], ['NAME', 'Name'], ['DRIVER', 'Driver'], ['SCOPE', 'Scope']], p.s('format'), p.b('quiet') ? 'ID' : undefined); },
  inspect: (args, c, e) => { const p = parse(args, { 'format,f': 's', 'verbose,v': 'b' }, 'docker network inspect [OPTIONS] NETWORK [NETWORK...]', { loose: true }); need(p.rest, 1, 'docker network inspect', 'docker network inspect [OPTIONS] NETWORK [NETWORK...]'); return show(p.rest, p.s('format'), c, (s) => { const n = e.net(s); return n && { Name: n.name, Id: n.id, Created: stamp(n.created), Scope: n.scope, Driver: n.driver, EnableIPv4: true, EnableIPv6: false, IPAM: { Driver: 'default', Options: {}, Config: n.base ? [{ Subnet: n.subnet ?? `${n.base}.0.0/16`, Gateway: `${n.base}.0.1` }] : [] }, Internal: n.internal, Attachable: !!n.attachable, Ingress: n.name === 'ingress', Containers: Object.fromEntries(e.members(n).map((b) => [b.id, { Name: b.name, EndpointID: b.id.split('').reverse().join(''), MacAddress: mac(b.nets.get(n.name)!.ip), IPv4Address: b.nets.get(n.name)!.ip ? `${b.nets.get(n.name)!.ip}/16` : '', IPv6Address: '' }])), Options: {}, Labels: n.labels }; }, (n) => daemon(`network ${n} not found`)); },
  connect: (args, _c, e) => { const p = parse(args, { 'alias': 'l', 'ip': 's' }, 'docker network connect [OPTIONS] NETWORK CONTAINER', { loose: true }); need(p.rest, 2, 'docker network connect', 'docker network connect [OPTIONS] NETWORK CONTAINER'); const n = e.net(p.rest[0]); if (!n) throw new Trouble(`network ${p.rest[0]} not found`, 1); const b = e.box(p.rest[1]); if (b.nets.has(n.name) || (!b.running && b.spec.nets.some((x) => x.name === n.name))) throw new Trouble(`endpoint with name ${b.name} already exists in network ${n.name}`, 1); if (!b.spec.nets.length) b.spec.nets.push({ name: 'bridge', aliases: [] }); b.spec.nets.push({ name: n.name, aliases: p.l('alias') }); if (b.running) e.join(b, n.name, p.l('alias'), p.s('ip')); e.tell('network', 'connect', n.id, n.name, `container=${b.id}, name=${n.name}`); },
  disconnect: (args, _c, e) => { const p = parse(args, { 'force,f': 'b' }, 'docker network disconnect [OPTIONS] NETWORK CONTAINER', { loose: true }); need(p.rest, 2, 'docker network disconnect', 'docker network disconnect [OPTIONS] NETWORK CONTAINER'); const n = e.net(p.rest[0]); if (!n) throw new Trouble(`network ${p.rest[0]} not found`, 1); const b = e.box(p.rest[1]); if (!b.nets.has(n.name)) throw new Trouble(`container ${b.id} is not connected to network ${n.name}`, 1); b.nets.delete(n.name); if (!b.spec.nets.length) b.spec.nets.push({ name: 'none', aliases: [] }); b.spec.nets = b.spec.nets.filter((x) => x.name !== n.name); if (!b.spec.nets.length) b.spec.nets.push({ name: 'none', aliases: [] }); e.tell('network', 'disconnect', n.id, n.name, `container=${b.id}, name=${n.name}`); },
  rm: async (args, c, e) => { const names = args.filter((a) => a !== '-f' && a !== '--force'); need(names, 1, 'docker network rm', 'docker network rm NETWORK [NETWORK...]'); const code = await each(names, c, (s) => { const n = e.net(s); if (!n) throw new Trouble(`network ${s} not found`); if (['bridge', 'host', 'none'].includes(n.name)) throw new Trouble(`${n.name} is a pre-defined network and cannot be removed`); const m = e.members(n); if (m.length) throw new Trouble(`error while removing network: network ${n.name} has active endpoints (${m.map((b) => `name:"${b.name}" id:"${b.id.slice(-12)}"`).join(', ')})`); if (n.driver === 'overlay' && e.swarm) { const u = e.swarm.services.filter((x) => x.want.nets.some((y) => y.name === n.name)); if (u.length) throw new Trouble(`rpc error: code = FailedPrecondition desc = network ${n.id} is in use by service ${u[0].id}`); e.swarm.drop(n); } e.nets = e.nets.filter((x) => x !== n); e.tell('network', 'destroy', n.id, n.name); }); if (code) c.err('exit status 1\n'); return code; },
  prune: prune('network', (_p, c, e) => pruneNets(c, e), 'WARNING! This will remove all custom networks not used by at least one container.'),
};
const mac = (ip: string) => (ip ? `02:42:${ip.split('.').map((x) => (+x).toString(16).padStart(2, '0')).join(':')}` : '');

const system: Record<string, Sub> = {
  df: (args, c, e) => {
    const im = e.images.filter((i) => inUse(i, e)); const di = e.images.reduce((s, i) => s + i.disk, 0); const ui = im.reduce((s, i) => s + i.disk, 0); const bs = e.boxes.map((b) => 4096 + b.fs.changes().filter(([k]) => k !== 'D').reduce((s, [, p]) => s + (b.fs.read(p)?.length ?? 0), 0)); const run = e.boxes.filter((b) => b.running); const sum = (l: number[]) => l.reduce((a, b) => a + b, 0); const vs = e.vols.map((v) => v.files.walk('/').reduce((q, f) => q + v.files.read(f)!.length, 0)); const vf = e.vols.map((v, i) => (e.users(v).length ? 0 : vs[i])); const cs = [...e.cache.values()].map((x) => x.size); const pct = (a: number, b: number) => (b ? ` (${Math.floor((a / b) * 100)}%)` : ''); const rec = sum(e.boxes.map((b, i) => (b.running ? 0 : bs[i])));
    if (args.includes('-v') || args.includes('--verbose')) { c.out('Images space usage:\n\n'); images([], c, e); c.out('\nContainers space usage:\n\n'); ps(['-a', '-s'], c, e); c.out('\nLocal Volumes space usage:\n\n'); c.out(table([['VOLUME NAME', 'LINKS', 'SIZE'], ...e.vols.map((v, i) => [v.name, String(e.users(v).length), size(vs[i])])])); return; }
    const line = (l: string[]) => `${l[0].padEnd(16)}${l[1].padEnd(10)}${l[2].padEnd(10)}${l[3].padEnd(10)}${l[4]}\n`; c.out(line(['TYPE', 'TOTAL', 'ACTIVE', 'SIZE', 'RECLAIMABLE']) + line(['Images', String(e.images.length), String(im.length), size(di), `${size(di - ui)}${pct(di - ui, di)}`]) + line(['Containers', String(e.boxes.length), String(run.length), size(sum(bs)), `${size(rec)}${pct(rec, sum(bs))}`]) + line(['Local Volumes', String(e.vols.length), String(e.vols.filter((v) => e.users(v).length).length), size(sum(vs)), `${size(sum(vf))}${pct(sum(vf), sum(vs))}`]) + line(['Build Cache', String(cs.length), '0', size(sum(cs)), size(sum(cs))]));
  },
  prune: prune('system', (p, c, e) => { let n = pruneBoxes(c, e); pruneNets(c, e); if (p.b('volumes')) n += pruneVols(c, e, false); n += pruneImages(c, e, p.b('all')); return n + pruneCache(e); }, 'WARNING! This will remove:\n  - all stopped containers\n  - all networks not used by at least one container\n  - %A\n  - unused build cache\n'),
  info: (a, c, e) => info(a, c, e), events: (a, c, e) => events(a, c, e),
};
const events: Sub = async (args, c, e) => { const p = parse(args, { 'since': 's', 'until': 's', 'filter,f': 'l', 'format': 's' }, 'docker events [OPTIONS]', { loose: true }); let l = e.events; const s = p.s('since'); if (s) { const t = /^\d+[smh]/.test(s) ? e.clock.now() - secs(s) : Date.parse(s); l = l.filter((x) => x.t >= t); } else l = []; for (const [k, v] of filters(p.l('filter'))) l = l.filter((x) => (k === 'container' ? x.name === v || x.id.startsWith(v) : k === 'event' ? x.what === v : k === 'type' ? x.kind === v : true)); const line = (x: (typeof e.events)[number]) => (p.s('format') ? `${gotpl(p.s('format')!, { Type: x.kind, Action: x.what, Actor: { ID: x.id, Attributes: { name: x.name } }, Time: Math.floor(x.t / 1000) })}\n` : `${stamp(x.t)} ${x.kind} ${x.what} ${x.id}${x.more ? ` (${x.more})` : ''}\n`); c.out(l.map(line).join('')); if (!p.s('until') && !c.sh.clock.fast) { let n = e.events.length; while (!c.sh.stopped) { await c.sleep(400); c.out(e.events.slice(n).map(line).join('')); n = e.events.length; } } return 0; };
const info = (a: string[], c: Ctx, e: Engine) => { const r = e.boxes.filter((b) => b.state === 'running').length; const z = e.boxes.filter((b) => b.state === 'paused').length; const f = parse(a, { 'format,f': 's' }, 'docker info [OPTIONS]', { loose: true }).s('format'); if (f) { c.out(`${gotpl(f, { Containers: e.boxes.length, ContainersRunning: r, ContainersPaused: z, ContainersStopped: e.boxes.length - r - z, Images: e.images.length, Driver: 'overlayfs', LoggingDriver: 'json-file', CgroupDriver: 'systemd', CgroupVersion: '2', ServerVersion: '29.10.2', NCPU: 4, MemTotal: 8142848 * 1024, OSType: 'linux', Architecture: 'x86_64', Name: e.hostname, DefaultRuntime: 'runc', LiveRestoreEnabled: false, DockerRootDir: '/var/lib/docker', SecurityOptions: ['name=seccomp,profile=builtin', 'name=cgroupns'], Swarm: { LocalNodeState: e.swarm ? 'active' : 'inactive' } })}\n`); return; } c.out(`Client: Docker Engine - Community\n Version:    29.10.2\n Context:    default\n Debug Mode: false\n\nServer:\n Containers: ${e.boxes.length}\n  Running: ${r}\n  Paused: ${z}\n  Stopped: ${e.boxes.length - r - z}\n Images: ${e.images.length}\n Server Version: 29.10.2\n Storage Driver: overlayfs\n  driver-type: io.containerd.snapshotter.v1\n Logging Driver: json-file\n Cgroup Driver: systemd\n Cgroup Version: 2\n Swarm: ${e.nets.some((n) => n.name === 'ingress') ? 'active' : 'inactive'}\n Runtimes: io.containerd.runc.v2 runc\n Default Runtime: runc\n Security Options:\n  seccomp\n   Profile: builtin\n  cgroupns\n Operating System: Practice page (simulated)\n OSType: linux\n Architecture: x86_64\n CPUs: 4\n Total Memory: 7.766GiB\n Name: ${e.hostname}\n Docker Root Dir: /var/lib/docker\n`); };
const version: Sub = (args, c) => { if (args[0]?.startsWith('--format') || args[0] === '-f') { const f = args[0].includes('=') ? args[0].split('=').slice(1).join('=') : args[1]; c.out(`${gotpl(f, { Client: { Version: '29.10.2', ApiVersion: '1.57' }, Server: { Version: '29.10.2', APIVersion: '1.57' } })}\n`); return; } c.out('Client: Docker Engine - Community\n Version:           29.10.2\n API version:       1.57\n OS/Arch:           linux/amd64\n Context:           default\n\nServer: Docker Engine - Community\n Engine:\n  Version:          29.10.2\n  API version:      1.57 (minimum version 1.40)\n  OS/Arch:          linux/amd64\n  Experimental:     false\n containerd:\n  Version:          v2.4.3\n runc:\n  Version:          1.5.3\n'); };

// Inspect

export function boxJson(b: Box, e: Engine) {
  const s = b.spec; const list = (l: string[]) => (l.length ? l : null); const ports: Record<string, unknown> = {}; for (const x of b.running ? b.config.ports : []) ports[x] = null; for (const p of b.ports) (ports[`${p.port}/${p.proto}`] as unknown[] | null) = [...((ports[`${p.port}/${p.proto}`] as unknown[]) ?? []), { HostIp: p.ip || '0.0.0.0', HostPort: String(p.host) }];
  return {
    Id: b.id, Created: stamp(b.created), Path: b.argv[0], Args: b.argv.slice(1),
    State: { Status: b.state, Running: b.running || b.state === 'restarting', Paused: b.state === 'paused', Restarting: b.state === 'restarting', OOMKilled: b.oom, Dead: false, Pid: b.running ? b.outer + 1 : 0, ExitCode: b.code, Error: b.error, StartedAt: stamp(b.started), FinishedAt: stamp(b.finished), ...(b.health ? { Health: { Status: b.health.status, FailingStreak: b.health.fails, Log: b.health.log.map((l) => ({ ExitCode: l.code, Output: l.out })) } } : {}) },
    Image: `sha256:${s.image.id}`, Name: `/${b.name}`, RestartCount: b.restarts, Driver: 'overlayfs', Platform: 'linux', LogPath: `/var/lib/docker/containers/${b.id}/${b.id}-json.log`,
    HostConfig: { Binds: list(s.mounts.filter((m) => m.type !== 'tmpfs' && (m.name || m.src)).map((m) => `${m.name || m.src}:${m.dst}${m.ro ? ':ro' : ''}`)), LogConfig: { Type: s.logDriver ?? 'json-file', Config: s.logOpts ?? {} }, NetworkMode: s.nets[0]?.name ?? 'bridge', PortBindings: Object.fromEntries(s.publish.map((p) => [`${p.port}/${p.proto}`, [{ HostIp: p.ip, HostPort: p.host ? String(p.host) : '' }]])), RestartPolicy: { Name: s.policy.name, MaximumRetryCount: s.policy.max }, AutoRemove: !!s.rm, CapAdd: list(s.capAdd), CapDrop: list(s.capDrop), Privileged: !!s.privileged, ReadonlyRootfs: !!s.readonly, SecurityOpt: list(s.security), Memory: s.memory, NanoCpus: Math.round(s.cpus * 1e9), PidsLimit: s.pids || null, Init: s.init ?? null },
    Mounts: s.mounts.map((m) => ({ Type: m.type, ...(m.name ? { Name: m.name } : {}), Source: m.type === 'volume' ? `/var/lib/docker/volumes/${m.name}/_data` : m.src, Destination: m.dst, ...(m.type === 'volume' ? { Driver: 'local' } : {}), Mode: m.ro ? 'ro' : '', RW: !m.ro, Propagation: m.type === 'bind' ? 'rprivate' : '' })),
    Config: { Hostname: b.hostname, User: b.config.user, ExposedPorts: Object.fromEntries(b.config.ports.map((p) => [p, {}])), Tty: !!s.tty, OpenStdin: !!s.interactive, Env: b.config.env, Cmd: list(b.config.cmd), ...(b.config.health ? { Healthcheck: { Test: b.config.health.test, Interval: b.config.health.interval * 1e6, Timeout: b.config.health.timeout * 1e6, Retries: b.config.health.retries } } : {}), Image: s.ref, WorkingDir: b.config.dir, Entrypoint: list(b.config.entry), Labels: b.config.labels, ...(b.config.stop ? { StopSignal: b.config.stop } : {}) },
    NetworkSettings: { SandboxID: '', Ports: ports, Networks: Object.fromEntries((b.nets.size ? [...b.nets] : (s.nets.length ? s.nets : [{ name: 'bridge', aliases: [] }]).map((n) => [n.name, { ip: '', aliases: n.aliases }] as const)).map(([n, a]) => [n, { Aliases: a.aliases.length ? a.aliases : null, MacAddress: mac(a.ip), NetworkID: e.net(n)?.id ?? '', EndpointID: a.ip ? b.id : '', Gateway: a.ip ? `${a.ip.split('.').slice(0, 2).join('.')}.0.1` : '', IPAddress: a.ip, IPPrefixLen: a.ip ? 16 : 0, DNSNames: ['bridge', 'host', 'none'].includes(n) ? null : [b.name, ...a.aliases, b.id.slice(0, 12)] }])) },
  };
}
export const imageJson = (i: Image) => ({ Id: `sha256:${i.id}`, RepoTags: i.tags, RepoDigests: i.tags.map((t) => `${t.replace(/:[^:/]*$/, '')}@${i.digest}`), Comment: 'buildkit.dockerfile.v0', Created: stamp(i.created), Config: { ...(i.config.user ? { User: i.config.user } : {}), ...(i.config.ports.length ? { ExposedPorts: Object.fromEntries(i.config.ports.map((p) => [p, {}])) } : {}), ...(i.config.volumes?.length ? { Volumes: Object.fromEntries(i.config.volumes.map((v) => [v, {}])) } : {}), Env: i.config.env, Cmd: i.config.cmd.length ? i.config.cmd : null, ...(i.config.health ? { Healthcheck: { Test: i.config.health.test, Interval: i.config.health.interval * 1e6 } } : {}), ...(i.config.volumes.length ? { Volumes: Object.fromEntries(i.config.volumes.map((v) => [v, {}])) } : {}), WorkingDir: i.config.dir, Entrypoint: i.config.entry.length ? i.config.entry : null, Labels: Object.keys(i.config.labels).length ? i.config.labels : null, ...(i.config.stop ? { StopSignal: i.config.stop } : {}) }, Architecture: i.arch, Os: 'linux', Size: i.content, RootFS: { Type: 'layers', Layers: i.layers.map((l) => `sha256:${l}`) }, Metadata: { LastTagTime: stamp(i.tagged ?? 0) } });
/** Prints objects as JSON or through a template, and says what is missing. */
export function show(names: string[], fmt: string | undefined, c: Ctx, find: (n: string) => object | undefined, lost: (n: string) => string): number { const got: object[] = []; const bad: string[] = []; for (const n of names) { const o = find(n); if (o) got.push(o); else bad.push(n); } let code = bad.length ? 1 : 0; if (fmt) { for (const g of got) { try { c.out(`${fmt === 'json' ? JSON.stringify(g) : gotpl(fmt, g)}\n`); } catch (x) { if (!(x instanceof TemplateTrouble)) throw x; c.err(`\ntemplate parsing error: template: :1: executing "" at <${fmt.match(/\{\{\s*(?:json\s+)?([^}\s]+)/)?.[1] ?? ''}>: ${x.message}\n`); code = 1; } } } else c.out(`${JSON.stringify(got, null, 4)}\n`); for (const n of bad) c.err(lost(n)); return code; }
const inspect: Sub = (args, c, e) => { const p = parse(args, { 'format,f': 's', 'type': 's', 'size,s': 'b' }, 'docker inspect [OPTIONS] NAME|ID [NAME|ID...]', { loose: true }); need(p.rest, 1, 'docker inspect', 'docker inspect [OPTIONS] NAME|ID [NAME|ID...]'); const t = p.s('type'); return show(p.rest, p.s('format'), c, (n) => { const b = !t || t === 'container' ? e.peek(n) : undefined; if (b) return boxJson(b, e); const i = !t || t === 'image' ? e.image(n) : undefined; if (i) return imageJson(i); const v = !t || t === 'volume' ? e.vols.find((x) => x.name === n) : undefined; if (v) return { Name: v.name, Driver: 'local', Mountpoint: `/var/lib/docker/volumes/${v.name}/_data`, Scope: 'local' }; const w = !t || t === 'network' ? e.net(n) : undefined; return w ? { Name: w.name, Id: w.id, Driver: w.driver, Scope: w.scope } : undefined; }, (n) => `error: no such object: ${n}\n`); };
const inspectImage: Sub = (args, c, e) => { const p = parse(args, { 'format,f': 's', 'platform': 's' }, 'docker image inspect [OPTIONS] IMAGE [IMAGE...]', { loose: true }); need(p.rest, 1, 'docker image inspect', 'docker image inspect [OPTIONS] IMAGE [IMAGE...]'); return show(p.rest, p.s('format'), c, (n) => { const i = e.image(n); return i && imageJson(i); }, (n) => daemon(`No such image: ${parseRef(n).short}`)); };
const inspectBox: Sub = (args, c, e) => { const p = parse(args, { 'format,f': 's', 'size,s': 'b' }, 'docker container inspect [OPTIONS] CONTAINER [CONTAINER...]', { loose: true }); return show(p.rest, p.s('format'), c, (n) => { const b = e.peek(n); return b && boxJson(b, e); }, (n) => daemon(`No such container: ${n}`)); };

const attach: Sub = async (args, c, e) => { const b = e.box(args.filter((a) => !a.startsWith('-'))[0] ?? ''); if (!b.running) { c.err('cannot attach to a stopped container, start it first\n'); return 1; } if ((await follow(b, c)) === 'stopped') await e.kill(b, 'SIGINT'); return 0; };
const off = (what: string): Sub => (_a, c) => { c.err(`This practice page doesn't simulate docker ${what}. The practice terminal in your codespace runs the real Docker.\n`); return 1; };
const container: Record<string, Sub> = { run, create, start, stop, restart, kill, rm, ls: ps, ps, list: ps, pause, unpause, rename, wait, port, logs, exec, top, stats, cp, diff, commit, update, attach, inspect: inspectBox, export: exportBox, prune: prune('container', (_p, c, e) => pruneBoxes(c, e), 'WARNING! This will remove all stopped containers.') };
const image: Record<string, Sub> = { ls: images, list: images, pull: pullCmd, push, tag, rm: rmi, remove: rmi, history, inspect: inspectImage, save, load, build: buildCmd, prune: prune('image', (p, c, e) => pruneImages(c, e, p.b('all'), p.l('filter')), 'WARNING! This will remove %A.') };
const buildx: Record<string, Sub> = { build: buildCmd, version: (_a, c) => c.out('github.com/docker/buildx v0.39.1\n'), ls: (_a, c) => c.out('NAME/NODE     DRIVER/ENDPOINT   STATUS    BUILDKIT   PLATFORMS\ndefault*      docker                                 \n \\_ default    \\_ default       running   v0.35.2    linux/amd64 (+4)\n'), du: (_a, c, e) => { const l = [...e.cache.values()]; c.out(`${table([['ID', 'RECLAIMABLE', 'SIZE', 'LAST ACCESSED'], ...l.map((x) => [(x.layer || 'cache-mount').slice(0, 25), 'true', size(x.size), 'Less than a second ago'])])}Total:\t${size(l.reduce((s, x) => s + x.size, 0))}\n`); }, prune: (_a, c, e) => { const n = pruneCache(e); c.out(`Total:\t${size(n)}\n`); }, bake: off('buildx bake'), create: off('buildx create'), imagetools: off('buildx imagetools'), use: off('buildx use'), inspect: off('buildx inspect') };
const context: Record<string, Sub> = { ls: (_a, c) => c.out('NAME        DESCRIPTION                               DOCKER ENDPOINT               ERROR\ndefault *   Current DOCKER_HOST based configuration   unix:///var/run/docker.sock   \n'), show: (_a, c) => c.out('default\n'), use: off('context use'), create: off('context create'), inspect: off('context inspect') };

const TOP: Record<string, Sub> = {
  ...Object.fromEntries(['run', 'create', 'start', 'stop', 'restart', 'kill', 'rm', 'ps', 'pause', 'unpause', 'rename', 'wait', 'port', 'logs', 'exec', 'top', 'stats', 'cp', 'diff', 'commit', 'update', 'attach', 'export'].map((k) => [k, container[k]])),
  images, pull: pullCmd, push, tag, rmi, history, save, load, build: buildCmd, inspect, search, info: (a, c, e) => info(a, c, e), version, events,
  login: (_a, c) => { c.err('This practice page never asks for a password and never signs in anywhere. Everything here stays in your browser.\n'); return 1; }, logout: (_a, c) => c.out('Removing login credentials for https://index.docker.io/v1/\n'), scout: off('scout'), init: off('init'), debug: off('debug'), model: off('model'), mcp: off('mcp'), sandbox: off('sandbox'), manifest: off('manifest'), plugin: off('plugin'), trust: off('trust'), offload: off('offload'),
};
const GROUPS: Record<string, Record<string, Sub>> = { container, image, volume, network, system, buildx, builder: { prune: buildx.prune, build: buildCmd }, context };

const HELP = `Usage:  docker [OPTIONS] COMMAND

A self-sufficient runtime for containers

Commands this practice page knows:
  run, create, start, stop, restart, kill, rm, ps, logs, exec, top, stats,
  cp, diff, commit, rename, pause, unpause, port, wait, update, inspect
  build, images, pull, push, tag, rmi, history, save, load
  volume, network, system, container, image, buildx, compose
  swarm, node, service, stack, secret, config

Everything runs inside this page. Nothing is sent anywhere, and reloading
the page starts over. The practice terminal in your codespace runs the real
Docker.
`;

/** The help text of a command, as the real client prints it. It is only fetched when somebody asks. */
async function help(args: string[]): Promise<string> {
  const at = args.indexOf('--help'); if (at < 1) return '';
  const words = args.slice(0, at).filter((w) => !w.startsWith('-')); const [a, b] = words;
  // After an image or a container, --help belongs to the program in there.
  if (words.length > (/^(container|image|volume|network|system|buildx|builder|compose|swarm|node|service|stack|secret|config|context)$/.test(a) ? 2 : 1)) return '';
  const all = (await import('./helps.json')).default as Record<string, string>; const same: Record<string, string> = { list: 'ls', remove: 'rm' };
  return all[words.join(' ')] ?? all[`${a} ${same[b] ?? b}`] ?? (a === 'container' || a === 'image' ? all[b] : '') ?? '';
}

/** The `docker` command for one engine. */
export function dockerCommand(engine: () => Engine): Command {
  return async (args, c) => {
    const say = await help(args); if (say) { c.out(say); return 0; }
    const e = engine(); let a = [...args];
    e.front = (p) => c.wait(p);
    while (a[0]?.startsWith('-')) { if (a[0] === '--help' || a[0] === '-h') { c.out(HELP); return 0; } if (a[0] === '--version' || a[0] === '-v') { c.out('Docker version 29.10.2, build 57d3ebd\n'); return 0; } if (['--context', '-c', '-H', '--host'].includes(a[0])) { c.err("This practice page has one Docker host, so it can't switch to another one.\n"); return 1; } a = a.slice(1); }
    if (!a.length) { c.out(HELP); return 0; }
    try {
      if (a[0] === 'compose') return await compose(a.slice(1), c, e);
      const sw = swarmCommands(a[0], a.slice(1), c, e); if (sw !== null) return (await sw) ?? 0;
      const g = GROUPS[a[0]]; const name = g ? `docker ${a[0]} ${a[1] ?? ''}`.trim() : `docker ${a[0]}`; const f = g ? g[a[1] === 'remove' ? 'rm' : a[1] === 'list' ? 'ls' : a[1]] : TOP[a[0]];
      if (g && !a[1]) { c.out(`Usage:  docker ${a[0]} COMMAND\n\nCommands:\n${Object.keys(g).sort().map((k) => `  ${k}\n`).join('')}`); return 0; }
      if (!f) { c.err(`docker: unknown command: ${name}\n\n${g ? `Usage:  docker ${a[0]}\n\nRun 'docker ${a[0]} --help'` : "Run 'docker --help'"} for more information\n`); return 1; }
      const rest = a.slice(g ? 2 : 1);
      if (rest.includes('--help') && !['run', 'exec'].includes(a[g ? 1 : 0])) { c.out(`Usage:  ${name} [OPTIONS]\n\nThe full list of options is in Docker's documentation:\nhttps://docs.docker.com/reference/cli/docker/${(TOPDOC[a[0]] ?? (g ? `${a[0]}/${a[1]}` : a[0]))}/\n`); return 0; }
      return (await f(rest, c, e)) ?? 0;
    } catch (x) {
      if (x instanceof Usage) { c.err(x.message); return x.code; }
      if (x instanceof Trouble) { const run = ['run', 'create'].includes(a[0]) || (a[0] === 'container' && ['run', 'create'].includes(a[1])); c.err(run ? `docker: ${daemon(x.message)}\nRun 'docker ${a[0] === 'container' ? a[1] : a[0]} --help' for more information\n` : daemon(x.message)); return x.code; }
      if (x instanceof TemplateTrouble) { c.err(`template parsing error: ${x.message}\n`); return 1; }
      throw x;
    } finally { e.onChange(); }
  };
}
const TOPDOC: Record<string, string> = { ps: 'container/ls', run: 'container/run', exec: 'container/exec', logs: 'container/logs', stop: 'container/stop', start: 'container/start', rm: 'container/rm', images: 'image/ls', pull: 'image/pull', push: 'image/push', rmi: 'image/rm', tag: 'image/tag', build: 'buildx/build', stats: 'container/stats', top: 'container/top', cp: 'container/cp' };
