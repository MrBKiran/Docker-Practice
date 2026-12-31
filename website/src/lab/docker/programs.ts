// What runs inside the containers: servers, databases, the everyday commands,
// and how each one reacts to signals.

import { base, join } from '../core/files';
import { FILE_COMMANDS, Shell, type Command } from '../core/shell';
import { parseJs, parsePy, value, type App, type AppHost } from './apps';
import type { Box, Fail, Req, Res, Service } from './engine';
import { mem, Trouble } from './util';

export type Program = (args: string[], p: Proc) => number | Promise<number>;

export class Proc {
  pid: number; dead = false; ports = new Map<number, Service>(); handlers = new Map<string, () => number | null>(); mem = 0.6;
  done: Promise<number>; private settle!: (c: number) => void; onFinish: (() => void)[] = [];
  cwd: string; env: Record<string, string>; user: string; stdin = '';
  constructor(public box: Box, public argv: string[], public out: (s: string, err?: boolean) => void, o: { pid?: number; user?: string; cwd?: string; env?: Record<string, string>; front?: boolean } = {}) {
    this.pid = o.pid ?? box.nextPid++; this.user = o.user ?? box.config.user; this.cwd = o.cwd ?? (box.config.dir || '/');
    const w = box.who(this.user);
    this.env = { HOME: w.home, ...box.env, ...o.env }; this.front = !!o.front;
    this.done = new Promise((r) => { this.settle = r; }); box.procs.push(this);
  }
  front: boolean;
  get clock() { return this.box.engine.clock; }
  print(s: string) { if (!this.dead) this.out(s); }
  fail(s: string) { if (!this.dead) this.out(s, true); }
  finish(code: number) { if (this.dead) return; this.dead = true; this.box.procs = this.box.procs.filter((p) => p !== this); for (const f of this.onFinish) f(); this.settle(code); }
  listen(port: number, s: Service) { this.ports.set(port, s); }
  /** Runs until a signal or the end of the container. */
  halt(): Promise<number> { return this.done; }
  signal(sig: string) {
    if (sig === 'SIGKILL') { this.finish(137); return; }
    const h = this.handlers.get(sig); if (h) { const c = h(); if (c !== null) this.finish(c); return; }
    const n = ({ SIGTERM: 15, SIGINT: 2, SIGHUP: 1, SIGQUIT: 3, SIGUSR1: 10, SIGUSR2: 12 } as Record<string, number>)[sig];
    if (!n) return;
    // The first process of a container ignores signals it has no handler for.
    if (this.pid === 1 && !this.box.spec.init) return;
    this.finish(128 + n);
  }
  read(p: string) { return this.box.fs.read(p.startsWith('/') ? p : join(this.cwd, p)); }
  may(p: string) { return this.box.may(p, this.user); }
}

const PATH = (env: Record<string, string>) => (env.PATH || '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin').split(':');
/** The file a command name stands for in this container, or ''. */
export function which(box: Box, name: string, env: Record<string, string>, cwd: string): string {
  if (name.includes('/')) { const p = name.startsWith('/') ? join(name) : join(cwd, name); return box.fs.isFile(p) ? p : ''; }
  for (const d of PATH(env)) if (box.fs.isFile(join(d, name))) return join(d, name);
  return '';
}

/** Turns a file into something that can run. */
function programFor(box: Box, path: string): Program | null {
  const text = box.fs.read(path) ?? ''; const name = base(path);
  if (text.startsWith('#!sim ')) return simBinary(JSON.parse(text.slice(6)));
  if (text === '\u007fELF') { const p = PROGRAMS[name]; if (p) return p; const c = FILE_COMMANDS[name]; return c ? asProgram(c) : async (_a, q) => { q.fail(`${name}: this command exists in the real image, but this practice page doesn't simulate it.\n`); return 1; }; }
  if (/^\/(?:usr\/local\/bin\/)?(?:docker-)?entrypoint\.sh$/.test(path) && box.spec.image.files.read(path) === text && PROGRAMS[`${path}`]) return PROGRAMS[path];
  if (name === 'docker-entrypoint.sh' && text.split('\n').length <= 2) return PROGRAMS['docker-entrypoint.sh'];
  if (name === 'entrypoint.sh' && text === '#!/bin/sh\n') return PROGRAMS['entrypoint.sh'];
  if (name === 'httpd-foreground') return PROGRAMS['httpd-foreground'];
  if (text.startsWith('#!')) { const inner = text.replace(/^#!.*\n?/, ''); const interp = text.match(/^#!\s*(\S+)(?:\s+(\S+))?/)!; const sh = interp[2] ?? base(interp[1]); if (!/^(sh|bash|ash)$/.test(sh)) return async (a, p) => run(p, [sh, path, ...a]); return (a, p) => script(p, inner, sh === 'bash' ? 'bash' : 'sh', [path, ...a]); }
  return null;
}
const asProgram = (c: Command): Program => async (args, p) => {
  const sh = shellIn(p, 'sh'); sh.onOut = (s, k) => (k === 'err' ? p.fail(s) : p.print(s)); sh.cwd = p.cwd;
  p.onFinish.push(() => sh.interrupt());
  return (await c(args, { sh, fs: p.box.fs, stdin: p.stdin, env: p.env, piped: true, out: (s) => p.print(s), err: (s) => p.fail(s), live: () => {}, sleep: (ms) => sh.wait(ms), hold: () => sh.halt(), wait: async () => 'done' })) ?? 0;
};

/** A shell whose commands run in a container. */
export function shellIn(p: Proc, name: string): Shell {
  const box = p.box;
  const sh: Shell = new Shell({
    fs: box.fs, clock: p.clock, cwd: p.cwd, env: p.env, name, behind: !p.front, may: (x) => box.may(x, p.user), commands: {},
    prompt: (s) => (name === 'bash' ? `${box.who(p.user).known ? box.who(p.user).name : 'I have no name!'}@${box.hostname}:${s.cwd === s.env.HOME ? '~' : s.cwd}${box.who(p.user).id === '0' ? '#' : '$'} ` : `${s.cwd === s.env.HOME && s.cwd !== '/' ? '~' : s.cwd} ${box.who(p.user).id === '0' ? '#' : '$'} `),
    find: (n) => {
      const path = which(box, n, sh.env, sh.cwd);
      if (!path) return undefined;
      return async (args, c) => {
        if (box.spec.pids && box.procs.length >= box.spec.pids) { if (!sh.closed) c.err(`${name}: line 0: can't fork: Resource temporarily unavailable\n`); sh.closed = true; return 2; }
        const q = new Proc(box, [n, ...args], (s, e) => (e ? c.err(s) : c.out(s)), { user: p.user, cwd: sh.cwd, env: c.env, front: p.front }); q.stdin = c.stdin;
        const prog = programFor(box, path);
        if (!prog) { q.finish(126); c.err(`${name}: ${n}: Permission denied\n`); return 126; }
        const stop = () => q.signal('SIGINT'); p.onFinish.push(() => q.finish(137));
        const r = Promise.resolve(prog(args, q)).then((code) => q.finish(code), () => q.finish(1));
        if ((await c.wait(q.done)) === 'stopped') { stop(); q.finish(130); }
        void r; return q.done;
      };
    },
  });
  // Commands that change the shell itself stay built in; the rest have to exist in the image.
  for (const k of Object.keys(sh.commands)) if (!BUILTIN.has(k)) delete sh.commands[k];
  // `trap` answers a signal once the command that is running has ended.
  sh.commands.trap = (a) => {
    const [what, ...sigs] = a;
    for (const x of sigs) {
      const sig = x.startsWith('SIG') ? x : `SIG${x}`; if (what === '-') { p.handlers.delete(sig); continue; }
      p.handlers.set(sig, () => { void p.clock.later(300).then(async () => { const t = shellIn(p, name); t.env = sh.env; t.cwd = sh.cwd; const code = await t.script(what, (s, k) => (k === 'err' ? p.fail(s) : p.print(s))); if (t.closed) p.finish(code); }); return null; });
    }
  };
  // `exec` turns the shell's own process into the command.
  sh.commands.exec = async (a, c) => { if (!a.length) return 0; p.env = { ...c.env }; p.cwd = sh.cwd; const code = await run(p, a); sh.closed = true; return code; };
  return sh;
}
const BUILTIN = new Set(['cd', 'pwd', 'echo', 'export', 'unset', 'true', 'false', ':', 'test', '[', 'exit', 'exec', 'set', 'printf', 'history', 'clear', 'edit', 'wait']);

async function script(p: Proc, text: string, name: string, argv: string[]): Promise<number> {
  const sh = shellIn(p, name); const print = (s: string, k: 'out' | 'err' | 'live') => (k === 'err' ? p.fail(s) : p.print(s));
  sh.onOut = print; p.onFinish.push(() => sh.interrupt());
  sh.env['@'] = argv.slice(1).join(' '); argv.slice(1).forEach((a, i) => { sh.env[String(i + 1)] = a; });
  return sh.script(text.replace(/"\$@"|\$@/g, argv.slice(1).map((a) => `'${a}'`).join(' ')).replace(/\$(\d)/g, (_m, d) => argv[+d] ?? ''), print, p.stdin);
}

/** Runs a command line in a process that is already there. */
export async function run(p: Proc, argv: string[]): Promise<number> {
  const path = which(p.box, argv[0], p.env, p.cwd); const prog = path && programFor(p.box, path);
  if (!prog) { p.fail(`exec: ${argv[0]}: not found\n`); return 127; }
  p.argv = argv;
  return prog(argv.slice(1), p);
}

/** Starts a container's main process, or another one for exec and health checks. */
export function launch(box: Box, extra?: { argv: string[]; out: (s: string, err?: boolean) => void; user?: string; cwd?: string; env?: Record<string, string>; front?: boolean; stdin?: string }): Proc {
  const argv = extra ? extra.argv : box.argv; const env = { ...box.env, ...extra?.env }; const cwd = extra?.cwd ?? box.config.dir ?? '/';
  const path = which(box, argv[0], env, cwd);
  const intro = extra ? 'OCI runtime exec failed: exec failed: unable to start container process: ' : 'failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: ';
  if (!path) { const dir = argv[0].includes('/') && box.fs.isDir(argv[0]); throw new Trouble(`${intro}exec: "${argv[0]}": ${dir ? 'is a directory: permission denied' : argv[0].includes('/') ? `stat ${argv[0]}: no such file or directory` : 'executable file not found in $PATH'}`, dir ? 126 : 127); }
  const prog = programFor(box, path);
  if (!prog) throw new Trouble(`${intro}exec: "${argv[0]}": permission denied`, 126);
  if (!extra) { const u = box.who(box.config.user); if (!u.known && !/^\d+$/.test(u.name)) throw new Trouble(`${intro}unable to find user ${u.name}: no matching entries in passwd file`, 126); }
  if (extra) box.nextPid = Math.max(box.nextPid, 7);
  const p = new Proc(box, argv, extra ? extra.out : (s, e) => box.log(s, e), extra ? { user: extra.user, cwd: extra.cwd, env: extra.env, front: extra.front } : { pid: box.spec.pidOf ? box.engine.boxes.filter((b) => b.id === box.spec.pidOf).map((b) => (b.nextPid = Math.max(b.nextPid, 7) + 1))[0] ?? 5001 : 1 });
  if (extra?.stdin) p.stdin = extra.stdin;
  void (async () => { let code = 1; try { code = await prog(argv.slice(1), p); } catch (e) { p.fail(`${e instanceof Error ? e.message : String(e)}\n`); } p.finish(code); })();
  return p;
}

// Servers

const PAGE = (status: number, text: string, who: string) => `<html>\r\n<head><title>${status} ${text}</title></head>\r\n<body>\r\n<center><h1>${status} ${text}</h1></center>\r\n<hr><center>${who}</center>\r\n</body>\r\n</html>\r\n`;
const mime = (p: string) => ({ html: 'text/html', css: 'text/css', js: 'application/javascript', json: 'application/json', txt: 'text/plain', svg: 'image/svg+xml' }[p.split('.').pop() ?? ''] ?? 'application/octet-stream');
const day = (t: number) => new Date(t).toISOString().replace('T', ' ').slice(0, 19);
const clf = (t: number) => { const d = new Date(t).toUTCString().split(' '); return `${d[1]}/${d[2]}/${d[3]}:${d[4]} +0000`; };
const REASON: Record<number, string> = { 200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 400: 'Bad Request', 403: 'Forbidden', 404: 'Not Found', 405: 'Not Allowed', 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable' };
export const reason = (n: number) => REASON[n] ?? '';

const nginx: Program = async (a, p) => {
  if (a[0] === '-v') { p.fail('nginx version: nginx/1.31.11\n'); return 0; }
  const conf = (p.box.fs.read('/etc/nginx/conf.d/default.conf') ?? '') + (p.box.fs.list('/etc/nginx/conf.d').filter((f) => f !== 'default.conf').map((f) => p.box.fs.read(`/etc/nginx/conf.d/${f}`)).join('\n')) + (/server\s*\{/.test(p.box.fs.read('/etc/nginx/nginx.conf') ?? '') ? p.box.fs.read('/etc/nginx/nginx.conf') : '');
  if (a[0] === '-t') { p.fail('nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful\n'); return 0; }
  if (a[0] === '-s') { const m = p.box.main; if (a[1] === 'stop' || a[1] === 'quit') m?.signal('SIGQUIT'); else p.fail(`${day(p.clock.now()).replace(/-/g, '/')} [notice] ${p.pid}#${p.pid}: signal process started\n`); return 0; }
  p.mem = 5.5; const now = () => day(p.clock.now()).replace(/-/g, '/');
  const why = p.may('/var/cache/nginx/client_temp') || p.may('/run/nginx.pid');
  if (p.box.who(p.user).id === '0' && !p.box.can('CHOWN')) { const m = 'chown("/var/cache/nginx/client_temp", 101) failed (1: Operation not permitted)'; p.fail(`${now()} [emerg] 1#1: ${m}\nnginx: [emerg] ${m}\n`); return 1; }
  if (why) { const at = p.may('/var/cache/nginx/client_temp') ? 'mkdir() "/var/cache/nginx/client_temp"' : 'open() "/run/nginx.pid"'; const n = why.startsWith('Read') ? 30 : 13; p.fail(`${now()} [emerg] 1#1: ${at} failed (${n}: ${why})\nnginx: [emerg] ${at} failed (${n}: ${why})\n`); return 1; }
  p.box.fs.write('/run/nginx.pid', '1\n'); for (const d of ['client', 'fastcgi', 'proxy', 'scgi', 'uwsgi']) p.box.fs.mkdir(`/var/cache/nginx/${d}_temp`);
  p.fail(`${now()} [notice] 1#1: using the "epoll" event method\n${now()} [notice] 1#1: nginx/1.31.11\n${now()} [notice] 1#1: start worker processes\n${now()} [notice] 1#1: start worker process 29\n${now()} [notice] 1#1: start worker process 30\n`);
  const upstreams = [...conf.matchAll(/upstream\s+(\w+)\s*\{([^}]*)\}/g)].map((m) => [m[1], [...m[2].matchAll(/server\s+([^;\s]+)/g)].map((x) => x[1])] as const);
  const port = +(conf.match(/listen\s+(\d+)/)?.[1] ?? 80); let turn = 0;
  p.listen(port, { kind: 'http', on: async (r) => {
    const locs = [...conf.matchAll(/location\s+(=\s+)?(\S+)\s*\{([^}]*)\}/g)].map((m) => ({ path: m[2], body: m[3] })).filter((l) => r.path.startsWith(l.path)).sort((x, y) => y.path.length - x.path.length);
    const loc = locs[0]; let res: Res;
    const to = loc?.body.match(/proxy_pass\s+http:\/\/([^/;\s]+)([^;\s]*)/); const ret = loc?.body.match(/return\s+(\d+)(?:\s+['"]?([^'";]*)['"]?)?/);
    if (ret) res = { status: +ret[1], type: 'text/plain', body: (ret[2] ?? '').replace(/\\n/g, '\n') };
    else if (to) {
      const up = upstreams.find(([n]) => n === to[1])?.[1] ?? [to[1]]; const target = up[turn++ % up.length];
      const got = await p.box.engine.http(p.box, `http://${target}${to[2] ? to[2] + r.path.slice(loc.path.length) : r.path}`, { method: r.method, body: r.body, headers: { 'X-Forwarded-For': r.from } });
      if ('res' in got) res = got.res; else { p.fail(`${now()} [error] 29#29: *1 connect() failed (${got.why === 'noname' ? 'host not found' : '111: Connection refused'}) while connecting to upstream, upstream: "http://${target}${r.path}"\n`); res = { status: 502, type: 'text/html', body: PAGE(502, 'Bad Gateway', 'nginx/1.31.11') }; }
    } else {
      const root = (loc?.body.match(/root\s+([^;]+)/) ?? conf.match(/root\s+([^;]+)/))?.[1].trim() ?? '/usr/share/nginx/html';
      const q = r.path.split('?')[0]; const dir = join(root, q); const f = q.endsWith('/') ? join(dir, 'index.html') : dir;
      const text = p.box.fs.read(f) ?? (p.box.fs.isDir(dir) ? p.box.fs.read(join(dir, 'index.html')) : undefined);
      res = text !== undefined ? { status: 200, type: q.endsWith('/') || p.box.fs.isDir(dir) ? 'text/html' : mime(f), body: text } : q.endsWith('/') && p.box.fs.isDir(dir) ? { status: 403, type: 'text/html', body: PAGE(403, 'Forbidden', 'nginx/1.31.11') } : { status: 404, type: 'text/html', body: PAGE(404, 'Not Found', 'nginx/1.31.11') };
      if (res.status !== 200) p.fail(`${now()} [error] 29#29: *1 ${res.status === 404 ? `open() "${f}" failed (2: No such file or directory)` : `directory index of "${dir}/" is forbidden`}, client: ${r.from}, server: localhost, request: "${r.method} ${r.path} HTTP/1.1", host: "${r.headers.Host}"\n`);
    }
    p.print(`${r.from} - - [${clf(p.clock.now())}] "${r.method} ${r.path} HTTP/1.1" ${res.status} ${res.body.length} "-" "${r.headers['User-Agent']}" "-"\n`);
    return { ...res, headers: { Server: 'nginx/1.31.11', ...res.headers } };
  } });
  const bye = (s: string) => () => { p.fail(`${now()} [notice] 1#1: signal ${s} received, ${s.includes('QUIT') ? 'shutting down' : 'exiting'}\n${now()} [notice] 1#1: exit\n`); return 0; };
  p.handlers.set('SIGQUIT', bye('3 (SIGQUIT)')); p.handlers.set('SIGTERM', bye('15 (SIGTERM)')); p.handlers.set('SIGINT', bye('2 (SIGINT)')); p.handlers.set('SIGHUP', () => null);
  return p.halt();
};

const httpd: Program = async (_a, p) => {
  p.mem = 8; const root = '/usr/local/apache2/htdocs';
  p.fail(`[${new Date(p.clock.now()).toUTCString().slice(0, 25)}] [mpm_event:notice] [pid 1:tid 1] AH00489: Apache/2.4.72 (Unix) configured -- resuming normal operations\n`);
  p.listen(80, { kind: 'http', on: (r) => { const f = join(root, r.path.endsWith('/') ? `${r.path}index.html` : r.path); const t = p.box.fs.read(f); p.print(`${r.from} - - [${clf(p.clock.now())}] "${r.method} ${r.path} HTTP/1.1" ${t === undefined ? 404 : 200} ${t?.length ?? 196}\n`); return t === undefined ? { status: 404, type: 'text/html', body: '<!DOCTYPE HTML PUBLIC "-//IETF//DTD HTML 2.0//EN">\n<html><head>\n<title>404 Not Found</title>\n</head><body>\n<h1>Not Found</h1>\n<p>The requested URL was not found on this server.</p>\n</body></html>\n' } : { status: 200, type: mime(f), body: t, headers: { Server: 'Apache/2.4.72 (Unix)' } }; } });
  for (const s of ['SIGWINCH', 'SIGTERM']) p.handlers.set(s, () => 0);
  return p.halt();
};

const whoami: Program = async (a, p) => {
  const i = a.findIndex((x) => /^--?port$/.test(x)); const port = +(a.find((x) => /^--?port=/.test(x))?.split('=')[1] ?? (i >= 0 ? a[i + 1] : p.env.WHOAMI_PORT_NUMBER ?? 80)); const j = a.findIndex((x) => /^--?name$/.test(x)); const name = a.find((x) => /^--?name=/.test(x))?.split('=')[1] ?? (j >= 0 ? a[j + 1] : p.env.WHOAMI_NAME);
  p.mem = 3.2; p.fail(`${day(p.clock.now()).replace(/-/g, '/')} Starting up on port ${port}\n`);
  p.listen(port, { kind: 'http', on: (r) => (r.path === '/health' ? { status: 200, type: 'text/plain', body: '' } : { status: 200, type: 'text/plain; charset=utf-8', body: `${name ? `Name: ${name}\n` : ''}Hostname: ${p.box.hostname}\nIP: 127.0.0.1\n${[...p.box.nets.values()].filter((n) => n.ip).map((n) => `IP: ${n.ip}\n`).join('')}RemoteAddr: ${r.from}:${40000 + Math.floor((p.clock.now() / 7) % 20000)}\n${r.method} ${r.path} HTTP/1.1\n${Object.entries(r.headers).map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n` }) });
  p.handlers.set('SIGTERM', () => 2); p.handlers.set('SIGINT', () => 2);
  return p.halt();
};

interface Saved { data: Record<string, string | string[]>; }
const redisServer: Program = async (a, p) => {
  if (a[0] === '--version' || a[0] === '-v') { p.print('Redis server v=8.12.2 sha=00000000:1 malloc=jemalloc-5.3.0 bits=64 build=0\n'); return 0; }
  p.mem = 11; const t = () => `${new Date(p.clock.now()).toUTCString().slice(5, 25)}.${String(p.clock.now() % 1000).padStart(3, '0')}`;
  const pass = a[a.indexOf('--requirepass') + 1] && a.includes('--requirepass') ? a[a.indexOf('--requirepass') + 1] : ''; const aof = a.includes('--appendonly') && a[a.indexOf('--appendonly') + 1] === 'yes';
  const dir = p.cwd === '/' ? '/data' : p.cwd; const file = join(dir, 'dump.rdb');
  p.print(`Starting Redis Server\n1:C ${t()} * oO0OoO0OoO0Oo Redis is starting oO0OoO0OoO0Oo\n1:C ${t()} * Redis version=8.12.2, bits=64, commit=00000000, modified=1, pid=1, just started\n1:M ${t()} * Running mode=standalone, port=6379.\n`);
  let db: Saved = { data: {} }; const old = p.box.fs.read(aof ? join(dir, 'appendonlydir/appendonly.aof.1.incr.aof') : file);
  if (old?.startsWith('REDIS')) { try { db = JSON.parse(old.slice(5)); p.print(`1:M ${t()} * DB loaded from disk: 0.000 seconds\n`); } catch { /* starts empty */ } }
  p.box.store.redis = db;
  const save = () => { if (!p.may(file)) p.box.fs.write(file, `REDIS${JSON.stringify(db)}`); };
  const keep = () => { if (aof) p.box.fs.write(join(dir, 'appendonlydir/appendonly.aof.1.incr.aof'), `REDIS${JSON.stringify(db)}`); };
  p.print(`1:M ${t()} * Server initialized\n1:M ${t()} * Ready to accept connections tcp\n`);
  let authed = !pass;
  p.listen(6379, { kind: 'redis', run: (x) => { if (x[0]?.toLowerCase() === 'auth') { authed = x[1] === pass; return authed ? 'OK' : '(error) WRONGPASS invalid username-password pair or user is disabled.'; } if (!authed) return '(error) NOAUTH Authentication required.'; const out = redisRun(db, x, save); keep(); return out; } });
  const bye = (s: string) => () => { p.print(`1:signal-handler (${Math.floor(p.clock.now() / 1000)}) Received ${s} scheduling shutdown...\n1:M ${t()} * User requested shutdown...\n1:M ${t()} * Saving the final RDB snapshot before exiting.\n1:M ${t()} * DB saved on disk\n1:M ${t()} # Redis is now ready to exit, bye bye...\n`); save(); return 0; };
  p.handlers.set('SIGTERM', bye('SIGTERM')); p.handlers.set('SIGINT', bye('SIGINT'));
  return p.halt();
};
function redisRun(db: Saved, x: string[], save: () => void): string {
  const d = db.data; const [c, k, ...v] = x; const n = (o: number) => `(integer) ${o}`; const list = (l: string[]) => (l.length ? l.map((s, i) => `${i + 1}) "${s}"`).join('\n') : '(empty array)'); const arr = (key: string) => (Array.isArray(d[key]) ? d[key] as string[] : (d[key] = []) as string[]);
  switch (c?.toLowerCase()) {
    case 'ping': return k ? `"${k}"` : 'PONG';
    case 'set': d[k] = v[0] ?? ''; return 'OK';
    case 'get': return d[k] === undefined ? '(nil)' : Array.isArray(d[k]) ? '(error) WRONGTYPE Operation against a key holding the wrong kind of value' : `"${d[k]}"`;
    case 'del': { const all = [k, ...v].filter((q) => d[q] !== undefined); for (const q of all) delete d[q]; return n(all.length); }
    case 'exists': return n([k, ...v].filter((q) => d[q] !== undefined).length);
    case 'incr': case 'decr': { const z = (+(d[k] ?? 0) || 0) + (c.toLowerCase() === 'incr' ? 1 : -1); d[k] = String(z); return n(z); }
    case 'keys': return list(Object.keys(d).filter((q) => new RegExp(`^${k.replace(/\*/g, '.*')}$`).test(q)));
    case 'dbsize': return n(Object.keys(d).length);
    case 'lpush': arr(k).unshift(...[...v].reverse()); return n(arr(k).length);
    case 'rpush': arr(k).push(...v); return n(arr(k).length);
    case 'lrange': { const l = (d[k] as string[]) ?? []; const e = +v[1]; return list(l.slice(+v[0], e < 0 ? l.length + e + 1 : e + 1)); }
    case 'llen': return n(((d[k] as string[]) ?? []).length);
    case 'flushall': case 'flushdb': for (const q of Object.keys(d)) delete d[q]; return 'OK';
    case 'save': save(); return 'OK'; case 'bgsave': save(); return 'Background saving started';
    case 'info': return '# Server\nredis_version:8.12.2\n# Keyspace\n' + (Object.keys(d).length ? `db0:keys=${Object.keys(d).length},expires=0` : '');
    default: return `(error) ERR unknown command '${c}', with args beginning with: ${[k, ...v].filter(Boolean).map((s) => `'${s}' `).join('')}`;
  }
}

// PostgreSQL, as much of it as a lab types.
interface Sql { tables: Record<string, { cols: string[]; rows: (string | null)[][]; serial?: string; next: number }>; users: Record<string, string>; dbs: string[]; }
const postgres: Program = async (a, p) => {
  const dir = p.env.PGDATA || '/var/lib/postgresql/18/docker'; const file = join(dir, 'base.json'); p.mem = 38;
  const ts = () => `${new Date(p.clock.now()).toISOString().replace('T', ' ').replace('Z', '')} UTC`;
  const secret = p.env.POSTGRES_PASSWORD_FILE ? p.read(p.env.POSTGRES_PASSWORD_FILE) : undefined;
  if (p.env.POSTGRES_PASSWORD_FILE && secret === undefined) { p.fail(`/usr/local/bin/docker-entrypoint.sh: line 21: ${p.env.POSTGRES_PASSWORD_FILE}: No such file or directory\n`); return 1; }
  const pw = secret?.trim() ?? p.env.POSTGRES_PASSWORD; const user = p.env.POSTGRES_USER || 'postgres'; const db = p.env.POSTGRES_DB || user;
  let s: Sql; const old = p.box.fs.read(file);
  if (old) { s = JSON.parse(old); p.print('\nPostgreSQL Database directory appears to contain a database; Skipping initialization\n\n'); } else {
    if (!pw && p.env.POSTGRES_HOST_AUTH_METHOD !== 'trust') { p.fail('Error: Database is uninitialized and superuser password is not specified.\n       You must specify POSTGRES_PASSWORD to a non-empty value for the\n       superuser. For example, "-e POSTGRES_PASSWORD=password" on "docker run".\n\n       You may also use "POSTGRES_HOST_AUTH_METHOD=trust" to allow all\n       connections without a password. This is *not* recommended.\n\n       See PostgreSQL documentation about "trust":\n       https://www.postgresql.org/docs/current/auth-trust.html\n'); return 1; }
    s = { tables: {}, users: { [user]: pw ?? '' }, dbs: [...new Set(['postgres', db])] };
    p.print('The files belonging to this database system will be owned by user "postgres".\n'); await p.clock.later(1200); if (p.dead) return 137;
    p.box.fs.write(join(dir, 'PG_VERSION'), '18\n');
    for (const f of p.box.fs.list('/docker-entrypoint-initdb.d')) if (f.endsWith('.sql')) { p.print(`/usr/local/bin/docker-entrypoint.sh: running /docker-entrypoint-initdb.d/${f}\n`); const r = sql(s, p.box.fs.read(`/docker-entrypoint-initdb.d/${f}`) ?? ''); p.print(r.out); if (r.err) { p.fail(r.err); return 3; } }
    p.box.fs.write(file, JSON.stringify(s)); p.print('\nPostgreSQL init process complete; ready for start up.\n\n');
  }
  p.box.store.sql = s; const keep = () => p.box.fs.write(file, JSON.stringify(s));
  p.fail(`${ts()} [1] LOG:  starting PostgreSQL 18.7 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit\n${ts()} [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432\n${ts()} [1] LOG:  database system is ready to accept connections\n`);
  p.listen(5432, { kind: 'postgres', query: (q, u, d, w) => { if (s.users[u] === undefined || (w !== undefined && w !== s.users[u])) return { out: '', err: `FATAL:  password authentication failed for user "${u}"\n` }; if (!s.dbs.includes(d)) return { out: '', err: `FATAL:  database "${d}" does not exist\n` }; const r = sql(s, q); keep(); return r; } });
  const bye = (k: string) => () => { p.fail(`${ts()} [1] LOG:  received ${k} shutdown request\n${ts()} [1] LOG:  database system is shut down\n`); return 0; };
  p.handlers.set('SIGINT', bye('fast')); p.handlers.set('SIGTERM', bye('smart'));
  void a; return p.halt();
};
export function grid(cols: string[], rows: (string | null)[][]): string {
  const w = cols.map((c, i) => Math.max(c.length, ...rows.map((r) => (r[i] ?? '').length)));
  const num = cols.map((_, i) => rows.length > 0 && rows.every((r) => r[i] === null || /^-?\d+(\.\d+)?$/.test(r[i]!)));
  const mid = (c: string, n: number) => { const l = Math.floor((n - c.length) / 2); return ' '.repeat(l) + c + ' '.repeat(n - c.length - l); };
  return `${cols.map((c, i) => ` ${mid(c, w[i])} `).join('|')}\n${w.map((n) => '-'.repeat(n + 2)).join('+')}\n${rows.map((r) => r.map((v, i) => ` ${num[i] ? (v ?? '').padStart(w[i]) : i === cols.length - 1 ? v ?? '' : (v ?? '').padEnd(w[i])}${i === cols.length - 1 && !num[i] ? '' : ' '}`).join('|').replace(/\s+$/, (m) => (num[cols.length - 1] ? '' : m))).join('\n')}${rows.length ? '\n' : ''}(${rows.length} row${rows.length === 1 ? '' : 's'})\n\n`;
}
function sql(s: Sql, text: string): { out: string; err?: string } {
  let out = ''; const say = (e: string) => ({ out, err: `ERROR:  ${e}\n` });
  const lit = (v: string): string | null => { const t = v.trim(); if (/^null$/i.test(t)) return null; const m = t.match(/^'((?:''|[^'])*)'$/); return m ? m[1].replace(/''/g, "'") : t; };
  for (const raw of text.replace(/--.*$/gm, '').split(/;(?=(?:[^']*'[^']*')*[^']*$)/)) {
    const q = raw.trim().replace(/\s+/g, ' '); if (!q) continue; let m: RegExpMatchArray | null;
    if (q === '\\dt') { const t = Object.keys(s.tables).sort(); out += t.length ? `             List of tables\n${grid(['Schema', 'Name', 'Type', 'Owner'], t.map((n) => ['public', n, 'table', Object.keys(s.users)[0]]))}` : 'Did not find any tables.\n'; continue; }
    if (q === '\\l') { out += grid(['Name', 'Owner'], s.dbs.map((d) => [d, Object.keys(s.users)[0]])); continue; }
    if ((m = q.match(/^create table (if not exists )?"?(\w+)"? ?\((.*)\)$/i))) { if (s.tables[m[2]]) { if (m[1]) { out += 'CREATE TABLE\n'; continue; } return say(`relation "${m[2]}" already exists`); } const defs = m[3].split(/,(?![^(]*\))/).map((d) => d.trim()); const cols = defs.map((d) => d.split(' ')[0].replace(/"/g, '')); s.tables[m[2]] = { cols, rows: [], serial: defs.find((d) => /serial|identity/i.test(d))?.split(' ')[0], next: 1 }; out += 'CREATE TABLE\n'; continue; }
    if ((m = q.match(/^drop table (if exists )?"?(\w+)"?$/i))) { if (!s.tables[m[2]]) return m[1] ? { out: `${out}DROP TABLE\n` } : say(`table "${m[2]}" does not exist`); delete s.tables[m[2]]; out += 'DROP TABLE\n'; continue; }
    if ((m = q.match(/^insert into "?(\w+)"? ?(?:\(([^)]*)\))? ?values ?(.*)$/i))) {
      const t = s.tables[m[1]]; if (!t) return say(`relation "${m[1]}" does not exist\nLINE 1: ${q}\n                    ^`);
      const cols = m[2] ? m[2].split(',').map((c) => c.trim().replace(/"/g, '')) : t.cols; const bad = cols.find((c) => !t.cols.includes(c)); if (bad) return say(`column "${bad}" of relation "${m[1]}" does not exist`);
      let n = 0; for (const g of m[3].matchAll(/\(((?:'(?:''|[^'])*'|[^()'])*)\)/g)) { const v = g[1].split(/,(?=(?:[^']*'[^']*')*[^']*$)/).map(lit); t.rows.push(t.cols.map((c) => { const i = cols.indexOf(c); return i >= 0 ? v[i] ?? null : c === t.serial ? String(t.next++) : null; })); n++; } out += `INSERT 0 ${n}\n`; continue;
    }
    if ((m = q.match(/^delete from "?(\w+)"?(?: where "?(\w+)"? ?= ?(.*))?$/i))) { const t = s.tables[m[1]]; if (!t) return say(`relation "${m[1]}" does not exist`); const i = m[2] ? t.cols.indexOf(m[2]) : -1; const keep = m[2] ? t.rows.filter((r) => r[i] !== lit(m![3])) : []; out += `DELETE ${t.rows.length - keep.length}\n`; t.rows = keep; continue; }
    if ((m = q.match(/^select (.*?) from "?(\w+)"?(?: where "?(\w+)"? ?= ?('[^']*'|\S+))?(?: order by "?(\w+)"?( desc)?)?(?: limit (\d+))?$/i))) {
      const t = s.tables[m[2]]; if (!t) return say(`relation "${m[2]}" does not exist\nLINE 1: ${q}\n${' '.repeat(8 + q.toLowerCase().indexOf(' from ') + 6)}^`);
      let rows = t.rows; if (m[3]) { const i = t.cols.indexOf(m[3]); if (i < 0) return say(`column "${m[3]}" does not exist`); rows = rows.filter((r) => r[i] === lit(m![4])); } if (m[5]) { const i = t.cols.indexOf(m[5]); rows = [...rows].sort((x, y) => (m![6] ? -1 : 1) * (x[i] ?? '').localeCompare(y[i] ?? '', undefined, { numeric: true })); } if (m[7]) rows = rows.slice(0, +m[7]);
      if (/^count\(\*\)$/i.test(m[1])) { out += grid(['count'], [[String(rows.length)]]); continue; }
      const cols = m[1].trim() === '*' ? t.cols : m[1].split(',').map((c) => c.trim().replace(/"/g, '')); const bad = cols.find((c) => !t.cols.includes(c)); if (bad) return say(`column "${bad}" does not exist`); out += grid(cols, rows.map((r) => cols.map((c) => r[t.cols.indexOf(c)]))); continue;
    }
    if ((m = q.match(/^select ('(?:[^']*)'|[\d.]+|version\(\))(?: as (\w+))?$/i))) { out += grid([m[2] ?? (/^version/i.test(m[1]) ? 'version' : '?column?')], [[/^version/i.test(m[1]) ? 'PostgreSQL 18.7 on x86_64-pc-linux-musl' : lit(m[1])]]); continue; }
    if ((m = q.match(/^create database "?(\w+)"?$/i))) { s.dbs.push(m[1]); out += 'CREATE DATABASE\n'; continue; }
    if (/^(create|select|insert|update|delete|alter|drop|begin|commit|grant)\b/i.test(q)) return { out, err: `This practice database only knows simple CREATE TABLE, INSERT, SELECT, DELETE and DROP TABLE statements.\n` };
    return say(`syntax error at or near "${q.split(' ')[0]}"\nLINE 1: ${q}\n        ^`);
  }
  return { out };
}
const psql: Program = async (a, p) => {
  const opt = (s: string, l: string) => { const i = a.findIndex((x) => x === s || x === l); if (i >= 0) return a[i + 1]; return a.find((x) => x.startsWith(`${l}=`))?.slice(l.length + 1); };
  const uri = a.find((x) => x.startsWith('postgres'))?.match(/^postgres(?:ql)?:\/\/([^:@/]+)(?::([^@]*))?@([^:/]+)(?::(\d+))?\/(\w+)/);
  const host = uri?.[3] ?? opt('-h', '--host') ?? p.env.PGHOST ?? ''; const user = uri?.[1] ?? opt('-U', '--username') ?? p.env.PGUSER ?? p.box.who(p.user).name; const loose = a.filter((x, i) => !x.startsWith('-') && !['-h', '-U', '-d', '-c', '-p', '-f', '--host', '--username', '--command'].includes(a[i - 1]) && !x.startsWith('postgres://') && !x.startsWith('postgresql://')); const db = uri?.[5] ?? opt('-d', '--dbname') ?? loose[0] ?? p.env.PGDATABASE ?? user;
  const d = p.box.engine.dial(p.box, host || 'localhost', 5432);
  if ('why' in d) { p.fail(d.why === 'noname' ? `psql: error: could not translate host name "${host}" to address: Name does not resolve\n` : host ? `psql: error: connection to server at "${host}" (${d.ip}), port 5432 failed: Connection refused\n\tIs the server running on that host and accepting TCP/IP connections?\n` : 'psql: error: connection to server on socket "/run/postgresql/.s.PGSQL.5432" failed: No such file or directory\n\tIs the server running locally and accepting connections on that socket?\n'); return 2; }
  if (d.svc.kind !== 'postgres') return 2; const svc = d.svc; const pw = host && host !== 'localhost' ? uri?.[2] ?? p.env.PGPASSWORD ?? '' : undefined;
  const head = svc.query('', user, db, pw); if (head.err) { p.fail(`psql: error: connection to server ${host ? `at "${host}" (${d.ip}), port 5432` : 'on socket "/run/postgresql/.s.PGSQL.5432"'} failed: ${head.err}`); return 2; }
  const file = opt('-f', '--file'); const cmd = opt('-c', '--command') ?? (file ? p.read(file) : undefined) ?? (p.stdin || undefined);
  if (cmd === undefined) { p.box.store.repl = { kind: 'psql', user, db, run: (l: string) => { const r = svc.query(l, user, db, pw); return r.out + (r.err ?? ''); } }; return -1; }
  const r = svc.query(cmd, user, db, pw); let out = r.out; if (a.includes('-t') || a.includes('-tA') || a.includes('-At') || a.includes('-qtA')) out = out.split('\n').filter((l, i) => i > 1 && !/^\(\d+ rows?\)$/.test(l)).map((l) => (a.some((x) => /A/.test(x)) ? l.trim() : l)).filter(Boolean).join('\n') + '\n'; p.print(out); if (r.err) { p.fail(r.err); return 1; } return 0;
};
const redisCli: Program = async (a, p) => {
  let host = '127.0.0.1'; let pass = p.env.REDISCLI_AUTH ?? ''; const rest: string[] = [];
  for (let i = 0; i < a.length; i++) { if (a[i] === '-h') host = a[++i]; else if (a[i] === '-p' || a[i] === '-n') i++; else if (a[i] === '-a') pass = a[++i]; else if (a[i] === '-u') host = a[++i].match(/redis:\/\/([^:/]+)/)?.[1] ?? host; else if (a[i] === '--raw' || a[i] === '--no-auth-warning') continue; else rest.push(a[i]); }
  const d = p.box.engine.dial(p.box, host, 6379);
  if ('why' in d || d.svc.kind !== 'redis') { p.fail(`Could not connect to Redis at ${host}:6379: ${'why' in d && d.why === 'noname' ? 'Name does not resolve' : 'Connection refused'}\n`); return 1; }
  const svc = d.svc; if (pass) svc.run(['AUTH', pass]);
  if (d.box !== p.box) p.box.engine.onEvent({ send: [p.box.id, d.box.id], label: rest[0]?.toUpperCase(), color: 'red' });
  const words = (l: string) => (l.match(/"[^"]*"|'[^']*'|\S+/g) ?? []).map((w) => w.replace(/^(["'])(.*)\1$/, '$2'));
  if (!rest.length && p.stdin) { p.print(p.stdin.trim().split('\n').map((l) => `${svc.run(words(l))}\n`).join('')); return 0; }
  if (!rest.length) { p.box.store.repl = { kind: 'redis', host, run: (l: string) => `${svc.run(words(l))}\n` }; return -1; }
  // Without a terminal the real client leaves the decoration off.
  p.print(`${svc.run(rest).split('\n').map((l) => l.replace(/^\d+\) /, '').replace(/^\(integer\) /, '').replace(/^"(.*)"$/, '$1').replace(/^\((nil|empty array)\)$/, '').replace(/^\(error\) /, '')).join('\n')}\n`); return 0;
};

// Small apps

const hostOf = (p: Proc): AppHost => ({
  env: p.env, hostname: p.box.hostname, pid: p.pid, now: () => p.clock.now(), read: (f) => p.read(f), write: (f, t) => { const q = f.startsWith('/') ? f : join(p.cwd, f); const w = p.may(q); if (!w) p.box.fs.write(q, t); return w; }, installed: () => true,
  redis: (host, port, args) => { const d = p.box.engine.dial(p.box, host, port); if ('why' in d) return { error: d.why === 'noname' ? `Error -2 connecting to ${host}:${port}. Name does not resolve.` : `Error 111 connecting to ${host}:${port}. Connection refused.` }; if (d.svc.kind !== 'redis') return { error: 'Protocol error' }; p.box.engine.onEvent({ send: [p.box.id, d.box.id], label: args[0].toUpperCase(), color: 'red' }); return d.svc.run(args).replace(/^\(integer\) /, '').replace(/^"(.*)"$/, '$1'); },
});
async function runApp(p: Proc, app: App, file: string): Promise<number> {
  const h = hostOf(p); const js = app.lang === 'js'; const say = (l: string[], req?: Req) => { for (const x of l) p.print(`${value(app, x, h, req)}\n`); };
  if (app.odd) { p.fail(`[practice page] ${file} uses "${app.odd}", which this page can't run. It runs small web servers and scripts like the ones in the labs. Try this program on a real Docker.\n`); return 1; }
  const broke = (m: string) => { p.fail(js ? `${file}\n${' '.repeat(4)}throw new Error(...)\n    ^\n\nError: ${m}\n    at Object.<anonymous> (${file})\n\nNode.js v24.24.0\n` : `Traceback (most recent call last):\n  File "${file}", line 1, in <module>\n${/^\[Errno 2\]/.test(m) ? 'FileNotFoundError' : 'RuntimeError'}: ${m}\n`); return 1; };
  try { say(app.logs); if (app.crash) { const m = value(app, app.crash, h); if (m) return broke(m); } } catch (e) { return broke((e as Error).message); }
  for (const t of app.every) { const beat = () => p.clock.timer(t.ms, () => { if (p.dead) return; if (p.box.state !== 'paused') p.print(`${value(app, t.log, h)}\n`); beat(); }); beat(); }
  if (!app.port) return app.every.length ? p.halt() : 0;
  const port = +value(app, app.port, h) || 3000; p.mem = js ? 44 : 27;
  if ([...p.box.procs].some((q) => q !== p && q.ports.has(port))) return broke(`listen EADDRINUSE: address already in use :::${port}`);
  p.listen(port, { kind: 'http', local: app.local, on: (r) => {
    const path = r.path.split('?')[0]; const route = app.routes.find((x) => x.path === path) ?? app.routes.find((x) => x.path === '*');
    let res: Res;
    if (!route) res = { status: 404, type: 'text/html', body: js ? `<!DOCTYPE html>\n<html lang="en">\n<body>\n<pre>Cannot ${r.method} ${path}</pre>\n</body>\n</html>\n` : '<!doctype html>\n<html lang=en>\n<title>404 Not Found</title>\n<h1>Not Found</h1>\n<p>The requested URL was not found on the server.</p>\n' };
    else { try { say(route.log, r); const body = value(app, route.body, h, r); res = { status: +route.status, type: route.json || /^\s*[{[]/.test(body) ? 'application/json' : /^\s*</.test(body) ? 'text/html' : 'text/plain', body }; } catch (e) { p.fail(`${js ? 'Error' : 'redis.exceptions.ConnectionError'}: ${(e as Error).message}\n`); res = { status: 500, type: 'text/html', body: '<!doctype html>\n<html lang=en>\n<title>500 Internal Server Error</title>\n<h1>Internal Server Error</h1>\n' }; } }
    if (!js) p.fail(`${r.from} - - [${clf(p.clock.now()).slice(0, 20)}] "${r.method} ${r.path} HTTP/1.1" ${res.status} -\n`);
    return res;
  } });
  if (js) say(app.after); else p.fail(` * Serving Flask app '${base(file).replace('.py', '')}'\n * Debug mode: off\nWARNING: This is a development server. Do not use it in a production deployment. Use a production WSGI server instead.\n * Running on ${app.local ? `http://127.0.0.1:${port}` : `all addresses (0.0.0.0)\n * Running on http://127.0.0.1:${port}\n * Running on http://${p.box.ip || '127.0.0.1'}:${port}`}\nPress CTRL+C to quit\n`);
  if (app.term) p.handlers.set('SIGTERM', () => { say(app.term!); return 0; });
  return p.halt();
}
const node: Program = async (a, p) => {
  if (a[0] === '-v' || a[0] === '--version') { p.print('v24.24.0\n'); return 0; }
  if (a[0] === '-e' || a[0] === '-p') { const src = a[1] ?? ''; const app = parseJs(a[0] === '-p' ? `console.log(${src})` : src); return runApp(p, app, '[eval]'); }
  if (a[0] === '--watch') a = a.slice(1);
  if (!a[0]) return p.stdin ? runApp(p, parseJs(p.stdin), '[stdin]') : p.box.spec.interactive && p.pid === 1 ? p.halt() : 0;
  const f = a[0].startsWith('/') ? a[0] : join(p.cwd, a[0]); const src = p.box.fs.read(f) ?? p.box.fs.read(`${f}.js`) ?? p.box.fs.read(join(f, 'index.js'));
  const lost = (m: string, why: string) => { p.fail(`node:internal/modules/cjs/loader:1580\n  throw err;\n  ^\n\nError: Cannot find module '${m}'\n${why}    at Module._resolveFilename (node:internal/modules/cjs/loader:1576:15)\n    at node:internal/main/run_main_module:33:47 {\n  code: 'MODULE_NOT_FOUND',\n  requireStack: [${why ? `\n    '${f}'\n  ` : ''}]\n}\n\nNode.js v24.24.0\n`); return 1; };
  if (src === undefined) return lost(f, '');
  const app = parseJs(src);
  if (app.missing) { let ok = false; for (let d = join(f, '..'); ; d = join(d, '..')) { if (p.box.fs.isDir(join(d, 'node_modules', app.missing))) { ok = true; break; } if (d === '/') break; } if (!ok) return lost(app.missing, `Require stack:\n- ${f}\n`); }
  return runApp(p, app, f);
};
const npm: Program = async (a, p) => {
  if (a[0] === '-v' || a[0] === '--version') { p.print('11.16.2\n'); return 0; }
  const text = p.read('package.json'); if (text === undefined) { p.fail(`npm error code ENOENT\nnpm error syscall open\nnpm error path ${join(p.cwd, 'package.json')}\nnpm error errno -2\nnpm error enoent Could not read package.json: Error: ENOENT: no such file or directory, open '${join(p.cwd, 'package.json')}'\n`); return 254; }
  let pkg: { name?: string; version?: string; scripts?: Record<string, string>; dependencies?: Record<string, string>; devDependencies?: Record<string, string> }; try { pkg = JSON.parse(text); } catch { p.fail('npm error code EJSONPARSE\nnpm error path package.json\nnpm error JSON.parse Failed to parse JSON data.\n'); return 1; }
  if (['ci', 'install', 'i'].includes(a[0])) {
    if (a[0] === 'ci' && p.read('package-lock.json') === undefined) { p.fail('npm error code EUSAGE\nnpm error\nnpm error The `npm ci` command can only install with an existing package-lock.json or\nnpm error npm-shrinkwrap.json with lockfileVersion >= 1.\n'); return 1; }
    if (!p.box.engine.online(p.box) && p.box.running) { p.fail('npm error code EAI_AGAIN\nnpm error syscall getaddrinfo\nnpm error request to https://registry.npmjs.org failed\n'); return 1; }
    const w = p.may(join(p.cwd, 'node_modules')); if (w) { p.fail(`npm error code EACCES\nnpm error syscall mkdir\nnpm error path ${join(p.cwd, 'node_modules')}\nnpm error Error: EACCES: permission denied, mkdir '${join(p.cwd, 'node_modules')}'\n`); return 243; }
    const prod = a.some((x) => /omit=dev|production/.test(x)); const add = a.slice(1).filter((x) => !x.startsWith('-')); const deps = [...Object.keys(pkg.dependencies ?? {}), ...(prod ? [] : Object.keys(pkg.devDependencies ?? {})), ...add];
    await p.clock.later(900); if (p.dead) return 137;
    for (const d of deps) p.box.fs.write(join(p.cwd, 'node_modules', d, 'package.json'), `{"name":"${d}"}\n`);
    const n = deps.reduce((s, d) => s + ({ express: 65, vite: 14, react: 1 }[d] ?? 7), 0); p.print(deps.length ? `\nadded ${n} packages, and audited ${n + 1} packages in 1s\n\nfound 0 vulnerabilities\n` : '\nup to date, audited 1 package in 210ms\n\nfound 0 vulnerabilities\n'); return 0;
  }
  const name = a[0] === 'run' ? a[1] : a[0]; const cmd = pkg.scripts?.[name];
  if (!cmd) { p.fail(`npm error Missing script: "${name}"\nnpm error\nnpm error To see a list of scripts, run:\nnpm error   npm run\n`); return 1; }
  p.print(`\n> ${pkg.name ?? 'app'}@${pkg.version ?? '1.0.0'} ${name}\n> ${cmd}\n\n`);
  // npm does not hand SIGTERM on to a server that has no handler of its own.
  const q = new Proc(p.box, ['sh', '-c', cmd], (s, e) => (e ? p.fail(s) : p.print(s)), { user: p.user, cwd: p.cwd, env: p.env }); p.onFinish.push(() => q.finish(137)); p.handlers.set('SIGTERM', () => { q.signal('SIGTERM'); return null; });
  void script(q, cmd, 'sh', ['sh']).then((c) => q.finish(c)); return q.done;
};
const python: Program = async (a, p) => {
  if (a[0] === '-V' || a[0] === '--version') { p.print('Python 3.14.11\n'); return 0; }
  if (a[0] === '-u') a = a.slice(1);
  if (a[0] === '-m' && a[1] === 'http.server') { const port = +(a.find((x) => /^\d+$/.test(x)) ?? 8000); const at = a.indexOf('--directory'); const root = at >= 0 ? a[at + 1] : p.cwd; p.mem = 18; p.print(`Serving HTTP on 0.0.0.0 port ${port} (http://0.0.0.0:${port}/) ...\n`); p.listen(port, { kind: 'http', on: (r) => { const f = join(root, r.path); const t = p.box.fs.read(r.path.endsWith('/') ? join(f, 'index.html') : f); const dir = p.box.fs.isDir(f); const status = t !== undefined || dir ? 200 : 404; p.fail(`${r.from} - - [${clf(p.clock.now()).slice(0, 20)}] "${r.method} ${r.path} HTTP/1.1" ${status} -\n`); return t !== undefined ? { status, type: r.path.endsWith('/') ? 'text/html' : mime(f), body: t } : dir ? { status, type: 'text/html', body: `<!DOCTYPE HTML>\n<html lang="en">\n<head>\n<title>Directory listing for ${r.path}</title>\n</head>\n<body>\n<h1>Directory listing for ${r.path}</h1>\n<ul>\n${p.box.fs.list(f).map((x) => `<li><a href="${x}">${x}</a></li>`).join('\n')}\n</ul>\n</body>\n</html>\n` } : { status, type: 'text/html', body: '<!DOCTYPE HTML>\n<html lang="en">\n<body>\n<h1>Error response</h1>\n<p>Error code: 404</p>\n<p>Message: File not found.</p>\n</body>\n</html>\n' }; } }); return p.halt(); }
  if (a[0] === '-m' && a[1] === 'pip') return pip(a.slice(2), p);
  if (a[0] === '-c') return runApp(p, parsePy(a[1] ?? ''), '<string>');
  let src: string | undefined; let f = '';
  if (!a[0]) return p.stdin ? runApp(p, parsePy(p.stdin), '<stdin>') : 0;
  f = a[0].startsWith('/') ? a[0] : join(p.cwd, a[0]); src = p.box.fs.read(f);
  if (src === undefined) { p.fail(`python: can't open file '${f}': [Errno 2] No such file or directory\n`); return 2; }
  const app = parsePy(src); if (app.missing && !p.box.fs.isDir(`/usr/local/lib/python3.14/site-packages/${app.missing}`)) { const l = src.split('\n').findIndex((x) => new RegExp(`^\\s*(from|import) ${app.missing}`).test(x)); p.fail(`Traceback (most recent call last):\n  File "${f}", line ${l + 1}, in <module>\n    ${src.split('\n')[l]}\nModuleNotFoundError: No module named '${app.missing}'\n`); return 1; }
  return runApp(p, app, f);
};
const pip: Program = async (a, p) => {
  if (a[0] !== 'install') { p.print('pip 26.2 from /usr/local/lib/python3.14/site-packages/pip (python 3.14)\n'); return 0; }
  const at = a.findIndex((x) => x === '-r' || x === '--requirement'); let names = a.slice(1).filter((x, i, l) => !x.startsWith('-') && !['-r', '--requirement'].includes(l[i - 1]));
  if (at >= 0) { const t = p.read(a[at + 1]); if (t === undefined) { p.fail(`ERROR: Could not open requirements file: [Errno 2] No such file or directory: '${a[at + 1]}'\n`); return 1; } names = [...names, ...t.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))]; }
  if (p.box.running && !p.box.engine.online(p.box)) { p.fail(`WARNING: Retrying after connection broken by 'NewConnectionError': /simple/${names[0]}/\nERROR: Could not find a version that satisfies the requirement ${names[0]} (from versions: none)\n`); return 1; }
  const KEEP = '/root/.cache/pip'; const keeps = !a.includes('--no-cache-dir') && p.box.fs.mounts.some((m) => m.at === KEEP || KEEP.startsWith(`${m.at}/`)); const VER: Record<string, string> = { flask: '3.1.3', redis: '7.2.1', requests: '2.34.0' };
  for (const n of names) { const k = n.split(/[=<>~[ ]/)[0].toLowerCase(); const v = n.match(/==([\d.]+)/)?.[1] ?? VER[k] ?? '1.0.0'; const wheel = `${k}-${v}-py3-none-any.whl`; const kb = 40 + [...wheel].reduce((x, ch) => x * 7 + ch.charCodeAt(0), 0) % 380; const had = keeps && p.box.fs.isFile(`${KEEP}/${wheel}`); await p.clock.later(had ? 60 : 700); if (p.dead) return 137; p.print(`Collecting ${n}\n  ${had ? 'Using cached' : 'Downloading'} ${wheel} (${kb} kB)\n`); if (keeps) p.box.fs.write(`${KEEP}/${wheel}`, 'wheel'); p.box.fs.write(`/usr/local/lib/python3.14/site-packages/${k}/__init__.py`, ''); }
  p.print(`Successfully installed ${names.map((n) => { const k = n.split(/[=<>~[ ]/)[0].toLowerCase(); return `${k}-${n.match(/==([\d.]+)/)?.[1] ?? VER[k] ?? '1.0.0'}`; }).join(' ')}\n`); return 0;
};

/** What `go build` makes: a stand-in that behaves like the small server it was built from. */
interface Sim { kind: 'go'; port: number; lines: string[]; routes: [string, string][]; }
const simBinary = (s: Sim): Program => async (_a, p) => { p.mem = 4; for (const l of s.lines) p.fail(`${day(p.clock.now()).replace(/-/g, '/')} ${l}\n`); if (!s.port) return 0; const port = +(p.env.PORT || s.port); p.listen(port, { kind: 'http', on: (r) => { const hit = s.routes.find(([x]) => x === r.path) ?? s.routes.find(([x]) => x === '/'); return hit ? { status: 200, type: 'text/plain; charset=utf-8', body: hit[1].replace(/%HOST%/g, p.box.hostname).replace(/%PATH%/g, r.path) } : { status: 404, type: 'text/plain', body: '404 page not found\n' }; } }); return p.halt(); };
const go: Program = async (a, p) => {
  if (a[0] === 'version') { p.print('go version go1.27.5 linux/amd64\n'); return 0; }
  if (a[0] === 'mod') return 0;
  if (a[0] !== 'build') { p.fail(`go ${a[0]}: this practice page only knows go build and go version\n`); return 2; }
  const i = a.indexOf('-o'); const srcs = p.box.fs.list(p.cwd).filter((f) => f.endsWith('.go')); if (!srcs.length) { p.fail(`no Go files in ${p.cwd}\n`); return 1; }
  const src = srcs.map((f) => p.read(f)).join('\n'); const str = (s: string) => s.replace(/\\n/g, '\n').replace(/\\"/g, '"'); const routes: [string, string][] = [];
  for (const m of src.matchAll(/HandleFunc\("(?:GET )?([^"]+)",\s*func[^{]*\{([\s\S]*?)\n\t?\}\)/g)) { const t = m[2].match(/Fprint(?:f|ln)?\(w,\s*"((?:\\.|[^"\\])*)"/); if (t) routes.push([m[1], str(t[1]).replace(/%s|%v|%q/g, /Hostname/.test(src) ? '%HOST%' : '%PATH%') + (/Fprintln/.test(m[2]) ? '\n' : '')]); }
  const port = +(src.match(/ListenAndServe\(":(\d+)"/)?.[1] ?? 0); const lines = [...src.matchAll(/^\s*(?:log|fmt)\.Print(?:ln|f)?\("((?:\\.|[^"\\])*)"\)/gm)].map((m) => str(m[1]));
  await p.clock.later(1500); if (p.dead) return 137; const out = i >= 0 ? a[i + 1] : 'main'; const q = out.startsWith('/') ? out : join(p.cwd, out); p.box.fs.write(p.box.fs.isDir(q) ? join(q, 'main') : q, `#!sim ${JSON.stringify({ kind: 'go', port, lines, routes } satisfies Sim)}`); return 0;
};

/** Official images start through a small script; this is what those scripts do. */
const entry: Program = async (a, p) => {
  const im = p.box.spec.image.files;
  if (im.isFile('/usr/sbin/nginx')) { if (/^nginx(-debug)?$/.test(a[0] ?? '')) p.print('/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration\n/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/\n/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh\n/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh\n/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh\n/docker-entrypoint.sh: Configuration complete; ready for start up\n'); return run(p, a); }
  if (im.isFile('/usr/local/bin/redis-server')) { if (a[0]?.startsWith('-') || /\.conf$/.test(a[0] ?? '')) a = ['redis-server', ...a]; if (a[0] === 'redis-server' && !p.user) p.user = 'redis'; return run(p, a); }
  if (im.isFile('/usr/local/bin/postgres')) { if (a[0]?.startsWith('-')) a = ['postgres', ...a]; if (a[0] === 'postgres' && !p.user) p.user = 'postgres'; return run(p, a); }
  if (im.isFile('/usr/local/bin/node') && (a[0]?.startsWith('-') || !which(p.box, a[0] ?? '', p.env, p.cwd))) a = ['node', ...a];
  return run(p, a);
};
const registry: Program = async (_a, p) => {
  p.mem = 14; p.box.engine.shelves.set(p.box, (p.box.store.shelf as Map<string, never>) ?? new Map()); p.box.store.shelf = p.box.engine.shelves.get(p.box); 
  p.fail(`time="${new Date(p.clock.now()).toISOString()}" level=info msg="listening on [::]:5000" go.version=go1.25.5 instance.id=${p.box.id.slice(0, 8)} service=registry version=3.1.5\n`);
  p.listen(5000, { kind: 'http', on: (r) => { const s = p.box.engine.shelves.get(p.box) ?? new Map(); const js = (o: unknown, status = 200): Res => ({ status, type: 'application/json', body: `${JSON.stringify(o)}\n` }); if (r.path === '/v2/') return js({}); if (r.path.startsWith('/v2/_catalog')) return js({ repositories: [...new Set([...s.keys()].map((k) => k.split(':')[0]))].sort() }); const m = r.path.match(/^\/v2\/(.+)\/tags\/list$/); if (m) { const tags = [...s.keys()].filter((k) => k.split(':')[0] === m[1]).map((k) => k.split(':')[1]); return tags.length ? js({ name: m[1], tags }) : js({ errors: [{ code: 'NAME_UNKNOWN', message: 'repository name not known to registry', detail: { name: m[1] } }] }, 404); } return { status: 404, type: 'text/plain', body: '404 page not found\n' }; } });
  p.handlers.set('SIGTERM', () => 0); return p.halt();
};
const HELLO = `
Hello from Docker!
This message shows that your installation appears to be working correctly.

To generate this message, Docker took the following steps:
 1. The Docker client contacted the Docker daemon.
 2. The Docker daemon pulled the "hello-world" image from the Docker Hub.
    (amd64)
 3. The Docker daemon created a new container from that image which runs the
    executable that produces the output you are currently reading.
 4. The Docker daemon streamed that output to the Docker client, which sent it
    to your terminal.

To try something more ambitious, you can run an Ubuntu container with:
 $ docker run -it ubuntu bash

Share images, automate workflows, and more with a free Docker ID:
 https://hub.docker.com/

For more examples and ideas, visit:
 https://docs.docker.com/get-started/

`;
const sh = (name: string): Program => async (a, p) => {
  const i = a.findIndex((x) => /^-[a-z]*c$/.test(x));
  if (i < 0) { const f = a.find((x) => !x.startsWith('-')); if (f) { const t = p.read(f); if (t === undefined) { p.fail(`${name}: can't open '${f}': No such file or directory\n`); return 2; } return script(p, t.replace(/^#!.*\n?/, ''), name, a.slice(a.indexOf(f))); } if (p.stdin) return script(p, p.stdin, name, [name]); return p.box.spec.tty || p.box.spec.interactive ? p.halt() : 0; }
  const text = a[i + 1] ?? '';
  // Alpine's sh turns into the last command it runs, so that command becomes the main process.
  const mask = text.replace(/'[^']*'|"(?:\\.|[^"])*"/g, (m) => 'x'.repeat(m.length)).trimEnd().replace(/;$/, ' ');
  const plain = !/[|&]|\bfor\b|\bwhile\b|\bif\b|\(/.test(mask); const cutAt = Math.max(mask.lastIndexOf(';'), mask.lastIndexOf('\n')) + 1; const last = text.slice(cutAt, mask.length).trim();
  if (name === 'sh' && plain && p.box.fs.isFile('/bin/ash') && last && !/^(cd|export|exit|echo|\w+=)/.test(last)) { const before = text.slice(0, cutAt); if (before.trim()) await script(p, before, 'sh', ['sh']); if (p.dead) return 137; return script(p, `exec ${last}`, 'sh', ['sh']).then((c) => c); }
  return script(p, text, name, ['sh', ...a.slice(i + 3)]);
};

const PROGRAMS: Record<string, Program> = {
  nginx, 'httpd-foreground': httpd, httpd, 'redis-server': redisServer, 'redis-cli': redisCli, postgres, psql, node, npm, python, python3: python, pip, pip3: pip, go,
  pg_isready: async (a, p) => { const i = a.indexOf('-h'); const d = p.box.engine.dial(p.box, i >= 0 ? a[i + 1] : 'localhost', 5432); const ok = !('why' in d); p.print(`${i >= 0 ? `${a[i + 1]}:5432` : '/run/postgresql:5432'} - ${ok ? 'accepting connections' : 'no response'}\n`); return ok ? 0 : 2; },
  hello: async (_a, p) => { p.print(HELLO); return 0; },
  'docker-entrypoint.sh': entry, 'entrypoint.sh': async (a, p) => (p.box.spec.image.files.isFile('/bin/registry') ? (p.argv = ['registry', 'serve', '/etc/distribution/config.yml'], registry(a, p)) : run(p, a[0]?.startsWith('-') || a[0]?.startsWith('http') ? ['curl', ...a] : a)), registry,
  sh: sh('sh'), ash: sh('sh'), bash: sh('bash'), yes: async (a, p) => { p.print(`${a[0] ?? 'y'}\n`.repeat(5)); return 0; },
  tail: async (a, p) => { if (a.includes('/dev/null') || a.includes('/dev/zero')) { if (a.includes('/dev/zero')) return hog(p, 1024 ** 4); return p.halt(); } const c = asProgram(FILE_COMMANDS.tail); return c(a, p); },
};
/** Something that wants a lot of memory. */
export async function hog(p: Proc, want: number): Promise<number> { const lim = p.box.spec.memory; p.mem = Math.min(want, lim || want) / 1024 ** 2; if (lim && want > lim) { await p.clock.later(400); if (p.dead) return 137; p.box.oom = true; if (p.pid !== 1) return 137; p.finish(137); return 137; } if (!lim && want > 1024 ** 3) { p.fail('[practice page] Without a memory limit this would eat all the memory of the host. Set one with --memory.\n'); return 1; } return p.halt(); }

export const netFail = (tool: 'curl' | 'wget', f: Fail & { host: string; port: number }): [string, number] => {
  if (f.why === 'outside') return [`${tool}: this practice page has no way out to the internet, so it can't reach ${f.host}.\n`, 6];
  if (tool === 'wget') return [f.why === 'noname' ? `wget: bad address '${f.host}${f.port === 80 ? '' : `:${f.port}`}'\n` : f.why === 'unreachable' ? `wget: can't connect to remote host (${f.ip}): Network unreachable\n` : f.why === 'reset' ? 'wget: error getting response: Connection reset by peer\n' : `wget: can't connect to remote host (${f.ip}): Connection refused\n`, 1];
  return f.why === 'noname' ? [`curl: (6) Could not resolve host: ${f.host}\n`, 6] : f.why === 'reset' ? ['curl: (56) Recv failure: Connection reset by peer\n', 56] : [`curl: (7) Failed to connect to ${f.host} port ${f.port} after 0 ms: Couldn't connect to server\n`, 7];
};
/** curl, for the host (box is null) and inside containers. */
export const curl = (engine: () => import('./engine').Engine, box: () => Box | null): Command => async (args, c) => {
  let url = ''; let method = ''; let body = ''; const headers: Record<string, string> = {}; let head = false; let inc = false; let quiet = false; let show = false; let fail = false; let out = ''; let w = ''; let time = 0;
  for (let i = 0; i < args.length; i++) { const a = args[i]; if (/^-[a-zA-Z]{2,}$/.test(a) && !a.startsWith('--')) { const l = a.slice(1).split(''); const val = 'XdHowm'; const k = l.findIndex((x) => val.includes(x)); args.splice(i, 1, ...l.slice(0, k < 0 ? undefined : k + 1).map((x) => `-${x}`), ...(k >= 0 && k < l.length - 1 ? [l.slice(k + 1).join('')] : [])); i--; continue; }
    if (a === '-X' || a === '--request') method = args[++i]; else if (a === '-d' || a === '--data' || a === '--data-raw' || a === '--json') { body = args[++i]; method ||= 'POST'; } else if (a === '-H' || a === '--header') { const [k, ...v] = args[++i].split(':'); headers[k] = v.join(':').trim(); } else if (a === '-I' || a === '--head') { head = true; } else if (a === '-i' || a === '--include') inc = true; else if (a === '-s' || a === '--silent') quiet = true; else if (a === '-S' || a === '--show-error') show = true; else if (a === '-f' || a === '--fail') fail = true; else if (a === '-L' || a === '-v' || a === '-k' || a === '--location') continue; else if (a === '-o' || a === '--output') out = args[++i]; else if (a === '-w' || a === '--write-out') w = args[++i]; else if (a === '-m' || a === '--max-time' || a === '--connect-timeout' || a === '--retry') time = +args[++i]; else if (a.startsWith('--resolve') || a === '--unix-socket') { c.err(`curl: this practice page doesn't simulate ${a}\n`); return 2; } else if (a.startsWith('-')) continue; else url = a; }
  void time; if (!url) { c.err("curl: try 'curl --help' for more information\n"); return 2; }
  const r = await engine().http(box(), url, { method: head ? 'HEAD' : method || 'GET', body, headers });
  if (!('res' in r)) { const [m, code] = netFail('curl', r); if (!quiet || show) c.err(m); if (w) c.out(w.replace(/%\{http_code\}/g, '000').replace(/\\n/g, '\n')); return code; }
  const { res } = r; if (fail && res.status >= 400) { if (!quiet || show) c.err(`curl: (22) The requested URL returned error: ${res.status}\n`); return 22; }
  const text = (head || inc ? `HTTP/1.1 ${res.status} ${reason(res.status)}\r\n${Object.entries({ ...res.headers, Date: new Date(c.sh.clock.now()).toUTCString(), 'Content-Type': res.type, 'Content-Length': String(res.body.length) }).map(([k, v]) => `${k}: ${v}`).join('\r\n')}\r\n\r\n` : '').replace(/\r/g, '') + (head ? '' : res.body);
  if (out) { if (out !== '/dev/null') c.fs.write(c.sh.path(out), text); } else c.out(text);
  if (w) c.out(w.replace(/%\{http_code\}/g, String(res.status)).replace(/\\n/g, '\n')); return 0;
};

// Everyday commands that need to know which container they are in.

const add = (name: string, f: (args: string[], p: Proc) => number | Promise<number>) => { PROGRAMS[name] = f; };
add('ps', (a, p) => {
  const other = p.box.spec.pidOf; const near = other && other !== 'host' ? p.box.engine.boxes.find((b) => b.id === other) : undefined;
  if (other === 'host') { const l = p.box.engine.boxes.filter((b) => b.running && b !== p.box).flatMap((b) => b.procs.map((q) => [String(b.outer + q.pid), b.who(q.user).name, q.argv.join(' ')])); p.print(`PID   USER     TIME  COMMAND\n${[['1', 'root', '/sbin/init'], ['612', 'root', 'containerd'], ['655', 'root', 'dockerd -H fd://'], ...l, [String(p.pid), p.box.who(p.user).name, p.argv.join(' ')]].map(([i, w, t]) => `${i.padStart(5)} ${w.padEnd(8)}  0:00 ${t}`).join('\n')}\n`); return 0; }
  const all = [...(near?.procs ?? []), ...p.box.procs].sort((x, y) => x.pid - y.pid); const init = p.box.spec.init; const u = (q: Proc) => p.box.who(q.user).name; const deb = p.box.fs.isFile('/usr/bin/apt-get');
  const rows = all.flatMap((q) => { const kids = q.argv[0] === 'nginx' && q.ports.size ? [[String(q.pid + 28), 'nginx', 'nginx: worker process'], [String(q.pid + 29), 'nginx', 'nginx: worker process']] : []; const title = q.argv[0] === 'nginx' && q.ports.size ? `nginx: master process ${q.argv.join(' ')}` : q.argv[0] === 'redis-server' ? 'redis-server *:6379' : q.argv.join(' '); return [...(init && q.pid === 1 ? [['1', 'root', `/sbin/docker-init -- ${title}`], ['7', u(q), title]] : [[String(q.pid), u(q), title]]), ...kids]; });
  if (deb || a.includes('aux') || a.includes('-ef')) p.print(`USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\n${rows.map(([i, w, t]) => `${w.padEnd(8)} ${i.padStart(7)}  0.0  0.1   9000  4000 ?        Ss   ${new Date(p.clock.now()).toISOString().slice(11, 16)}   0:00 ${t}`).join('\n')}\n`); else p.print(`PID   USER     TIME  COMMAND\n${rows.map(([i, w, t]) => `${i.padStart(5)} ${w.padEnd(8)}  0:00 ${t}`).join('\n')}\n`); return 0;
});
add('hostname', (a, p) => { p.print(`${a[0] === '-i' ? p.box.ip || '127.0.0.1' : p.box.hostname}\n`); return 0; });
add('whoami', (a, p) => { if (p.box.spec.image.files.isFile('/whoami')) return whoami(a, p); const w = p.box.who(p.user); if (!w.known) { p.fail(`whoami: unknown uid ${w.id}\n`); return 1; } p.print(`${w.name}\n`); return 0; });
add('id', (a, p) => { const w = p.box.who(p.user); const g = p.user.split(':')[1]; if (a[0] === '-u') p.print(`${w.id}\n`); else if (a[0] === '-un') p.print(`${w.name}\n`); else p.print(w.id === '0' ? 'uid=0(root) gid=0(root) groups=0(root)\n' : `uid=${w.id}${w.known ? `(${w.name})` : ''} gid=${g ?? (w.known ? w.id : 0)}${w.known && !g ? `(${w.name})` : g ? '' : '(root)'} groups=${g ?? (w.known ? w.id : 0)}${w.known && !g ? `(${w.name})` : g ? '' : '(root)'}\n`); return 0; });
add('printenv', (a, p) => { const e = Object.entries(p.env); if (!a.length) { p.print(e.map(([k, v]) => `${k}=${v}\n`).join('')); return 0; } let code = 0; for (const n of a) if (p.env[n] === undefined) code = 1; else p.print(`${p.env[n]}\n`); return code; });
add('uname', (a, p) => { p.print(a.includes('-a') ? `Linux ${p.box.hostname} 6.17.0-lab #1 SMP PREEMPT_DYNAMIC x86_64 Linux\n` : a.includes('-r') ? '6.17.0-lab\n' : a.includes('-m') ? 'x86_64\n' : 'Linux\n'); return 0; });
add('df', (a, p) => { p.print(`Filesystem                Size      Used Available Use% Mounted on\noverlay                  58.4G     11.2G     44.2G  20% /\n${p.box.fs.mounts.filter((m) => !/^\/(etc|sys|proc)\//.test(m.at)).map((m) => `${(p.box.spec.mounts.find((x) => x.dst === m.at)?.type === 'tmpfs' ? 'tmpfs' : '/dev/vda1').padEnd(24)} 58.4G     11.2G     44.2G  20% ${m.at}\n`).join('')}`); void a; return 0; });
add('mount', (_a, p) => { p.print(`overlay on / type overlay (${p.box.spec.readonly ? 'ro' : 'rw'},relatime)\nproc on /proc type proc (rw,nosuid,nodev,noexec,relatime)\n${p.box.spec.mounts.map((m) => `${m.type === 'tmpfs' ? 'tmpfs' : '/dev/vda1'} on ${m.dst} type ${m.type === 'tmpfs' ? 'tmpfs' : 'ext4'} (${m.ro ? 'ro' : 'rw'},relatime)\n`).join('')}`); return 0; });
add('kill', (a, p) => { const s = a.find((x) => x.startsWith('-'))?.slice(1) ?? 'TERM'; const sig = ({ 9: 'SIGKILL', 15: 'SIGTERM', 2: 'SIGINT', 1: 'SIGHUP', 3: 'SIGQUIT' } as Record<string, string>)[s] ?? (s.startsWith('SIG') ? s : `SIG${s}`); for (const x of a.filter((y) => /^\d+$/.test(y))) { const q = p.box.procs.find((y) => y.pid === +x); if (!q) { p.fail(`sh: can't kill pid ${x}: No such process\n`); return 1; } if (q.pid === 1 && sig === 'SIGKILL') continue; q.signal(sig); } return 0; });
add('chown', (a, p) => { const f = a.filter((x) => !x.startsWith('-')); const who = f.shift() ?? ''; if (!p.box.can('CHOWN') || p.box.who(p.user).id !== '0') { p.fail(`chown: ${f[0]}: Operation not permitted\n`); return 1; } const u = p.box.who(who.split(':')[0]); if (!u.known && !/^\d+$/.test(u.name)) { p.fail(`chown: unknown user/group ${who}\n`); return 1; } for (const x of f) { const q = x.startsWith('/') ? join(x) : join(p.cwd, x); if (!p.box.fs.has(q)) { p.fail(`chown: ${x}: No such file or directory\n`); return 1; } const w = p.may(q); if (w === 'Read-only file system') { p.fail(`chown: ${x}: ${w}\n`); return 1; } p.box.fs.chown(q, u.name); } return 0; });
add('chmod', () => 0); add('sync', () => 0); add('ln', () => 0); add('install', () => 0);
const newUser: Program = (a, p) => { const names = a.filter((x, i) => !x.startsWith('-') && !['-u', '-G', '-g', '-h', '-s', '-d', '--uid', '--gid', '--home', '--shell'].includes(a[i - 1])); const n = names[names.length - 1] ?? ''; const i = a.findIndex((x) => x === '-u' || x === '--uid'); const w = p.may('/etc/passwd'); if (w) { p.fail(`adduser: ${w}\n`); return 1; } const cur = p.box.fs.read('/etc/passwd') ?? ''; if (new RegExp(`^${n}:`, 'm').test(cur)) { p.fail(`adduser: user '${n}' in use\n`); return 1; } const id = i >= 0 ? a[i + 1] : a.includes('-S') || a.includes('--system') ? '100' : '1000'; p.box.fs.write('/etc/passwd', `${cur}${n}:x:${id}:${id}::/home/${n}:/bin/sh\n`); if (!a.includes('-H') && !a.includes('--no-create-home') && !a.includes('-S')) { p.box.fs.mkdir(`/home/${n}`); p.box.fs.chown(`/home/${n}`, n); } return 0; };
add('adduser', newUser); add('useradd', newUser); add('addgroup', () => 0); add('groupadd', () => 0);
const ONLINE = (p: Proc) => !p.box.running || p.box.engine.online(p.box);
const BINS: Record<string, string[]> = { curl: ['curl'], bash: ['bash'], git: ['git'], 'postgresql-client': ['psql'], redis: ['redis-cli'], jq: ['jq'], tini: ['tini'], 'iputils-ping': ['ping'], procps: ['ps'], nodejs: ['node'], python3: ['python3'], nginx: ['nginx'] };
const pkgs = (p: Proc, names: string[], dir: string) => { for (const n of names) for (const b of BINS[n] ?? [n]) p.box.fs.write(`${dir}/${b}`, '\u007fELF'); };
add('apk', async (a, p) => { const names = a.slice(1).filter((x) => !x.startsWith('-') && !x.startsWith('.')); if (a[0] === 'update') { p.print('OK: 27391 distinct packages available\n'); return 0; } if (a[0] === '--no-cache') a = [...a.slice(1), a[0]]; if (a[0] !== 'add') return 0; const w = p.may('/usr/bin/x'); if (w) { p.fail(w.startsWith('Read') ? 'ERROR: Unable to lock database: Read-only file system\nERROR: Failed to open apk database: Read-only file system\n' : 'ERROR: Unable to lock database: Permission denied\nERROR: Failed to open apk database: Permission denied\n'); return 99; } if (!ONLINE(p)) { p.fail(`WARNING: updating and opening https://dl-cdn.alpinelinux.org/alpine/v3.25/main/x86_64/APKINDEX.tar.gz: DNS: transient error (try again later)\nERROR: unable to select packages:\n  ${names[0]} (no such package):\n    required by: world[${names[0]}]\n`); return 1; } const bad = names.find((n) => !/^[a-z0-9][\w.+-]*$/.test(n)); if (bad) { p.fail(`ERROR: '${bad}' is not a valid world dependency\n`); return 1; } await p.clock.later(700); if (p.dead) return 137; p.print(names.map((n, i) => `(${i + 1}/${names.length}) Installing ${n}\n`).join('') + `Executing busybox-1.38.0-r0.trigger\nOK: ${9 + names.length * 4}.0 MiB in ${17 + names.length} packages\n`); pkgs(p, names, '/usr/bin'); if (!a.includes('--no-cache')) p.box.fs.write('/var/cache/apk/APKINDEX.tar.gz', 'x'); return 0; });
const apt: Program = async (a, p) => { const names = a.slice(1).filter((x) => !x.startsWith('-')); const w = p.may('/var/lib/apt/lists/x'); if (w) { p.fail(`E: Could not open lock file /var/lib/apt/lists/lock - open (13: ${w})\n`); return 100; } if (a[0] === 'update') { if (!ONLINE(p)) { p.print('Err:1 http://deb.debian.org/debian trixie InRelease\n  Temporary failure resolving \'deb.debian.org\'\n'); return 0; } await p.clock.later(600); p.print('Get:1 http://deb.debian.org/debian trixie InRelease [140 kB]\nGet:2 http://deb.debian.org/debian trixie/main amd64 Packages [9670 kB]\nFetched 9.8 MB in 1s (9812 kB/s)\nReading package lists...\n'); p.box.fs.write('/var/lib/apt/lists/deb.debian.org_debian_dists_trixie_main_binary-amd64_Packages', 'x'); return 0; } if (a[0] !== 'install') return 0; if (!p.box.fs.isDir('/var/lib/apt/lists') || !p.box.fs.list('/var/lib/apt/lists').length) { p.print('Reading package lists...\nBuilding dependency tree...\nReading state information...\n'); p.fail(`E: Unable to locate package ${names[0]}\n`); return 100; } await p.clock.later(900); if (p.dead) return 137; p.print(`Reading package lists...\nBuilding dependency tree...\nThe following NEW packages will be installed:\n  ${names.join(' ')}\n0 upgraded, ${names.length} newly installed, 0 to remove and 0 not upgraded.\n${names.map((n) => `Setting up ${n} ...\n`).join('')}`); pkgs(p, names, '/usr/bin'); return 0; };
add('apt-get', apt); add('apt', apt); add('update-ca-certificates', () => 0);
add('curl', async (a, p) => { let code = 0; const c = curl(() => p.box.engine, () => p.box); code = (await asProgram(c)(a, p)) as number; return code; });
add('wget', async (a, p) => { let url = ''; let out = ''; let quiet = false; let spider = false; for (let i = 0; i < a.length; i++) { const x = a[i]; if (x === '--spider') spider = true; else if (/^-[a-zA-Z]+-?$/.test(x)) { if (x.includes('q')) quiet = true; if (x.includes('O')) { const k = x.indexOf('O'); out = k < x.length - 1 ? x.slice(k + 1) : a[++i]; } else if (x === '-T' || x === '-t') i++; } else if (x.startsWith('--')) { if (x === '--quiet') quiet = true; if (x.startsWith('--output-document=')) out = x.split('=')[1]; } else url = x; } const r = await p.box.engine.http(p.box, url, { agent: 'Wget' }); const host = url.replace(/^https?:\/\//, '').split('/')[0]; const port = host.split(':')[1] ?? '80'; if (!quiet && ('res' in r || r.ip)) p.fail(`Connecting to ${host} (${r.ip}:${port})\n`); if (!('res' in r)) { const [m, code] = netFail('wget', r); p.fail(m); return code; } if (r.res.status >= 400) { p.fail(`wget: server returned error: HTTP/1.1 ${r.res.status} ${reason(r.res.status)}\n`); return 1; } if (spider) { if (!quiet) p.fail('remote file exists\n'); return 0; } if (out === '-' || out === '/dev/stdout') { if (!quiet) p.fail('writing to stdout\n'); p.print(r.res.body); } else { const f = out || url.split('/').filter(Boolean).slice(url.includes('://') ? 2 : 1).pop() || 'index.html'; if (out !== '/dev/null') { const q = f.startsWith('/') ? f : join(p.cwd, f); const w = p.may(q); if (w) { p.fail(`wget: can't open '${f}': ${w}\n`); return 1; } p.box.fs.write(q, r.res.body); } if (!quiet) p.fail(`saving to '${f}'\n'${f}' saved\n`); } return 0; });
add('ping', async (a, p) => { let n = Infinity; let sent = 0; const end = () => { p.print(`\n--- ${host} ping statistics ---\n${sent} packets transmitted, ${sent} packets received, 0% packet loss\nround-trip min/avg/max = 0.100/0.110/0.${100 + (sent > 1 ? 7 : 0)} ms\n`); return 0; }; let host = ''; for (let i = 0; i < a.length; i++) { const m = a[i].match(/^-c(\d*)$/); if (m) n = +(m[1] || a[++i]); else if (a[i] === '-W' || a[i] === '-w' || a[i] === '-i') i++; else if (!a[i].startsWith('-')) host = a[i]; } if (!p.box.can('NET_RAW') && p.box.who(p.user).id !== '0') { p.fail('ping: permission denied (are you root?)\n'); return 1; } const r = p.box.engine.resolve(p.box, host); if (!r) { p.fail(`ping: bad address '${host}'\n`); return 1; } p.print(`PING ${host} (${r.ip}): 56 data bytes\n`); if (r.box === 'outside' && !p.box.engine.online(p.box)) { p.fail('ping: sendto: Network unreachable\n'); return 1; } if (r.box === 'outside' && /^(172|10|192\.168)\./.test(r.ip)) { await p.clock.later(1000); if (p.dead) return 137; p.print(`\n--- ${host} ping statistics ---\n${n === Infinity ? 1 : n} packets transmitted, 0 packets received, 100% packet loss\n`); return 1; } if (r.box !== 'self' && typeof r.box === 'object') p.box.engine.onEvent({ send: [p.box.id, r.box.id], label: 'ping', color: 'sky' }); p.handlers.set('SIGINT', end); for (let i = 0; i < n; i++) { if (i) await p.clock.later(1000); if (p.dead) return 137; sent++; p.print(`64 bytes from ${r.ip}: seq=${i} ttl=${r.box === 'outside' ? 56 : 64} time=0.${100 + (i % 9) * 7} ms\n`); } return end(); });
add('nslookup', (a, p) => { const h = a[0] ?? ''; const own = [...p.box.nets.keys()].some((n) => !['bridge', 'host', 'none'].includes(n)); const srv = own ? '127.0.0.11' : '192.168.65.7'; p.print(`Server:\t\t${srv}\nAddress:\t${srv}:53\n\n`); const all = new Set<string>(); for (let i = 0; i < 12; i++) { const r = p.box.engine.resolve(p.box, h); if (r) all.add(r.ip); } if (!all.size) { p.print(`** server can't find ${h}: NXDOMAIN\n\n`); return 1; } p.print(`Non-authoritative answer:\n${[...all].map((ip) => `Name:\t${h}\nAddress: ${ip}\n`).join('')}\n`); return 0; });
add('getent', (a, p) => { const r = p.box.engine.resolve(p.box, a[1] ?? ''); if (!r) return 2; p.print(`${r.ip.padEnd(16)}  ${a[1]}  ${a[1]}\n`); return 0; });
add('ip', (a, p) => { const w = a.findIndex((x) => ['set', 'add', 'del', 'delete'].includes(x)); if (w > 0) { if (p.box.can('NET_ADMIN') && p.box.who(p.user).id === '0') return 0; p.fail(a[w] === 'set' ? 'ip: ioctl 0x8914 failed: Operation not permitted\n' : 'ip: RTNETLINK answers: Operation not permitted\n'); return 1; } if (a[0]?.startsWith('r')) { const n = [...p.box.nets][0]; if (n?.[1].ip) { const b = n[1].ip.split('.').slice(0, 2).join('.'); p.print(`default via ${b}.0.1 dev eth0\n${b}.0.0/16 dev eth0 scope link  src ${n[1].ip}\n`); } return 0; } let k = 2; p.print(`1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN qlen 1000\n    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00\n    inet 127.0.0.1/8 scope host lo\n       valid_lft forever preferred_lft forever\n${[...p.box.nets.values()].filter((n) => n.ip).map((n) => `${k}: eth${k++ - 2}@if${20 + k}: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 qdisc noqueue state UP \n    link/ether ${n.ip.split('.').map((x) => (+x).toString(16).padStart(2, '0')).join(':')}:42:02 brd ff:ff:ff:ff:ff:ff\n    inet ${n.ip}/16 brd ${n.ip.split('.').slice(0, 2).join('.')}.255.255 scope global eth${k - 3}\n       valid_lft forever preferred_lft forever\n`).join('')}`); return 0; });
add('nc', async (a, p) => { const h = a.filter((x) => !x.startsWith('-')); const d = p.box.engine.dial(p.box, h[0] ?? '', +(h[1] ?? 0)); if ('why' in d) { if (a.some((x) => x.includes('v'))) p.fail(d.why === 'noname' ? `nc: bad address '${h[0]}'\n` : `nc: ${h[0]} (${d.ip}:${h[1]}): Connection refused\n`); return 1; } if (a.some((x) => x.includes('v'))) p.fail(`${h[0]} (${d.ip}:${h[1]}) open\n`); return 0; });
add('which', (a, p) => { let code = 0; for (const n of a) { const w = which(p.box, n, p.env, p.cwd); if (w) p.print(`${w}\n`); else code = 1; } return code; });
add('nproc', (_a, p) => { p.print('4\n'); return 0; });
add('free', (_a, p) => { p.print('              total        used        free      shared  buff/cache   available\nMem:        8142848     1412096     4210688       12288     2520064     6484992\nSwap:             0           0           0\n'); return 0; });
add('stat', (a, p) => { const f = a[a.length - 1]; const q = f.startsWith('/') ? f : join(p.cwd, f); if (!p.box.fs.has(q)) { p.fail(`stat: can't stat '${f}': No such file or directory\n`); return 1; } p.print(`  File: ${f}\n  Size: ${(p.box.fs.read(q) ?? '').length}\nAccess: (0644/-rw-r--r--)  Uid: (${p.box.who(p.box.fs.owner(q)).id.padStart(5)}/${p.box.fs.owner(q).padStart(8)})\n`); return 0; });
add('du', (a, p) => { const f = a.filter((x) => !x.startsWith('-'))[0] ?? '.'; const q = f.startsWith('/') ? f : join(p.cwd, f); const n = p.box.fs.walk(q).reduce((s, x) => s + (p.box.fs.read(x) ?? '').length, 0); p.print(`${mem(Math.max(4096, n)).replace('iB', '').replace('KiB', 'K')}\t${f}\n`); return 0; });
/** An archive in this page is a text file that lists its files. */
add('tar', (a, p) => { const f = a[0].replace(/^-/, ''); const rest = a.slice(1); let file = ''; let dir = p.cwd; const names: string[] = []; if (f.includes('f')) file = rest.shift() ?? ''; for (let i = 0; i < rest.length; i++) { if (rest[i] === '-C') { dir = rest[++i]; dir = dir.startsWith('/') ? dir : join(p.cwd, dir); } else if (rest[i] === '-f') file = rest[++i]; else if (!rest[i].startsWith('-')) names.push(rest[i]); } const at = file.startsWith('/') ? file : join(p.cwd, file);
  if (f.includes('c')) { const w = p.may(at); if (w) { p.fail(`tar: can't open '${file}': ${w}\n`); return 1; } const o: Record<string, string> = {}; for (const n of names) { const q = n.startsWith('/') ? join(n) : join(dir, n); if (!p.box.fs.has(q)) { p.fail(`tar: ${n}: No such file or directory\ntar: error exit delayed from previous errors\n`); return 1; } if (n.startsWith('/')) p.fail("tar: removing leading '/' from member names\n"); for (const x of p.box.fs.walk(q)) { const rel = n.startsWith('/') ? x.slice(1) : join('/', x.slice(dir === '/' ? 0 : dir.length)).slice(1); if (join(dir, rel) === at || x === at) continue; o[rel] = p.box.fs.read(x)!; if (f.includes('v')) p.print(`${rel}\n`); } } p.box.fs.write(at, `TAR${JSON.stringify(o)}`); return 0; }
  const t = p.box.fs.read(at); if (t === undefined) { p.fail(`tar: can't open '${file}': No such file or directory\n`); return 1; } if (!t.startsWith('TAR')) { p.fail('tar: invalid tar magic\n'); return 1; } const o = JSON.parse(t.slice(3)) as Record<string, string>; const strip = +(rest.find((x) => x.startsWith('--strip-components'))?.split('=')[1] ?? rest[rest.indexOf('--strip') + 1] ?? 0) || 0; for (const [n, v] of Object.entries(o)) { if (f.includes('t') || f.includes('v')) p.print(`${n}\n`); if (f.includes('x')) p.box.fs.write(join(dir, n.split('/').slice(strip).join('/')), v); } return 0; });
for (const [n, f] of Object.entries(FILE_COMMANDS)) if (!PROGRAMS[n]) PROGRAMS[n] = asProgram(f);
