// One pretend Docker host: its images, containers, networks and volumes, and
// what happens between them. Nothing here draws or prints; commands do that.

import type { Clock } from '../core/clock';
import { Files, Layered, join } from '../core/files';
import type { SceneEvent } from '../core/lab';
import { copyInto } from '../core/shell';
import { HUB, hubHas, hubImage, type Config, type Health, type Image } from './images';
import { launch, type Proc } from './programs';
import type { Swarm } from './swarm';
import { digest, freshId, parseRef, petName, Trouble, type Ref } from './util';

export interface Req { method: string; path: string; headers: Record<string, string>; body: string; from: string; host: string; }
export interface Res { status: number; type: string; body: string; headers?: Record<string, string>; }
/** Something that listens on a port inside a container. */
export type Service = { kind: 'http'; on(r: Req): Res | Promise<Res>; local?: boolean } | { kind: 'redis'; run(args: string[]): string; local?: boolean } | { kind: 'postgres'; query(sql: string, user: string, db: string, pw?: string): { out: string; err?: string }; local?: boolean };

export interface Mount { type: 'volume' | 'bind' | 'tmpfs' | 'image'; name: string; src: string; dst: string; ro: boolean; }
/** `most` is the last host port of a range; the first free one is taken at the start. */
export interface Publish { ip: string; host: number; port: number; proto: string; most?: number; }
export interface Policy { name: 'no' | 'always' | 'on-failure' | 'unless-stopped'; max: number; }
export interface Spec {
  image: Image; ref: string; name?: string; cmd?: string[]; entry?: string[]; env: Record<string, string>; labels: Record<string, string>; dir?: string; user?: string; hostname?: string;
  nets: { name: string; aliases: string[]; ip?: string }[]; mounts: Mount[]; publish: Publish[]; publishAll?: boolean; expose?: string[];
  policy: Policy; rm?: boolean; tty?: boolean; interactive?: boolean; init?: boolean; readonly?: boolean; /** 'host' or the id of the container whose processes this one sees */
  pidOf?: string; capDrop: string[]; capAdd: string[]; privileged?: boolean; security: string[];
  memory: number; swap?: number; cpus: number; pids: number; health?: Health | null; stop?: string; stopTimeout?: number; extraHosts: Record<string, string>; logDriver?: string; logOpts?: Record<string, string>; quietPets?: boolean;
  /** what the box is part of: a compose project or a swarm service */
  part?: string;
}
export interface Log { t: number; s: string; err: boolean; }
export type State = 'created' | 'running' | 'paused' | 'restarting' | 'exited';

export class Box {
  id = freshId(); name = ''; state: State = 'created'; code = 0; oom = false; error = ''; restarts = 0; byHand = false;
  created: number; started = 0; finished = 0; logs: Log[] = []; fs: Layered; config: Config; argv: string[]; hostname: string;
  procs: Proc[] = []; main: Proc | null = null; ports: Publish[] = []; nextPid = 2;
  health: { status: 'starting' | 'healthy' | 'unhealthy'; fails: number; log: { code: number; out: string }[] } | null = null;
  /** network name to address and extra names */
  nets = new Map<string, { ip: string; aliases: string[] }>();
  /** where the numbers of its processes begin when they are seen from the host */
  outer = 4100;
  store: Record<string, unknown> = {};
  watchers = new Set<(l: Log | null) => void>();
  private rest = ''; stopTimer: () => void = () => {};

  constructor(public engine: Engine, public spec: Spec) {
    const c = spec.image.config;
    const env: Record<string, string> = {};
    for (const e of c.env) { const i = e.indexOf('='); env[e.slice(0, i)] = e.slice(i + 1); }
    Object.assign(env, spec.env);
    this.created = engine.clock.now();
    this.config = { ...c, env: Object.entries(env).map(([k, v]) => `${k}=${v}`), entry: spec.entry ?? c.entry, cmd: spec.cmd?.length ? spec.cmd : spec.entry ? [] : c.cmd, dir: spec.dir ?? c.dir ?? '/', user: spec.user ?? c.user, stop: spec.stop ?? c.stop, labels: { ...c.labels, ...spec.labels }, health: spec.health === null ? undefined : spec.health ?? c.health };
    this.argv = [...this.config.entry, ...this.config.cmd];
    this.hostname = spec.hostname ?? this.id.slice(0, 12);
    this.fs = new Layered(spec.image.files);
    if (this.config.dir !== '/' && !this.fs.isDir(this.config.dir)) this.fs.mkdir(this.config.dir);
  }
  get running() { return this.state === 'running' || this.state === 'paused'; }
  get env(): Record<string, string> { return { ...Object.fromEntries(this.config.env.map((e) => { const i = e.indexOf('='); return [e.slice(0, i), e.slice(i + 1)]; })), HOSTNAME: this.hostname }; }
  get ip() { return [...this.nets.values()][0]?.ip ?? ''; }
  get user() { return this.config.user.split(':')[0] || 'root'; }
  /** Names in /etc/passwd, for turning 1000 into node. */
  who(u: string): { name: string; id: string; home: string; known: boolean } {
    const n = u.split(':')[0] || 'root';
    for (const l of (this.fs.read('/etc/passwd') ?? '').split('\n')) { const [name, , id, , , home] = l.split(':'); if (name && (name === n || id === n)) return { name, id, home: home || '/', known: true }; }
    return { name: n, id: n === 'root' ? '0' : n, home: n === 'root' ? '/root' : '/', known: n === 'root' || n === '0' };
  }

  log(s: string, err = false) {
    this.rest += s;
    const lines = this.rest.split('\n'); this.rest = lines.pop()!;
    for (const l of lines) this.push(l, err);
  }
  flush() { if (this.rest) { this.push(this.rest, false); this.rest = ''; } }
  private bytes: number[] = [0];
  /** Log files are turned over when they are full, and the oldest one is thrown away. */
  private turn(l: number) {
    const { 'max-size': most, 'max-file': files = '1' } = this.spec.logOpts ?? {}; if (!most || !/^\d+(\.\d+)?[kmg]?$/i.test(most)) return; const full = parseFloat(most) * ({ k: 1000, m: 1e6, g: 1e9 }[most.slice(-1).toLowerCase()] ?? 1);
    this.count[0]++; this.bytes[0] += l + 74; if (this.bytes[0] < full) return;
    this.bytes.unshift(0); this.count.unshift(0); while (this.bytes.length > Math.max(1, +files)) { this.bytes.pop(); this.logs.splice(0, this.count.pop()!); }
  }
  private count: number[] = [0];
  private push(s: string, err: boolean) { const l = { t: this.engine.clock.now(), s, err }; this.logs.push(l); this.turn(s.length); if (this.logs.length > 1500) this.logs.splice(0, 500); for (const w of this.watchers) w(l); }

  /** Why this user may not write a path, or ''. */
  may(p: string, as = this.config.user): string {
    const q = join(p); const m = this.fs.mounts.filter((x) => q === x.at || q.startsWith(`${x.at}/`)).sort((a, b) => b.at.length - a.at.length)[0];
    if (m?.ro) return 'Read-only file system';
    if (q.startsWith('/proc') || q.startsWith('/sys')) return 'Permission denied';
    if (this.spec.readonly && !m) return 'Read-only file system';
    const u = this.who(as); if (u.id === '0' || q === '/tmp' || q.startsWith('/tmp/') || q.startsWith('/dev/')) return '';
    const o = this.fs.isFile(q) ? this.fs.owner(q) : this.fs.owner(join(q, '..'));
    return this.who(o).id === u.id ? '' : 'Permission denied';
  }
  /** The rights of the first process, as the kernel writes them down in /proc. */
  caps(as = this.config.user) {
    const ALL = 'CHOWN DAC_OVERRIDE DAC_READ_SEARCH FOWNER FSETID KILL SETGID SETUID SETPCAP LINUX_IMMUTABLE NET_BIND_SERVICE NET_BROADCAST NET_ADMIN NET_RAW IPC_LOCK IPC_OWNER SYS_MODULE SYS_RAWIO SYS_CHROOT SYS_PTRACE SYS_PACCT SYS_ADMIN SYS_BOOT SYS_NICE SYS_RESOURCE SYS_TIME SYS_TTY_CONFIG MKNOD LEASE AUDIT_WRITE AUDIT_CONTROL SETFCAP MAC_OVERRIDE MAC_ADMIN SYSLOG WAKE_ALARM BLOCK_SUSPEND AUDIT_READ PERFMON BPF CHECKPOINT_RESTORE'.split(' ');
    const n = ALL.reduce((s, c, i) => (this.can(c) ? s + 2n ** BigInt(i) : s), 0n); const hex = (x: bigint) => x.toString(16).padStart(16, '0'); const own = this.who(as).id === '0' ? n : 0n;
    return `CapInh:\t${hex(0n)}\nCapPrm:\t${hex(own)}\nCapEff:\t${hex(own)}\nCapBnd:\t${hex(n)}\nCapAmb:\t${hex(0n)}\n`;
  }
  can(cap: string) { const { capDrop, capAdd, privileged } = this.spec; if (privileged) return true; const has = (l: string[]) => l.some((c) => c === 'ALL' || c.replace(/^CAP_/, '').toUpperCase() === cap); const usual = ['CHOWN', 'DAC_OVERRIDE', 'FOWNER', 'KILL', 'SETGID', 'SETUID', 'NET_BIND_SERVICE', 'NET_RAW', 'MKNOD', 'FSETID', 'SETPCAP', 'SYS_CHROOT', 'AUDIT_WRITE', 'SETFCAP']; return has(capAdd) || (usual.includes(cap) && !has(capDrop)); }
}

export interface Net { id: string; name: string; driver: string; scope: string; base: string; internal: boolean; created: number; labels: Record<string, string>; next: number; attachable?: boolean; subnet?: string; }
export interface Vol { name: string; files: Files; created: number; labels: Record<string, string>; anon: boolean; driver: string; }
export type Fail = { why: 'refused' | 'noname' | 'unreachable' | 'reset' | 'timeout' | 'outside'; ip: string };

export class Engine {
  images: Image[] = []; boxes: Box[] = []; nets: Net[] = []; vols: Vol[] = []; cache = new Map<string, { layer: string; files: Files; size: number; out: string; meta?: unknown }>(); cacheUse = 0;
  events: { t: number; kind: string; what: string; id: string; name: string; more: string }[] = [];
  /** registries that run in containers: host:port to what they hold */
  shelves = new Map<Box, Map<string, Image>>();
  /** the group of hosts this one belongs to, if any */
  swarm: Swarm | null = null;
  /** the other hosts of the lab, found by name */
  siblings: () => Engine[] = () => [];
  get address99() { return `192.168.99.${100 + this.node}`; }
  onEvent: (e: SceneEvent) => void = () => {};
  onChange: () => void = () => {};
  private hosts = new Set<number>(); private ephemeral = 32768; private nextOuter = 4120; private nextBase = 18;
  readonly key = freshId();

  constructor(public clock: Clock, public fs: Files, public hostname = 'lab', public node = 0) {
    for (const [name, driver] of [['bridge', 'bridge'], ['host', 'host'], ['none', 'null']]) this.nets.push({ id: digest(`${this.key}${name}`), name, driver, scope: 'local', base: name === 'bridge' ? '172.17' : '', internal: false, created: clock.now(), labels: {}, next: 2 });
  }

  tell(kind: string, what: string, id: string, name: string, more = '') { this.events.push({ t: this.clock.now(), kind, what, id, name, more }); if (this.events.length > 300) this.events.shift(); this.onChange(); }

  // Images
  image(s: string): Image | undefined {
    const r = parseRef(s);
    return this.images.find((i) => i.tags.includes(r.short) || (r.digest && i.digest === r.digest)) ?? (/^(sha256:)?[0-9a-f]{4,64}$/.test(s) ? this.images.find((i) => i.id.startsWith(s.replace('sha256:', ''))) : undefined);
  }
  addImage(i: Image, tag?: string): Image {
    const old = this.images.find((x) => x.id === i.id); const it = old ?? i;
    if (!old) this.images.push(it);
    if (tag) { for (const x of this.images) x.tags = x.tags.filter((t) => t !== tag); it.tags.push(tag); it.tagged = this.clock.now(); }
    return it;
  }
  /** Where an image name points: Docker Hub, or a registry that runs here. */
  async find(r: Ref): Promise<{ image: Image; from: string } | string> {
    if (r.host === 'docker.io') {
      const name = r.path.replace(/^library\//, '');
      if (r.digest) { for (const h of HUB) { const i = hubImage(h)!; if (i.digest === r.digest && h.startsWith(`${name}:`)) return { image: i, from: 'hub' }; } return `failed to resolve reference "docker.io/${r.path}@${r.digest}": docker.io/${r.path}@${r.digest}: not found`; }
      const i = hubImage(`${name}:${r.tag}`);
      if (i) return { image: i, from: 'hub' };
      if (hubHas(name)) return `failed to resolve reference "${r.full}": ${r.full}: not found`;
      return `pull access denied for ${name}, repository does not exist or may require 'docker login'`;
    }
    const shelf = this.shelf(r.host);
    if (!shelf) return /^(localhost|127\.)/.test(r.host) ? `failed to resolve reference "${r.full}": failed to do request: Head "http://${r.host}/v2/${r.path}/manifests/${r.tag}": dial tcp 127.0.0.1:${r.host.split(':')[1] ?? 80}: connect: connection refused` : `this practice page only reaches Docker Hub's best-known images and a registry you run here, not ${r.host}`;
    const i = [...shelf[1]].find(([k, v]) => (r.digest ? v.digest === r.digest && k.startsWith(`${r.path}:`) : k === `${r.path}:${r.tag}`))?.[1];
    return i ? { image: i, from: shelf[0].id } : `failed to resolve reference "${r.full}": ${r.full}: not found`;
  }
  shelf(host: string): [Box, Map<string, Image>] | null {
    const port = +(host.split(':')[1] ?? 80);
    const b = this.boxes.find((x) => x.running && x.ports.some((p) => p.host === port && x.main?.ports.get(p.port)) && this.shelves.has(x)) ?? this.boxes.find((x) => x.running && x.name === host.split(':')[0] && this.shelves.has(x));
    return b ? [b, this.shelves.get(b)!] : null;
  }

  // Containers
  box(s: string): Box { const b = this.peek(s); if (!b) throw new Trouble(`No such container: ${s}`, 1); return b; }
  peek(s: string): Box | undefined { return this.boxes.find((b) => b.name === s || b.id === s) ?? (/^[0-9a-f]{1,64}$/.test(s) ? this.boxes.find((b) => b.id.startsWith(s)) : undefined); }

  create(spec: Spec): Box {
    if (spec.name !== undefined) {
      if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(spec.name)) throw new Trouble(`Invalid container name (${spec.name}), only [a-zA-Z0-9][a-zA-Z0-9_.-] are allowed`);
      if (spec.name.length < 2) throw new Trouble(`invalid container name (${spec.name}): name must be at least 2 characters`);
      const other = this.boxes.find((b) => b.name === spec.name);
      if (other) throw new Trouble(`Conflict. The container name "/${spec.name}" is already in use by container "${other.id}". You have to remove (or rename) that container to be able to reuse that name.`);
    }
    if (spec.memory && spec.memory < 6 * 1024 ** 2) throw new Trouble('Minimum memory limit allowed is 6MB');
    for (const n of spec.nets) if (!n.name.startsWith('container:') && !this.nets.some((x) => x.name === n.name || x.id.startsWith(n.name))) throw new Trouble(`failed to set up container networking: network ${n.name} not found`);
    for (const n of spec.nets) { const x = this.nets.find((y) => y.name === n.name); if (x?.driver === 'overlay' && !x.attachable && !spec.labels['com.docker.swarm.task.id']) throw new Trouble(`failed to set up container networking: Could not attach to network ${x.name}: rpc error: code = PermissionDenied desc = network ${x.name} not manually attachable`); }
    if (!(spec.entry ?? spec.image.config.entry).length && !(spec.cmd?.length ? spec.cmd : spec.image.config.cmd).length) throw new Trouble('no command specified');
    const b = new Box(this, spec);
    b.name = spec.name ?? petName((n) => this.boxes.some((x) => x.name === n));
    for (const m of spec.mounts) this.mount(b, m);
    for (const v of b.config.volumes) if (!spec.mounts.some((m) => m.dst === join(v))) { const m: Mount = { type: 'volume', name: '', src: '', dst: join(v), ro: false }; spec.mounts.push(m); this.mount(b, m); }
    this.boxes.push(b);
    this.tell('container', 'create', b.id, b.name, `image=${spec.ref}, name=${b.name}`);
    return b;
  }

  private mount(b: Box, m: Mount) {
    if (m.type === 'volume') {
      let v = m.name ? this.vols.find((x) => x.name === m.name) : undefined;
      if (!v) { v = this.volume(m.name || freshId(), {}, !m.name); m.name = v.name; }
      // An empty volume over a folder with files starts out with a copy of them.
      if (!v.files.walk('/').length && b.spec.image.files.isDir(m.dst)) { copyInto(b.spec.image.files, m.dst, v.files, '/'); v.files.chown('/', b.spec.image.files.owner(m.dst)); }
      b.fs.mounts.push({ at: m.dst, to: v.files, from: '/', ro: m.ro });
    } else if (m.type === 'bind') b.fs.mounts.push({ at: m.dst, to: this.fs, from: m.src, ro: m.ro });
    else if (m.type === 'image') { const i = this.image(m.src); if (!i) throw new Trouble(`No such image: ${m.src}`); b.fs.mounts.push({ at: m.dst, to: i.files, from: '/', ro: true }); } else b.fs.mounts.push({ at: m.dst, to: new Files({ '/': '' }), from: '/', ro: m.ro });
  }

  private address(n: Net): string { if (n.driver === 'overlay') return `${n.base}.${n.next++}`; const used = new Set(this.boxes.filter((b) => b.running || b.state === 'restarting').map((b) => b.nets.get(n.name)?.ip)); for (let i = 2; i < 255; i++) { const ip = `${n.base}.0.${i}`; if (!used.has(ip)) return ip; } return `${n.base}.1.2`; }

  async start(b: Box): Promise<void> {
    if (b.running) return;
    const ports: Publish[] = [];
    const free = (ip: string, port: number) => { const by = this.boxes.find((x) => x !== b && x.running && x.ports.some((p) => p.host === port)); if (by || this.taken(port)) throw new Trouble(`failed to set up container networking: driver failed programming external connectivity on endpoint ${b.name} (${freshId()}): Bind for ${ip || '0.0.0.0'}:${port} failed: port is already allocated`); };
    const hostNet = b.spec.nets[0]?.name === 'host';
    if (!hostNet) for (const p of b.spec.publish) { let host = p.host; if (!host) { do host = this.ephemeral++; while (this.boxes.some((x) => x.running && x.ports.some((q) => q.host === host))); } else { while (host < (p.most ?? 0) && (this.taken(host) || this.boxes.some((x) => x !== b && x.running && x.ports.some((q) => q.host === host)))) host++; free(p.ip, host); } ports.push({ ip: p.ip, host, port: p.port, proto: p.proto }); }
    if (b.spec.publishAll) for (const e of new Set([...b.config.ports, ...(b.spec.expose ?? [])])) { const [n, proto] = e.split('/'); ports.push({ ip: '', host: this.ephemeral++, port: +n, proto: proto ?? 'tcp' }); }
    b.ports = ports;
    b.nets.clear();
    const joins = b.spec.nets.length ? b.spec.nets : [{ name: 'bridge', aliases: [] as string[] }];
    for (const j of joins) this.join(b, j.name, j.aliases, j.ip);
    b.fs.mounts = b.fs.mounts.filter((m) => !m.at.startsWith('/etc/') || !['/etc/hosts', '/etc/hostname', '/etc/resolv.conf'].includes(m.at) || b.spec.mounts.some((x) => x.dst === m.at)).filter((m) => m.at !== '/sys/fs/cgroup' && m.at !== '/proc/self');
    const custom = [...b.nets.keys()].some((n) => !['bridge', 'host', 'none'].includes(n));
    if (hostNet && !b.spec.hostname) b.hostname = this.hostname;
    const sys = new Files({ '/proc/status': `Name:\t${b.argv[0]?.split('/').pop()}\nState:\tS (sleeping)\nPid:\t1\nUid:\t${Array(4).fill(b.who(b.config.user).id).join('\t')}\n${b.caps()}NoNewPrivs:\t${b.spec.security.some((x) => /^no-new-privileges(?!.*false)/.test(x)) ? 1 : 0}\nSeccomp:\t${b.spec.privileged || b.spec.security.includes('seccomp=unconfined') ? 0 : 2}\n`, '/hosts': `127.0.0.1\tlocalhost\n::1\tlocalhost ip6-localhost ip6-loopback\n${Object.entries(b.spec.extraHosts).map(([n, ip]) => `${ip}\t${n}\n`).join('')}${b.ip ? `${b.ip}\t${b.hostname}\n` : ''}`, '/hostname': `${b.hostname}\n`, '/resolv.conf': `# Generated by Docker Engine.\n# This file can be edited; Docker Engine will not make further changes once it\n# has been modified.\n\n${custom ? "nameserver 127.0.0.11\noptions ndots:0\n\n# Based on host file: '/etc/resolv.conf' (internal resolver)\n# ExtServers: [host(192.168.65.7)]\n# Overrides: []\n# Option ndots from: internal\n" : "nameserver 192.168.65.7\n\n# Based on host file: '/etc/resolv.conf' (legacy)\n# Overrides: []\n"}`, '/cg/memory.max': `${b.spec.memory || 'max'}\n`, '/cg/pids.max': `${b.spec.pids || 'max'}\n`, '/cg/cpu.max': `${b.spec.cpus ? Math.round(b.spec.cpus * 100000) : 'max'} 100000\n` });
    for (const [at, from] of [['/etc/hosts', '/hosts'], ['/etc/hostname', '/hostname'], ['/etc/resolv.conf', '/resolv.conf'], ['/sys/fs/cgroup', '/cg'], ['/proc/self', '/proc']]) if (!b.fs.mounts.some((m) => m.at === at)) b.fs.mounts.push({ at, to: sys, from, ro: false });
    for (const m of b.spec.mounts) if (m.type === 'tmpfs') { const x = b.fs.mounts.find((y) => y.at === m.dst); if (x) x.to = new Files({ '/': '' }); }
    b.outer = this.nextOuter; this.nextOuter += 73;
    b.byHand = false; b.oom = false; b.error = '';
    try { b.main = launch(b); } catch (e) {
      b.nets.clear(); b.ports = []; b.state = b.started ? 'exited' : 'created';
      if (e instanceof Trouble) { b.code = e.code; b.error = e.message; }
      throw e;
    }
    b.state = 'running'; b.started = this.clock.now(); b.code = 0;
    b.health = b.config.health ? { status: 'starting', fails: 0, log: [] } : null;
    this.tell('container', 'start', b.id, b.name, `image=${b.spec.ref}, name=${b.name}`);
    const main = b.main;
    void main.done.then((code) => this.ended(b, main, code));
    if (b.health) this.check(b, main);
    await Promise.resolve();
  }

  private ended(b: Box, main: Proc, code: number) {
    if (b.main !== main) return;
    for (const p of [...b.procs]) p.finish(137);
    b.flush();
    b.state = 'exited'; b.code = code; b.finished = this.clock.now(); b.ports = []; b.main = null; b.procs = []; b.health = null;
    this.tell('container', 'die', b.id, b.name, `exitCode=${code}, image=${b.spec.ref}, name=${b.name}`);
    for (const w of [...b.watchers]) w(null);
    if (b.spec.rm) { this.remove(b, true); return; }
    const { name, max } = b.spec.policy;
    const again = !b.byHand && (name === 'always' || name === 'unless-stopped' || (name === 'on-failure' && code !== 0 && (!max || b.restarts < max)));
    if (!again) return;
    b.state = 'restarting';
    const quick = b.finished - b.started < 10000;
    const wait = Math.min(60000, 100 * 2 ** (quick ? Math.min(b.restarts, 10) : 0));
    this.onChange();
    b.stopTimer = this.clock.timer(wait, () => { if (b.state !== 'restarting') return; b.restarts++; b.state = 'exited'; void this.start(b).catch(() => {}); });
  }

  private check(b: Box, main: Proc) {
    const h = b.config.health!;
    const beat = () => { this.clock.timer(h.interval, async () => {
      if (b.main !== main || !b.health) return;
      if (b.state === 'paused') { beat(); return; }
      let out = '';
      const argv = h.test[0] === 'CMD-SHELL' ? ['/bin/sh', '-c', h.test[1]] : h.test.slice(1);
      let code = 1;
      try { const p = launch(b, { argv, out: (s) => { out += s; } }); code = await Promise.race([p.done, this.clock.later(h.timeout).then(() => { p.finish(137); return 1; })]); } catch (e) { out = e instanceof Error ? e.message : String(e); }
      if (b.main !== main || !b.health) return;
      const was = b.health.status;
      b.health.log.push({ code, out }); b.health.log.splice(0, b.health.log.length - 5);
      if (code === 0) { b.health.status = 'healthy'; b.health.fails = 0; } else if (this.clock.now() - b.started >= h.start || was !== 'starting') { b.health.fails++; if (b.health.fails >= h.retries) b.health.status = 'unhealthy'; }
      if (b.health.status !== was) this.tell('container', `health_status: ${b.health.status}`, b.id, b.name, `image=${b.spec.ref}, name=${b.name}`);
      beat();
    }); };
    beat();
  }

  /** Sends the stop signal, waits, then kills. */
  async stop(b: Box, grace?: number, sig?: string): Promise<void> {
    b.byHand = true;
    if (b.state === 'restarting') { b.stopTimer(); b.state = 'exited'; this.onChange(); return; }
    if (!b.running || !b.main) return;
    const main = b.main; b.state = 'running';
    main.signal(sig ?? (b.config.stop || 'SIGTERM'));
    const wait = (grace ?? b.spec.stopTimeout ?? 10) * 1000;
    let over = false;
    await this.front(Promise.race([main.done, this.clock.later(wait).then(() => { over = true; })]));
    if (over && b.main === main) main.finish(137);
    await main.done; await Promise.resolve(); await Promise.resolve();
  }
  /** How a wait in front of the learner is done; the shell sets it. */
  front: <T>(p: Promise<T>) => Promise<unknown> = (p) => this.clock.until(p);

  async kill(b: Box, sig: string) { const s = sig.toUpperCase().replace(/^(?!SIG)/, 'SIG'); if (s === 'SIGKILL') b.byHand = true; b.main?.signal(s); await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); }

  remove(b: Box, volumes: boolean) {
    b.stopTimer(); b.byHand = true; const m = b.main; b.main = null; for (const p of [...b.procs]) p.finish(137); m?.finish(137); b.procs = []; b.state = 'exited';
    this.boxes = this.boxes.filter((x) => x !== b); this.shelves.delete(b);
    for (const w of [...b.watchers]) w(null);
    if (volumes) for (const v of b.spec.mounts) if (v.type === 'volume') { const it = this.vols.find((x) => x.name === v.name); if (it?.anon && !this.users(it).length) this.vols = this.vols.filter((x) => x !== it); }
    this.tell('container', 'destroy', b.id, b.name, `image=${b.spec.ref}, name=${b.name}`);
  }

  // Volumes
  volume(name: string, labels: Record<string, string> = {}, anon = false): Vol { const old = this.vols.find((v) => v.name === name); if (old) return old; const v: Vol = { name, files: new Files({}), created: this.clock.now(), labels, anon, driver: 'local' }; this.vols.push(v); this.tell('volume', 'create', name, name); return v; }
  users(v: Vol) { return this.boxes.filter((b) => b.spec.mounts.some((m) => m.type === 'volume' && m.name === v.name)); }

  // Networks
  net(s: string) { return this.nets.find((n) => n.name === s) ?? this.nets.find((n) => s.length > 2 && n.id.startsWith(s)); }
  network(name: string, o: Partial<Net> = {}): Net { const n: Net = { id: freshId(), name, driver: 'bridge', scope: 'local', base: `172.${this.nextBase++}`, internal: false, created: this.clock.now(), labels: {}, next: 2, ...o }; this.nets.push(n); this.tell('network', 'create', n.id, name, `name=${name}, type=${n.driver}`); return n; }
  members(n: Net) { return this.boxes.filter((b) => b.running && b.nets.has(n.name)); }
  join(b: Box, name: string, aliases: string[] = [], ip?: string) {
    if (name.startsWith('container:')) { const o = this.box(name.slice(10)); for (const [k, v] of o.nets) b.nets.set(k, v); b.store.shares = o; return; }
    const n = this.net(name)!;
    if (n.name === 'none') { b.nets.set('none', { ip: '', aliases: [] }); return; }
    b.nets.set(n.name, { ip: n.name === 'host' ? '' : ip ?? this.address(n), aliases });
  }

  // Traffic
  private taken(port: number) { return this.hosts.has(port) || !!this.swarm?.publishes(this, port) || this.boxes.some((b) => b.running && b.nets.has('host') && b.main?.ports.has(port)); }
  /** Finds what a name or address means to a container, or to the host. */
  resolve(from: Box | null, host: string): { ip: string; box: Box | 'self' | 'host' | 'outside' } | null {
    if (host === 'localhost' || /^127\./.test(host) || host === '::1') return { ip: '127.0.0.1', box: from ? 'self' : 'host' };
    const nets = from ? [...from.nets.keys()] : this.nets.map((n) => n.name);
    const near = this.boxes.filter((b) => b.running && [...b.nets.keys()].some((n) => nets.includes(n) && n !== 'none'));
    // An overlay network spans hosts, so containers on the other hosts count too.
    const wide = nets.filter((n) => this.net(n)?.driver === 'overlay');
    if (from && wide.length) for (const e of this.swarm?.engines() ?? []) if (e !== this) near.push(...e.boxes.filter((b) => b.running && wide.some((n) => b.nets.has(n))));
    if (from && this.swarm) { const v = this.swarm.lookup(from, host); if (v) return v; }
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
      for (const b of near) for (const [n, a] of b.nets) if (a.ip === host && nets.includes(n)) return { ip: host, box: b };
      if (host === '172.17.0.1' || /^172\.\d+\.0\.1$/.test(host)) return { ip: host, box: 'host' };
      return { ip: host, box: 'outside' };
    }
    if (!from) return host === this.hostname ? { ip: '127.0.0.1', box: 'host' } : /\./.test(host) ? { ip: '203.0.113.10', box: 'outside' } : null;
    if (host === from.hostname) return { ip: from.ip || '127.0.0.1', box: 'self' };
    if (from.spec.extraHosts[host]) return { ip: from.spec.extraHosts[host], box: /^172\.17\.0\.1$|host-gateway/.test(from.spec.extraHosts[host]) ? 'host' : 'outside' };
    const hits: { ip: string; box: Box }[] = [];
    for (const n of nets) { if (['bridge', 'host', 'none'].includes(n)) continue; for (const b of near) { const a = b.nets.get(n); if (a && (b.name === host || b.id.slice(0, 12) === host || a.aliases.includes(host))) hits.push({ ip: a.ip, box: b }); } }
    if (hits.length) { from.store.turn = ((from.store.turn as number) ?? 0) + 1; const h = hits[(from.store.turn as number) % hits.length]; return h.box === from ? { ip: h.ip, box: 'self' } : h; }
    return /\.[a-z]{2,}$/i.test(host) && this.online(from) ? { ip: '203.0.113.10', box: 'outside' } : null;
  }
  /** Whether a container has a way out of this host. */
  online(b: Box) { return [...b.nets.keys()].some((n) => n !== 'none' && !this.net(n)?.internal); }

  /** Reaches a port. `from` is a container, or null for the host itself. */
  dial(from: Box | null, host: string, port: number): { svc: Service; box: Box; ip: string } | Fail {
    const near = this.siblings().find((e) => e.hostname === host || e.address99 === host);
    if (near && !from) return near === this ? this.dial(null, 'localhost', port) : near.swarm && !near.swarm.me(near)?.up ? { why: 'timeout', ip: near.address99 } : near.dial(null, 'localhost', port);
    const r = this.resolve(from, host);
    if (!r) return { why: 'noname', ip: '' };
    if (r.box === 'outside') return { why: from && !this.online(from) ? 'unreachable' : 'outside', ip: r.ip };
    if (r.box === 'host') {
      const direct = this.boxes.find((b) => b.running && b.nets.has('host') && b.main?.ports.has(port));
      if (direct) return { svc: this.svc(direct, port)!, box: direct, ip: r.ip };
      const b = this.boxes.find((x) => x.running && x.ports.some((p) => p.host === port));
      const mesh = b ? null : this.swarm?.ingress(this, port);
      if (mesh) { const s = this.svc(mesh.box, mesh.port); return !s || s.local ? { why: 'reset', ip: r.ip } : { svc: s, box: mesh.box, ip: r.ip }; }
      if (!b) return { why: 'refused', ip: r.ip };
      const p = b.ports.find((x) => x.host === port)!;
      const s = this.svc(b, p.port);
      return !s || s.local ? { why: 'reset', ip: r.ip } : { svc: s, box: b, ip: r.ip };
    }
    const b = r.box === 'self' ? from! : r.box;
    const peers = r.box === 'self' ? [b, ...(b.store.shares ? [b.store.shares as Box] : []), ...this.boxes.filter((x) => x.store.shares === b && x.running)] : [b];
    for (const x of peers) { const s = this.svc(x, port); if (s && (r.box === 'self' || !s.local)) return { svc: s, box: x, ip: r.ip }; }
    return { why: 'refused', ip: r.ip };
  }
  private svc(b: Box, port: number): Service | undefined { for (const p of b.procs) { const s = p.ports.get(port); if (s) return s; } return undefined; }

  async http(from: Box | null, url: string, o: { method?: string; body?: string; headers?: Record<string, string>; agent?: string } = {}): Promise<{ res: Res; box: Box; ip: string; port: number; host: string } | (Fail & { host: string; port: number })> {
    const m = url.match(/^(?:(https?):\/\/)?([^/:]+|\[[^\]]+\])(?::(\d+))?(\/.*)?$/);
    if (!m) return { why: 'noname', ip: '', host: url, port: 80 };
    const host = m[2]; const port = m[3] ? +m[3] : m[1] === 'https' ? 443 : 80;
    const d = this.dial(from, host, port);
    if ('why' in d) return { ...d, host, port };
    if (from !== d.box) this.onEvent({ send: [from ? from.id : 'browser', d.box.id], label: `${o.method ?? 'GET'} ${m[4] ?? '/'}`, color: 'yellow' });
    if (d.svc.kind !== 'http') return { why: 'reset', ip: d.ip, host, port };
    const res = await d.svc.on({ method: o.method ?? 'GET', path: m[4] ?? '/', headers: { Host: `${host}${m[3] ? `:${port}` : ''}`, 'User-Agent': o.agent ?? 'curl/8.17.0', Accept: '*/*', ...o.headers }, body: o.body ?? '', from: from ? from.ip : '172.17.0.1', host });
    return { res, box: d.box, ip: d.ip, port, host };
  }
}
