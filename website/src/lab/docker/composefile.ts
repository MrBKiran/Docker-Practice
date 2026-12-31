// Reads Compose files: YAML, variables, several files merged, and the checks
// Compose makes before it touches anything. https://docs.docker.com/reference/compose-file/

import { isAlias, isMap, isScalar, isSeq, parseDocument, type Document, type Node } from 'yaml';
import type { Files } from '../core/files';
import { join, parent } from '../core/files';
import { digest, parseMem } from './util';

export class ComposeTrouble extends Error { constructor(m: string, public code = 1) { super(m); } }
// The YAML of a Compose file can hold anything until it is checked.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Raw = Record<string, any>;

export interface Port { ip: string; host: string; port: number; proto: string; }
export interface Vol { type: 'volume' | 'bind' | 'tmpfs'; src: string; dst: string; ro: boolean; }
export interface Service {
  name: string; raw: Raw; image: string; build?: { context: string; dockerfile: string; inline?: string; args: Record<string, string>; target?: string; secrets: string[]; noCache?: boolean };
  command?: string[]; entry?: string[]; env: Record<string, string>; blank: string[]; ports: Port[]; mounts: Vol[]; nets: { key: string; aliases: string[]; ip?: string }[]; mode?: string;
  needs: Record<string, { condition: string; restart: boolean; required: boolean }>; health?: { test: string[]; interval: number; timeout: number; retries: number; start: number } | null;
  secrets: { src: string; dst: string }[]; configs: { src: string; dst: string }[]; profiles: string[]; copies: number; labels: Record<string, string>; watch: { action: string; path: string; target?: string; ignore: string[] }[];
}
export interface Project { name: string; dir: string; files: string[]; services: Record<string, Service>; off: string[]; networks: Record<string, Raw>; volumes: Record<string, Raw>; secrets: Record<string, Raw>; configs: Record<string, Raw>; warnings: string[]; vars: Record<string, string>; }

const SERVICE = new Set('annotations attach blkio_config build cap_add cap_drop cgroup cgroup_parent command configs container_name cpu_count cpu_percent cpu_period cpu_quota cpu_rt_period cpu_rt_runtime cpu_shares cpus cpuset credential_spec depends_on deploy develop device_cgroup_rules devices dns dns_opt dns_search domainname driver_opts entrypoint env_file environment expose extends external_links extra_hosts gpus group_add healthcheck hostname image init ipc isolation label_file labels links logging mac_address mem_limit mem_reservation mem_swappiness memswap_limit models network_mode networks oom_kill_disable oom_score_adj pid pids_limit platform ports post_start pre_start pre_stop privileged profiles provider pull_policy pull_refresh_after read_only restart runtime scale secrets security_opt shm_size stdin_open stop_grace_period stop_signal storage_opt sysctls tmpfs tty ulimits use_api_socket user userns_mode uts volumes volumes_from working_dir'.split(' '));
const TOP = new Set(['name', 'version', 'services', 'networks', 'volumes', 'secrets', 'configs', 'include', 'models', 'jobs']);
const LISTS: Record<string, string> = { ports: 'array', volumes: 'array', expose: 'array', cap_add: 'array', cap_drop: 'array', profiles: 'array', secrets: 'array', configs: 'array', security_opt: 'array', devices: 'array' };
/** What a service may ask for that this page can't act out. */
export const UNSIMULATED = ['gpus', 'devices', 'provider', 'models', 'credential_spec', 'runtime', 'device_cgroup_rules', 'isolation'];

/** Splits a command the way a shell would, without running anything. */
export function split(s: string): string[] {
  const out: string[] = []; let w = ''; let on = false; let q = '';
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === q) q = ''; else if (c === '\\' && q === '"' && '"\\$`'.includes(s[i + 1])) w += s[++i]; else w += c; continue; } if (c === '"' || c === "'") { q = c; on = true; continue; } if (c === '\\') { w += s[++i] ?? ''; on = true; continue; } if (/\s/.test(c)) { if (on) out.push(w); w = ''; on = false; continue; } w += c; on = true; }
  if (on) out.push(w); return out;
}
/** 1m30s, 500ms or plain seconds, in milliseconds. */
export function span(v: unknown): number { const s = String(v ?? ''); if (/^\d+$/.test(s)) return +s * 1000; let t = 0; for (const m of s.matchAll(/([\d.]+)(ms|us|ns|h|m|s)/g)) t += +m[1] * { h: 3.6e6, m: 60000, s: 1000, ms: 1, us: 1e-3, ns: 1e-6 }[m[2] as 'h']; return t; }

// Variables

type Vars = { get: (n: string) => string | undefined; miss: (n: string) => void; at: string };
export function fill(s: string, v: Vars): string {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '$') { out += s[i]; continue; }
    if (s[i + 1] === '$') { out += '$'; i++; continue; }
    const plain = s.slice(i + 1).match(/^[A-Za-z_]\w*/);
    if (plain) { const x = v.get(plain[0]); if (x === undefined) v.miss(plain[0]); out += x ?? ''; i += plain[0].length; continue; }
    if (s[i + 1] !== '{') throw new ComposeTrouble(`invalid interpolation format for ${v.at}.\nYou may need to escape any $ with another $.\n${s}`);
    let d = 1; let j = i + 2; while (j < s.length && d) { if (s[j] === '{') d++; else if (s[j] === '}') d--; j++; }
    const body = s.slice(i + 2, j - 1); const m = body.match(/^([A-Za-z_]\w*)(?:(:?[-?+])([\s\S]*))?$/);
    if (d || !m) throw new ComposeTrouble(`invalid interpolation format for ${v.at}.\nYou may need to escape any $ with another $.\n${s}`);
    const [, name, op = '', arg = ''] = m; const x = v.get(name); const set = op.startsWith(':') ? !!x : x !== undefined;
    if (!op) { if (x === undefined) v.miss(name); out += x ?? ''; } else if (op.endsWith('-')) out += set ? x : fill(arg, v); else if (op.endsWith('+')) out += set ? fill(arg, v) : ''; else if (!set) throw new ComposeTrouble(`error while interpolating ${v.at}: required variable ${name} is missing a value${arg ? `: ${fill(arg, v)}` : ''}`); else out += x;
    i = j - 1;
  }
  return out;
}
/** Reads a .env file: quotes, comments and variables, as Compose does. */
export function dotenv(text: string, get: (n: string) => string | undefined): Record<string, string> {
  const o: Record<string, string> = {}; const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s*(?:export\s+)?([A-Za-z_][\w.-]*)\s*[=:]\s*(.*)$/); if (!m || lines[i].trim().startsWith('#')) continue;
    let v = m[2]; const q = v[0];
    if (q === "'" || q === '"') { while (!new RegExp(`^${q}(?:[^${q}\\\\]|\\\\.)*${q}`).test(v) && i + 1 < lines.length) v += `\n${lines[++i]}`; v = v.match(new RegExp(`^${q}((?:[^${q}\\\\]|\\\\[\\s\\S])*)${q}`))?.[1] ?? v.slice(1); if (q === '"') v = v.replace(/\\([nrt"\\])/g, (_x, c: string) => ({ n: '\n', r: '\r', t: '\t' }[c] ?? c)); else v = v.replace(/\\'/g, "'"); } else v = v.replace(/\s+#.*$/, '').trim();
    o[m[1]] = q === "'" ? v : fill(v, { get: (n) => get(n) ?? o[n], miss: () => {}, at: m[1] });
  }
  return o;
}

// Reading and merging

const RESET = Symbol('reset'); class Replace { constructor(public v: unknown) {} }
function walk(n: Node | null, doc: Document, v: Vars): unknown {
  if (!n) return null;
  if (isAlias(n)) return walk(n.resolve(doc) as Node, doc, v);
  const tag = (n as { tag?: string }).tag; const plain = (): unknown => {
    if (isMap(n)) { const o: Raw = {}; for (const p of n.items) { const k = String(isScalar(p.key) ? p.key.value : p.key); const at = v.at ? `${v.at}.${k}` : k; const x = walk(p.value as Node, doc, { ...v, at }); if (k === '<<') { for (const m of Array.isArray(x) ? x : [x]) for (const [a, b] of Object.entries((m ?? {}) as Raw)) if (!(a in o)) o[a] = b; } else o[k] = x; } return o; }
    if (isSeq(n)) return n.items.map((x, i) => walk(x as Node, doc, { ...v, at: `${v.at}.[${i}]` }));
    if (isScalar(n)) return typeof n.value === 'string' ? fill(n.value, v) : typeof n.value === 'number' && n.source ? (/^0\d/.test(n.source) ? n.source : n.value) : n.value;
    return null;
  };
  if (tag === '!reset') return RESET; if (tag === '!override') return new Replace(plain()); return plain();
}
function yaml(text: string, v: Omit<Vars, 'at'>): Raw {
  const tab = text.split('\n').findIndex((l) => /^\s*\t/.test(l)); if (tab >= 0) throw new ComposeTrouble(`yaml: line ${tab + 1}: found character that cannot start any token`);
  const doc = parseDocument(text, { logLevel: 'silent' }); const e = doc.errors[0];
  if (e) { const n = e.linePos?.[0].line ?? 1; throw new ComposeTrouble(e.code === 'DUPLICATE_KEY' ? `yaml: line ${n}: mapping key already defined` : /Nested mappings|implicit key/i.test(e.message) ? `yaml: line ${n}: mapping values are not allowed in this context` : `yaml: line ${n}: did not find expected key`); }
  const got = walk(doc.contents as Node, doc, { ...v, at: '' });
  if (got === null) throw new ComposeTrouble('empty compose file'); if (typeof got !== 'object' || Array.isArray(got)) throw new ComposeTrouble('top-level object must be a mapping');
  return got as Raw;
}
const isObj = (x: unknown): x is Raw => !!x && typeof x === 'object' && !Array.isArray(x) && !(x instanceof Replace);
const clean = (x: unknown): unknown => { if (x === RESET) return undefined; if (x instanceof Replace) return clean(x.v); if (Array.isArray(x)) return x.map(clean); if (isObj(x)) return Object.fromEntries(Object.entries(x).filter(([, v]) => v !== RESET).map(([k, v]) => [k, clean(v)])); return x; };
const pairs = (x: unknown): Raw => (Array.isArray(x) ? Object.fromEntries(x.map((s) => { const t = String(s); const i = t.indexOf('='); return i < 0 ? [t, null] : [t.slice(0, i), t.slice(i + 1)]; })) : isObj(x) ? x : {});
const names = (x: unknown, blank: unknown): Raw => (Array.isArray(x) ? Object.fromEntries(x.map((s) => [String(s), blank])) : isObj(x) ? x : {});
const target = (x: unknown) => (isObj(x) ? String(x.target ?? x.source ?? '') : String(x).split(':').length > 1 ? String(x).split(':')[1] : String(x));
function merge(a: unknown, b: unknown, key = ''): unknown {
  if (b === RESET) return undefined; if (b instanceof Replace) return b.v; if (b === undefined || b === null) return a ?? b; if (a === undefined || a === null) return clean(b);
  if (['environment', 'labels', 'args', 'extra_hosts'].includes(key)) return { ...pairs(a), ...Object.fromEntries(Object.entries(pairs(b)).filter(([, v]) => v !== RESET)) };
  if (key === 'depends_on') return merge(names(a, { condition: 'service_started' }), names(b, { condition: 'service_started' }));
  if (key === 'networks' && (Array.isArray(a) || Array.isArray(b))) return { ...names(a, null), ...names(b, null) };
  if (['command', 'entrypoint', 'test'].includes(key)) return clean(b);
  if (Array.isArray(a) || Array.isArray(b)) { const l = [a, b].flat(); if (['volumes', 'secrets', 'configs'].includes(key)) { const seen = new Map<string, unknown>(); for (const x of l) seen.set(target(x), clean(x)); return [...seen.values()]; } return [...new Map(l.map((x) => [JSON.stringify(x), clean(x)])).values()]; }
  if (isObj(a) && isObj(b)) { const o: Raw = { ...a }; for (const [k, v] of Object.entries(b)) { const m = merge(a[k], v, k); if (m === undefined) delete o[k]; else o[k] = m; } return o; }
  return clean(b);
}

function check(file: string, y: Raw) {
  const bad = (m: string) => { throw new ComposeTrouble(`validating ${file}: ${m}`); };
  for (const k of Object.keys(y)) if (!TOP.has(k) && !k.startsWith('x-')) bad(` additional properties '${k}' not allowed`);
  if (y.services !== undefined && y.services !== null && !isObj(y.services)) bad('services must be a mapping');
  for (const [n, s] of Object.entries((y.services ?? {}) as Raw)) {
    if (!/^[a-zA-Z0-9._-]+$/.test(n)) bad(` services additional properties '${n}' not allowed`);
    if (s === null) continue; if (!isObj(s)) bad(`services.${n} must be a mapping`);
    for (const [k, v] of Object.entries(s as Raw)) { if (!SERVICE.has(k) && !k.startsWith('x-')) bad(`services.${n}.${k} false schema`); const t = LISTS[k]; if (t && v !== null && v !== RESET && !(v instanceof Replace) && !Array.isArray(v)) bad(`services.${n}.${k} must be a array`); if (k === 'image' && v !== null && typeof v !== 'string' && v !== RESET) bad(`services.${n}.image must be a string`); }
  }
}

export interface Open { fs: Files; cwd: string; env: Record<string, string>; files: string[]; name?: string; profiles: string[]; envFiles: string[]; dir?: string; aim?: string[]; }
const BASES = ['compose.yaml', 'compose.yml', 'docker-compose.yml', 'docker-compose.yaml'];

export function findFiles(o: Open): string[] {
  const given = o.files.length ? o.files : (o.env.COMPOSE_FILE ?? '').split(':').filter(Boolean);
  if (given.length) return given.map((f) => { const p = f.startsWith('/') ? join(f) : join(o.cwd, f); if (!o.fs.isFile(p)) throw new ComposeTrouble(`compose file "${p}" is invalid: open ${p}: no such file or directory`); return p; });
  for (let d = o.cwd; ; d = parent(d)) { const b = BASES.find((x) => o.fs.isFile(join(d, x))); if (b) { const over = ['compose.override.yaml', 'compose.override.yml', 'docker-compose.override.yml', 'docker-compose.override.yaml'].find((x) => o.fs.isFile(join(d, x))); return [join(d, b), ...(over ? [join(d, over)] : [])]; } if (d === '/') break; }
  throw new ComposeTrouble('no configuration file provided: not found');
}
export const cleanName = (s: string) => s.toLowerCase().replace(/[^a-z0-9_-]/g, '').replace(/^[_-]+/, '');

export function load(o: Open): Project {
  const files = findFiles(o); const dir = o.dir ? (o.dir.startsWith('/') ? o.dir : join(o.cwd, o.dir)) : parent(files[0]); const warnings: string[] = []; const vars: Record<string, string> = {}; const missed = new Set<string>();
  const envs = o.envFiles.length ? o.envFiles.map((f) => { const p = f.startsWith('/') ? f : join(o.cwd, f); if (!o.fs.isFile(p)) throw new ComposeTrouble(`couldn't find env file: ${p}`); return p; }) : [join(dir, '.env')].filter((p) => o.fs.isFile(p));
  for (const f of envs) Object.assign(vars, dotenv(o.fs.read(f)!, (n) => o.env[n] ?? vars[n]));
  const get = (n: string) => o.env[n] ?? vars[n]; const v = { get, miss: (n: string) => { if (!missed.has(n)) { missed.add(n); warnings.push(`The "${n}" variable is not set. Defaulting to a blank string.`); } } };
  let y: Raw = {};
  const read = (f: string, seen: string[]): Raw => {
    const one = yaml(o.fs.read(f)!, v); check(f, one); if ('version' in one) { warnings.push(`${f}: the attribute \`version\` is obsolete, it will be ignored, please remove it to avoid potential confusion`); delete one.version; }
    let all: Raw = one; const inc = [one.include ?? []].flat(); delete one.include;
    for (const i of inc) for (const p of [isObj(i) ? i.path : i].flat()) { const q = join(parent(f), String(p)); if (seen.includes(q)) throw new ComposeTrouble(`include cycle detected:\n${seen.join('\n')}\n include ${q}`); if (!o.fs.isFile(q)) throw new ComposeTrouble(`open ${q}: no such file or directory`); const sub = read(q, [...seen, q]); for (const k of ['services', 'networks', 'volumes', 'secrets', 'configs']) for (const n of Object.keys(sub[k] ?? {})) if (k === 'services' && one[k]?.[n]) throw new ComposeTrouble(`${k}.${n} conflicts with imported resource`); all = merge(sub, all) as Raw; }
    return all;
  };
  for (const f of files) y = merge(y, read(f, [f])) as Raw;
  y = clean(y) as Raw;
  const name = o.name ?? o.env.COMPOSE_PROJECT_NAME ?? vars.COMPOSE_PROJECT_NAME ?? (y.name ? String(y.name) : cleanName(dir.split('/').pop() || 'default'));
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(name)) throw new ComposeTrouble(`invalid project name "${name}": must consist only of lowercase alphanumeric characters, hyphens, and underscores as well as start with a letter or number`);
  const p: Project = { name, dir, files, services: {}, off: [], networks: {}, volumes: {}, secrets: y.secrets ?? {}, configs: y.configs ?? {}, warnings, vars };
  for (const [n, x] of Object.entries((y.networks ?? {}) as Raw)) p.networks[n] = x ?? {}; for (const [n, x] of Object.entries((y.volumes ?? {}) as Raw)) p.volumes[n] = x ?? {};
  const raws = (y.services ?? {}) as Raw; const all: Record<string, Service> = {};
  const extended = (n: string, r: Raw, seen: string[]): Raw => { const x = r.extends; if (!x) return r; const from = isObj(x) ? String(x.service) : String(x); const file = isObj(x) && x.file ? join(dir, String(x.file)) : ''; if (seen.includes(`${file}#${from}`)) throw new ComposeTrouble(`circular reference with extends`); let src = raws; if (file) { if (!o.fs.isFile(file)) throw new ComposeTrouble(`open ${file}: no such file or directory`); src = (read(file, [file]).services ?? {}) as Raw; } const b = src[from]; if (!b) throw new ComposeTrouble(`cannot extend service "${n}" in ${files[0]}: service "${from}" not found`); const { extends: _e, ...rest } = r; return merge(extended(from, b, [...seen, `${file}#${from}`]), rest) as Raw; };
  for (const n of Object.keys(raws).sort()) all[n] = service(n, extended(n, raws[n] ?? {}, []), p, o, v);
  // Which services take part: those without a profile, those whose profile is on, and those named on the command line.
  const on = new Set([...o.profiles, ...(get('COMPOSE_PROFILES') ?? '').split(',').filter(Boolean)]);
  const live = (s: Service) => !s.profiles.length || on.has('*') || s.profiles.some((x) => on.has(x)) || o.aim?.includes(s.name);
  const pull = (n: string) => { const s = all[n]; if (!s || p.services[n]) return; p.services[n] = s; if (o.aim?.includes(n) && s.profiles.length) for (const d of Object.keys(s.needs)) if (all[d] && live(all[d])) pull(d); };
  for (const s of Object.values(all)) if (live(s)) pull(s.name);
  p.services = Object.fromEntries(Object.entries(p.services).sort(([a], [b]) => (a < b ? -1 : 1))); p.off = Object.keys(all).filter((n) => !p.services[n]);
  const no = (m: string) => { throw new ComposeTrouble(`${m}: invalid compose project`); };
  for (const s of Object.values(p.services)) {
    if (!s.raw.image && !s.raw.build && !s.raw.provider) no(`service "${s.name}" has neither an image nor a build context specified`);
    for (const [d, c] of Object.entries(s.needs)) if (!p.services[d] && c.required) no(all[d] ? `service "${s.name}" depends on undefined service "${d}"` : `service "${s.name}" depends on undefined service "${d}"`);
    for (const x of s.nets) if (x.key !== 'default' && !p.networks[x.key]) no(`service "${s.name}" refers to undefined network ${x.key}`);
    for (const m of s.mounts) if (m.type === 'volume' && m.src && !p.volumes[m.src]) no(`service "${s.name}" refers to undefined volume ${m.src}`);
    for (const x of s.secrets) if (!p.secrets[x.src]) no(`service "${s.name}" refers to undefined secret ${x.src}`); for (const x of s.configs) if (!p.configs[x.src]) no(`service "${s.name}" refers to undefined config ${x.src}`);
    if (s.raw.mem_limit !== undefined && s.raw.deploy?.resources?.limits?.memory !== undefined) no(`services.${s.name}: can't set distinct values on 'mem_limit' and 'deploy.resources.limits.memory'`);
    if (s.raw.container_name && s.copies > 1) no(`services.${s.name}: can't set container_name and deploy.replicas as container name must be unique`);
  }
  order(p); return p;
}
/** Services so that each comes after those it depends on. */
export function order(p: Project, some = Object.keys(p.services)): string[] {
  const out: string[] = []; const go = (n: string, path: string[]) => { if (path.includes(n)) throw new ComposeTrouble(`dependency cycle detected: ${[...path.slice(path.indexOf(n)), n].join(' -> ')}`); if (out.includes(n) || !p.services[n]) return; for (const d of deps(p.services[n])) go(d, [...path, n]); out.push(n); };
  for (const n of some) go(n, []); return out;
}
export const deps = (s: Service) => [...new Set([...Object.keys(s.needs), ...(s.mode?.startsWith('service:') ? [s.mode.slice(8)] : [])])];

function ports(l: unknown, at: string): Port[] {
  return (Array.isArray(l) ? l : []).flatMap((x): Port[] => {
    if (isObj(x)) return [{ ip: String(x.host_ip ?? ''), host: String(x.published ?? ''), port: +x.target, proto: String(x.protocol ?? 'tcp') }];
    const s = String(x); const [body, proto = 'tcp'] = s.split('/'); const q = body.split(':'); const c = q.pop()!; const h = q.pop() ?? ''; const ip = q.join(':').replace(/^\[|\]$/g, '');
    const r = (t: string) => { const m = t.match(/^(\d+)(?:-(\d+))?$/); if (!m || +m[1] > 65535) throw new ComposeTrouble(`${at}: invalid containerPort: ${t}`); return [+m[1], +(m[2] ?? m[1])]; }; const a = r(c); const b = h ? r(h) : null;
    return Array.from({ length: a[1] - a[0] + 1 }, (_, i) => ({ ip, host: b ? (b[1] - b[0] > a[1] - a[0] ? h : String(b[0] + i)) : '', port: a[0] + i, proto }));
  });
}
function service(n: string, r: Raw, p: Project, o: Open, v: Omit<Vars, 'at'>): Service {
  const at = (x: string) => (x.startsWith('/') ? join(x) : join(p.dir, x.replace(/^~/, o.env.HOME ?? '/root'))); const words = (x: unknown) => (x === null || x === undefined ? undefined : Array.isArray(x) ? x.map(String) : split(String(x)));
  const env: Record<string, string> = {}; const blank: string[] = [];
  for (const f of [r.env_file ?? []].flat()) { const path = at(String(isObj(f) ? f.path : f)); const t = o.fs.read(path); if (t === undefined) { if (isObj(f) && f.required === false) continue; throw new ComposeTrouble(`env file ${path} not found: stat ${path}: no such file or directory`); } Object.assign(env, dotenv(t, (x) => v.get(x) ?? env[x])); }
  for (const [k, x] of Object.entries(pairs(r.environment))) { if (x === null) { const y = v.get(k); if (y !== undefined) env[k] = y; else { blank.push(k); delete env[k]; } } else env[k] = String(x); }
  const mounts: Vol[] = (Array.isArray(r.volumes) ? r.volumes : []).map((x: unknown): Vol => {
    if (isObj(x)) { const type = String(x.type ?? 'volume') as Vol['type']; return { type, src: type === 'bind' ? at(String(x.source)) : String(x.source ?? ''), dst: join(String(x.target)), ro: !!x.read_only }; }
    const q = String(x).split(':'); if (q.length === 1) return { type: 'volume', src: '', dst: join(q[0]), ro: false }; const ro = /(^|,)ro(,|$)/.test(q[2] ?? ''); return /^[./~]/.test(q[0]) ? { type: 'bind', src: at(q[0]), dst: join(q[1]), ro } : { type: 'volume', src: q[0], dst: join(q[1]), ro };
  });
  for (const t of [r.tmpfs ?? []].flat()) mounts.push({ type: 'tmpfs', src: '', dst: join(String(t).split(':')[0]), ro: false });
  const h = r.healthcheck as Raw | undefined; const test = h?.test; const list = Array.isArray(test) ? test.map(String) : test !== undefined ? ['CMD-SHELL', String(test)] : [];
  const b = r.build; const files = (x: unknown, base: string) => (Array.isArray(x) ? x : []).map((s: unknown) => (isObj(s) ? { src: String(s.source), dst: String(s.target ?? s.source).startsWith('/') ? String(s.target) : join(base, String(s.target ?? s.source)) } : { src: String(s), dst: join(base, String(s)) }));
  const mode = r.network_mode ? String(r.network_mode) : undefined; const nets = names(r.networks, null); const copies = r.scale ?? r.deploy?.replicas;
  const needs: Service['needs'] = {}; for (const [d, c] of Object.entries(names(r.depends_on, {}))) needs[d] = { condition: c?.condition ?? 'service_started', restart: !!c?.restart, required: c?.required !== false };
  return {
    name: n, raw: r, image: r.image ? String(r.image) : `${p.name}-${n}`, command: words(r.command), entry: words(r.entrypoint), env, blank, ports: ports(r.ports, `services.${n}.ports`), mounts, mode, needs, copies: copies === undefined ? 1 : +copies, profiles: (r.profiles ?? []).map(String),
    build: b ? { context: at(isObj(b) ? String(b.context ?? '.') : String(b)), dockerfile: isObj(b) ? String(b.dockerfile ?? 'Dockerfile') : 'Dockerfile', inline: isObj(b) ? b.dockerfile_inline : undefined, args: isObj(b) ? Object.fromEntries(Object.entries(pairs(b.args)).map(([k, x]) => [k, x === null ? v.get(k) ?? '' : String(x)])) : {}, target: isObj(b) ? b.target : undefined, secrets: isObj(b) ? (b.secrets ?? []).map((s: unknown) => (isObj(s) ? String(s.source) : String(s))) : [] } : undefined,
    nets: mode ? [] : Object.keys(nets).length ? Object.entries(nets).map(([key, x]) => ({ key, aliases: (x?.aliases ?? []).map(String), ip: x?.ipv4_address })) : [{ key: 'default', aliases: [] }],
    health: h?.disable || list[0] === 'NONE' ? null : h && list.length ? { test: list, interval: span(h.interval ?? '30s'), timeout: span(h.timeout ?? '30s'), retries: +(h.retries ?? 3), start: span(h.start_period ?? 0) } : undefined,
    secrets: files(r.secrets, '/run/secrets'), configs: files(r.configs, '/'), labels: Object.fromEntries(Object.entries(pairs(r.labels)).map(([k, x]) => [k, x === null ? '' : String(x)])),
    watch: (r.develop?.watch ?? []).map((w: Raw) => ({ action: String(w.action), path: at(String(w.path)), target: w.target, ignore: (w.ignore ?? []).map(String) })),
  };
}
export const limits = (s: Service) => { const l = s.raw.deploy?.resources?.limits ?? {}; const m = s.raw.mem_limit ?? l.memory; return { memory: m === undefined ? 0 : parseMem(String(m)), cpus: +(s.raw.cpus ?? l.cpus ?? 0), pids: +(s.raw.pids_limit ?? l.pids ?? 0) }; };
export const hash = (s: Service) => digest(JSON.stringify([s.image, s.command, s.entry, s.env, s.ports, s.mounts, s.nets, s.mode, s.health, s.secrets, s.configs, s.labels, limits(s), ...['restart', 'user', 'working_dir', 'hostname', 'init', 'read_only', 'cap_add', 'cap_drop', 'privileged', 'security_opt', 'stop_signal', 'stop_grace_period', 'extra_hosts', 'logging', 'tty', 'expose', 'container_name', 'pre_start', 'post_start', 'pre_stop'].map((k) => s.raw[k])]));

// Printing it back, as `docker compose config` does

const quote = (s: string) => { if (s === '') return '""'; if (s.includes('\n')) return JSON.stringify(s); if (/^(true|false|yes|no|on|off|null|~|y|n)$/i.test(s) || /^[-+]?(\d[\d_]*(\.\d*)?|\.\d+)(e[-+]?\d+)?$/i.test(s) || /^0x[\da-f]+$/i.test(s) || /^\d{4}-\d\d-\d\d/.test(s)) return `"${s}"`; if (/^[\s!&*%@`>|{}[\],#?:'"-]/.test(s) && !/^-?[A-Za-z/.]/.test(s) && !/^--?\w/.test(s) || /: |:$|\s#|^\s|\s$/.test(s)) return `'${s.replace(/'/g, "''")}'`; return s; };
export function emit(x: unknown, pad = ''): string {
  if (Array.isArray(x)) return x.map((i) => { const t = emit(i, `${pad}  `); return isObj(i) || Array.isArray(i) ? `${pad}- ${t.slice(pad.length + 2)}` : `${pad}- ${t}\n`; }).join('');
  if (isObj(x)) return Object.entries(x).filter(([, v]) => v !== undefined).map(([k, v]) => { const key = quote(k); if (Array.isArray(v)) return v.length ? `${pad}${key}:\n${emit(v, `${pad}  `)}` : `${pad}${key}: []\n`; if (isObj(v)) return Object.keys(v).length ? `${pad}${key}:\n${emit(v, `${pad}  `)}` : `${pad}${key}: {}\n`; return `${pad}${key}: ${emit(v)}\n`; }).join('');
  if (x === null || x === undefined) return 'null'; return typeof x === 'string' ? quote(x) : String(x);
}
const sorted = (o: Raw) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
const long = (v: unknown) => { let s = span(v) / 1000; let out = ''; const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); s = Math.round((s % 60) * 1000) / 1000; if (h) out += `${h}h`; if (h || m) out += `${m}m`; return `${out}${s}s`; };
export function canon(p: Project): Raw {
  const services: Raw = {};
  for (const s of Object.values(p.services)) {
    const r = s.raw; const o: Raw = {}; const keep = (...k: string[]) => { for (const x of k) if (r[x] !== undefined && r[x] !== null) o[x] = r[x]; }; const h = r.healthcheck as Raw | undefined;
    if (s.profiles.length) o.profiles = s.profiles; if (r.deploy) { const d = structuredClone(r.deploy) as Raw; const l = d.resources?.limits; if (l?.memory) l.memory = String(parseMem(String(l.memory))); if (l?.cpus) l.cpus = +l.cpus; if (d.replicas) d.replicas = +d.replicas; o.deploy = d; }
    keep('restart', 'cap_add', 'cap_drop'); if (s.command) o.command = s.command; keep('container_name'); if (s.entry) o.entrypoint = s.entry; if (Object.keys(s.env).length || s.blank.length) o.environment = sorted({ ...s.env, ...Object.fromEntries(s.blank.map((k) => [k, null])) });
    keep('extra_hosts', 'hostname'); if (r.image) o.image = String(r.image); keep('init'); if (Object.keys(s.labels).length) o.labels = sorted(s.labels); keep('logging'); if (r.mem_limit) o.mem_limit = String(parseMem(String(r.mem_limit))); if (s.mode) o.network_mode = s.mode; else o.networks = sorted(Object.fromEntries(s.nets.map((n) => [n.key, n.aliases.length || n.ip ? { ...(n.aliases.length ? { aliases: n.aliases } : {}), ...(n.ip ? { ipv4_address: n.ip } : {}) } : null])));
    keep('pids_limit', 'privileged', 'pull_policy', 'read_only', 'security_opt'); if (s.secrets.length) o.secrets = s.secrets.map((x) => ({ source: x.src, target: x.dst })); if (s.configs.length) o.configs = s.configs.map((x) => ({ source: x.src, target: x.dst }));
    if (r.stop_grace_period) o.stop_grace_period = long(r.stop_grace_period); keep('stop_signal'); const t = s.mounts.filter((m) => m.type === 'tmpfs').map((m) => m.dst); if (t.length) o.tmpfs = t; keep('user');
    const m = s.mounts.filter((x) => x.type !== 'tmpfs'); if (m.length) o.volumes = m.map((x) => ({ type: x.type, ...(x.src ? { source: x.src } : {}), target: x.dst, ...(x.ro ? { read_only: true } : {}), ...(x.type === 'bind' ? { bind: {} } : x.src ? { volume: {} } : {}) }));
    keep('working_dir'); if (s.build) o.build = { context: s.build.context, ...(s.build.inline ? { dockerfile_inline: s.build.inline } : { dockerfile: s.build.dockerfile }), ...(Object.keys(s.build.args).length ? { args: sorted(s.build.args) } : {}), ...(s.build.secrets.length ? { secrets: s.build.secrets.map((x) => ({ source: x })) } : {}), ...(s.build.target ? { target: s.build.target } : {}) };
    if (Object.keys(s.needs).length) o.depends_on = sorted(Object.fromEntries(Object.entries(s.needs).map(([d, c]) => [d, { condition: c.condition, ...(c.restart ? { restart: true } : {}), required: c.required }]))); if (s.watch.length) o.develop = { watch: s.watch.map((w) => ({ path: w.path, action: w.action, ...(w.target ? { target: w.target } : {}), ...(w.ignore.length ? { ignore: w.ignore } : {}) })) };
    if (r.expose) o.expose = r.expose.map(String); if (h) o.healthcheck = h.disable ? { disable: true } : { test: s.health?.test, ...(h.timeout ? { timeout: long(h.timeout) } : {}), ...(h.interval ? { interval: long(h.interval) } : {}), ...(h.retries ? { retries: +h.retries } : {}), ...(h.start_period ? { start_period: long(h.start_period) } : {}) };
    keep('pre_start', 'post_start', 'pre_stop'); if (s.ports.length) o.ports = s.ports.map((x) => ({ mode: 'ingress', ...(x.ip ? { host_ip: x.ip } : {}), target: x.port, ...(x.host ? { published: x.host } : {}), protocol: x.proto }));
    services[s.name] = o;
  }
  const used = (f: (s: Service) => string[]) => new Set(Object.values(p.services).flatMap(f)); const named = (all: Record<string, Raw>, want: Set<string>, more: (n: string, x: Raw) => Raw = (_n, x) => x) => Object.fromEntries([...want].sort().map((n) => { const x = all[n] ?? {}; return [n, { name: x.name ?? (x.external ? n : `${p.name}_${n}`), ...more(n, x) }]; }));
  const rest = (_n: string, x: Raw) => { const { name: _x, ...o } = x; return o; }; const out: Raw = { name: p.name, services };
  const nets = named(p.networks, used((s) => s.nets.map((n) => n.key)), rest); const vols = named(p.volumes, used((s) => s.mounts.filter((m) => m.type === 'volume' && m.src).map((m) => m.src)), rest); const file = (_n: string, x: Raw) => ({ ...rest(_n, x), ...(x.file ? { file: join(p.dir, String(x.file)) } : {}) });
  const sec = named(p.secrets, used((s) => [...s.secrets.map((x) => x.src), ...(s.build?.secrets ?? [])]), file); const con = named(p.configs, used((s) => s.configs.map((x) => x.src)), file);
  if (Object.keys(nets).length) out.networks = nets; if (Object.keys(vols).length) out.volumes = vols; if (Object.keys(con).length) out.configs = con; if (Object.keys(sec).length) out.secrets = sec; return out;
}
export const netName = (p: Project, k: string) => String(p.networks[k]?.name ?? (p.networks[k]?.external ? k : `${p.name}_${k}`));
export const volName = (p: Project, k: string) => String(p.volumes[k]?.name ?? (p.volumes[k]?.external ? k : `${p.name}_${k}`));
