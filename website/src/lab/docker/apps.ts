// Runs the small programs a learner writes in a lab. It is not Node or Python:
// it reads the few lines such a program needs (a web server, some prints, an
// environment variable, a Redis counter) and does what they say. Anything else
// gets a plain message that this page can't run it.

export interface AppHost {
  env: Record<string, string>; hostname: string; pid: number;
  read(path: string): string | undefined;
  write(path: string, text: string): string;
  /** a command to a Redis server, or an error message */
  redis(host: string, port: number, args: string[]): string | { error: string };
  installed(name: string): boolean;
  now(): number;
}
export interface Route { path: string; status: string; body: string; log: string[]; json: boolean; }
export interface App { logs: string[]; after: string[]; port: string | null; local: boolean; routes: Route[]; term: string[] | null; every: { ms: number; log: string }[]; crash: string | null; missing: string | null; names: Record<string, string>; redis: { host: string; port: string } | null; lang: 'js' | 'py'; odd: string | null; }

/** The text between the bracket at `i` and its partner. */
function inside(s: string, i: number): string {
  const open = s[i]; const shut = { '(': ')', '{': '}', '[': ']' }[open]!; let d = 0; let q = '';
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (q) { if (c === '\\') j++; else if (c === q) q = ''; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === open) d++; else if (c === shut && --d === 0) return s.slice(i + 1, j);
  }
  return s.slice(i + 1);
}
/** First argument in a call's text. */
function first(s: string): string { let d = 0; let q = ''; for (let j = 0; j < s.length; j++) { const c = s[j]; if (q) { if (c === '\\') j++; else if (c === q) q = ''; continue; } if ('"\'`'.includes(c)) { q = c; continue; } if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (c === ',' && d === 0) return s.slice(0, j).trim(); } return s.trim(); }
const calls = (s: string, re: RegExp): { arg: string; all: string; at: number }[] => { const out = []; for (const m of s.matchAll(re)) { const i = m.index! + m[0].length - 1; const all = inside(s, i); out.push({ arg: first(all), all, at: m.index! }); } return out; };

export function parseJs(src: string): App {
  const s = src.replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const app: App = { logs: [], after: [], port: null, local: false, routes: [], term: null, every: [], crash: null, missing: null, names: {}, redis: null, lang: 'js', odd: null };
  for (const m of s.matchAll(/(?:require\(|from\s+|import\s+)['"]([^'"./][^'"]*)['"]/g)) { const n = m[1].replace(/^node:/, ''); if (!['http', 'os', 'fs', 'path', 'util', 'fs/promises', 'url', 'crypto', 'process'].includes(n)) app.missing ??= n; if (n !== 'express' && n !== 'redis' && !['http', 'os', 'fs', 'path', 'util', 'fs/promises', 'url', 'crypto', 'process'].includes(n)) app.odd ??= n; }
  let rest = s;
  const serve = s.match(/createServer\s*\(/);
  const cutOut = (at: number, len: number) => { rest = rest.slice(0, at) + ' '.repeat(len) + rest.slice(at + len); };
  if (serve) {
    const at = serve.index! + serve[0].length - 1; const body = inside(s, at); cutOut(at + 1, body.length);
    app.routes = routesIn(body, /(?:req|request)\.url\s*===?\s*(['"])(.*?)\1/g);
  }
  for (const m of s.matchAll(/\bapp\.(get|post|use|all)\s*\(/g)) { const at = m.index! + m[0].length - 1; const body = inside(s, at); const p = first(body).match(/^(['"])(.*)\1$/); const handler = p ? body.slice(first(body).length) : body; const ends = calls(handler, /\.(?:send|end|json)\s*\(/g); if (ends.length) app.routes.push({ path: p ? p[2] : '*', status: handler.match(/status\s*\(\s*(\d+)/)?.[1] ?? '200', body: ends[0].arg, log: calls(handler, /console\.\w+\s*\(/g).map((c) => c.all), json: /\.json\s*\(/.test(handler) }); if (rest[at] === '(') cutOut(at + 1, body.length); }
  // Values worked out inside a handler, such as a counter that was just raised.
  for (const m of s.matchAll(/^\s+(?:const|let|var)\s+(\w+)\s*=\s*([^;\n]+)/gm)) if (!/require\(|createServer|createClient/.test(m[2])) app.names[m[1]] ??= m[2].trim();
  const listen = rest.match(/\.listen\s*\(/);
  if (listen) { const at = listen.index! + listen[0].length - 1; const body = inside(rest, at); app.port = first(body); app.local = /['"](127\.0\.0\.1|localhost)['"]/.test(body); app.after = calls(body, /console\.\w+\s*\(/g).map((c) => c.all); cutOut(at + 1, body.length); }
  for (const m of [...rest.matchAll(/process\.on\s*\(\s*['"](SIG\w+)['"]/g)]) { const at = rest.indexOf('(', m.index!); const body = inside(rest, at); if (m[1] === 'SIGTERM') app.term = calls(body, /console\.\w+\s*\(/g).map((c) => c.all); cutOut(at + 1, body.length); }
  for (const m of [...rest.matchAll(/setInterval\s*\(/g)]) { const at = m.index! + m[0].length - 1; const body = inside(rest, at); app.every.push({ ms: +(body.match(/,\s*(\d+)\s*$/)?.[1] ?? 1000), log: calls(body, /console\.\w+\s*\(/g)[0]?.all ?? '""' }); cutOut(at + 1, body.length); }
  for (const m of rest.matchAll(/(?:const|let|var)\s+(\w+)\s*=\s*([^;\n]+)/g)) if (!/require\(|createServer|createClient/.test(m[2])) app.names[m[1]] = m[2].trim();
  const cr = s.match(/createClient\s*\(/); if (cr) { const u = inside(s, cr.index! + cr[0].length - 1); app.redis = { host: u.match(/redis:\/\/([\w.-]+)/)?.[1] ?? 'localhost', port: '6379' }; }
  app.logs = calls(rest, /console\.\w+\s*\(/g).map((c) => c.all);
  const thrown = rest.match(/^\s*(?:if\s*\((.+?)\)\s*)?throw new Error\s*\(/m); if (thrown) app.crash = `${thrown[1] ? `${thrown[1]} ? ` : ''}${first(inside(rest, rest.indexOf('(', rest.indexOf('new Error'))))}${thrown[1] ? ' : ""' : ''}`;
  return app;
}
function routesIn(body: string, re: RegExp): Route[] {
  const marks = [...body.matchAll(re)].map((m) => ({ at: m.index!, path: m[2] }));
  const ends = calls(body, /\.end\s*\(/g); const out: Route[] = [];
  const logs = calls(body, /console\.\w+\s*\(/g);
  for (const [i, e] of ends.entries()) {
    const from = i ? ends[i - 1].at : 0; const mark = marks.filter((m) => m.at < e.at && m.at >= from).pop();
    const seg = body.slice(from, e.at);
    out.push({ path: mark?.path ?? '*', status: seg.match(/(?:statusCode\s*=|writeHead\s*\()\s*(\d+)/)?.[1] ?? '200', body: e.arg || '""', log: logs.filter((l) => l.at < (marks[0]?.at ?? Infinity) || (l.at > from && l.at < e.at)).map((l) => l.all), json: /application\/json/.test(seg) });
  }
  return out;
}

export function parsePy(src: string): App {
  const s = src.replace(/^\s*#.*$/gm, '');
  const app: App = { logs: [], after: [], port: null, local: false, routes: [], term: null, every: [], crash: null, missing: null, names: {}, redis: null, lang: 'py', odd: null };
  for (const m of s.matchAll(/^\s*(?:from|import)\s+(\w+)/gm)) { if (['flask', 'redis', 'requests'].includes(m[1])) app.missing ??= m[1]; else if (!['os', 'time', 'socket', 'sys', 'json', 'datetime', 'signal', 'http', 'random'].includes(m[1])) app.odd ??= m[1]; }
  let rest = s;
  for (const m of s.matchAll(/@app\.(?:route|get|post)\s*\(\s*(['"])(.*?)\1[^\n]*\)\s*\n\s*(?:async\s+)?def\s+\w+\([^)]*\)[^:]*:\s*\n((?:[ \t]+.*\n?|\s*\n)+)/g)) {
    const body = m[3]; const ret = [...body.matchAll(/return\s+(.+)/g)].pop()?.[1] ?? '""';
    for (const v of body.matchAll(/^\s+(\w+)\s*=\s*(.+)$/gm)) app.names[v[1]] = v[2].trim();
    app.routes.push({ path: m[2], status: ret.match(/,\s*(\d{3})\s*$/)?.[1] ?? '200', body: ret.replace(/,\s*\d{3}\s*$/, ''), log: calls(body, /\bprint\s*\(/g).map((c) => c.all), json: /^\{|jsonify/.test(ret) });
    rest = rest.replace(m[0], '\n');
  }
  // Functions called from a route, such as get_hit_count().
  for (const m of rest.matchAll(/^def\s+(\w+)\([^)]*\)[^:]*:\s*\n((?:[ \t]+.*\n?|\s*\n)+)/gm)) { const ret = m[2].match(/return\s+(.+)/)?.[1]; if (ret) app.names[`${m[1]}()`] = ret.trim(); rest = rest.replace(m[0], '\n'); }
  const r = s.match(/redis\.(?:Redis|StrictRedis)\s*\(/i); if (r) { const a = inside(s, r.index! + r[0].length - 1); app.redis = { host: a.match(/host\s*=\s*([^,)]+)/)?.[1].trim() ?? '"localhost"', port: a.match(/port\s*=\s*([^,)]+)/)?.[1].trim() ?? '6379' }; if (!/['"]/.test(app.redis.host) && !/^[\w.]+/.test(app.redis.host)) app.redis.host = '"localhost"'; }
  const runs = rest.match(/app\.run\s*\(/); if (runs) { const a = inside(rest, runs.index! + runs[0].length - 1); app.port = a.match(/port\s*=\s*([^,)]+)/)?.[1] ?? '5000'; app.local = !/host\s*=\s*['"]0\.0\.0\.0['"]/.test(a); rest = rest.replace(runs[0] + a, ''); }
  for (const m of rest.matchAll(/^(\w+)\s*=\s*(.+)$/gm)) if (!/Flask\(|redis\./i.test(m[2])) app.names[m[1]] = m[2].trim();
  const loop = rest.match(/while True:\s*\n((?:[ \t]+.*\n?)+)/); if (loop) { const l = calls(loop[1], /\bprint\s*\(/g)[0]; app.every.push({ ms: 1000 * +(loop[1].match(/sleep\((\d+\.?\d*)\)/)?.[1] ?? 1), log: l?.all ?? '""' }); rest = rest.replace(loop[0], ''); }
  app.logs = calls(rest, /(?<![\w.])print\s*\(/g).map((c) => c.all.replace(/,\s*(flush|end|file)\s*=.*$/, ''));
  const thrown = rest.match(/^raise\s+\w+\s*\(/m); if (thrown) app.crash = first(inside(rest, rest.indexOf('(', rest.indexOf('raise'))));
  return app;
}

/** Works out an expression made of texts, names and the few calls above. */
export function value(app: App, src: string, h: AppHost, req?: { path: string; method: string; body: string }, depth = 0): string {
  const e = src.trim();
  if (depth > 12) return '';
  const go = (x: string) => value(app, x, h, req, depth + 1);
  const top = (op: string): string[] => { const out: string[] = []; let d = 0; let q = ''; let last = 0; for (let j = 0; j < e.length; j++) { const c = e[j]; if (q) { if (c === '\\') j++; else if (c === q) q = ''; continue; } if ('"\'`'.includes(c)) { q = c; continue; } if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (d === 0 && e.startsWith(op, j)) { out.push(e.slice(last, j)); j += op.length - 1; last = j + 1; } } out.push(e.slice(last)); return out; };
  if (e === '') return '';
  const q = top(' ? '); if (q.length === 2) { const [a, b] = [q[1].slice(0, q[1].lastIndexOf(' : ')), q[1].slice(q[1].lastIndexOf(' : ') + 3)]; return truthy(go(q[0])) ? go(a) : go(b); }
  for (const op of app.lang === 'js' ? ['||', '??'] : [' or ']) { const p = top(op); if (p.length > 1) { for (const x of p) { const v = go(x); if (truthy(v)) return v; } return go(p[p.length - 1]); } }
  if (e.startsWith('!')) return truthy(go(e.slice(1))) ? '' : 'true';
  if (app.lang === 'js') { const c = top(','); if (c.length > 1) return c.map(go).join(' '); } else { const c = top(','); if (c.length > 1) return c.map(go).join(' '); }
  const plus = top('+'); if (plus.length > 1 && plus[0].trim() !== '') { const v = plus.map(go); return v.every((x) => /^-?\d+$/.test(x)) && !/["'`]/.test(e) ? String(v.reduce((a, b) => a + +b, 0)) : v.join(''); }
  const text = e.match(/^([fbr]?)(["'`])([\s\S]*)\2$/);
  if (text && !new RegExp(`(?<!\\\\)${text[2]}`).test(text[3])) {
    const raw = text[3].replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\(['"`\\])/g, '$1');
    if (text[2] === '`') return raw.replace(/\$\{((?:[^{}]|\{[^{}]*\})*)\}/g, (_m, x) => go(x));
    if (text[1] === 'f') return raw.replace(/\{([^{}]+)\}/g, (_m, x) => go(x));
    return raw;
  }
  if (/^-?\d+(\.\d+)?$/.test(e)) return e;
  if (e.startsWith('(') && inside(e, 0).length === e.length - 2) return go(e.slice(1, -1));
  let m = e.match(/^process\.env\.(\w+)$|^process\.env\[['"](\w+)['"]\]$|^os\.environ\[['"](\w+)['"]\]$/); if (m) return h.env[m[1] ?? m[2] ?? m[3]] ?? (app.lang === 'js' ? 'undefined' : '');
  m = e.match(/^os\.(?:environ\.get|getenv)\s*\((.*)\)$/s); if (m) { const k = go(first(m[1])); const d = m[1].slice(first(m[1]).length).replace(/^\s*,/, ''); return h.env[k] ?? (d ? go(d) : 'None'); }
  if (/^(os\.hostname|socket\.gethostname)\(\)$/.test(e)) return h.hostname;
  if (/^process\.(pid|version)$/.test(e)) return e.endsWith('pid') ? String(h.pid) : 'v24.24.0';
  if (/^(new Date\(\)(\.toISOString\(\))?|datetime\.now\(\)|time\.ctime\(\))$/.test(e)) return new Date(h.now()).toISOString();
  if (/^(req|request)\.(url|path)$/.test(e)) return req?.path ?? ''; if (/^(req|request)\.method$/.test(e)) return req?.method ?? '';
  m = e.match(/^(.+)\.(?:trim|strip|toString|decode)\([^)]*\)$/s); if (m) return go(m[1]).trim();
  m = e.match(/^(?:fs\.)?readFileSync\s*\((.*)\)$/s) ?? e.match(/^open\s*\((.*)\)\.read\(\)$/s); if (m) { const p = go(first(m[1])); const t = h.read(p); if (t === undefined) throw new Error(app.lang === 'js' ? `ENOENT: no such file or directory, open '${p}'` : `[Errno 2] No such file or directory: '${p}'`); return t; }
  m = e.match(/^(?:await\s+)?(\w+)\.(incr|get|ping)\s*\((.*)\)$/s);
  if (m && app.redis) { const host = /['"]/.test(app.redis.host) || app.lang === 'py' ? go(app.redis.host) : app.redis.host; const r = h.redis(host || app.redis.host, +go(app.redis.port) || 6379, [m[2], ...(m[3] ? [go(m[3])] : [])]); if (typeof r !== 'string') throw new Error(r.error); return r; }
  m = e.match(/^(?:JSON\.stringify|jsonify|json\.dumps|str|String|int|Number|parseInt)\s*\((.*)\)$/s); if (m) return go(m[1].replace(/,\s*\d+$/, ''));
  if (e.startsWith('{')) return json(e, go);
  if (e === 'true' || e === 'True') return 'true'; if (['false', 'False', 'null', 'None', 'undefined'].includes(e)) return '';
  if (app.names[e] !== undefined) return go(app.names[e]);
  return e;
}
const truthy = (v: string) => !['', 'undefined', 'false', '0', 'None', 'null'].includes(v);
function json(e: string, go: (x: string) => string): string {
  const body = inside(e, 0); const parts: string[] = []; let rest = body; while (rest.trim()) { const f = first(rest); parts.push(f); rest = rest.trimStart().slice(f.length).replace(/^\s*,/, ''); }
  return `{${parts.map((p) => { const m = p.match(/^\s*(?:(['"])(.*?)\1|(\w+))\s*(?::\s*([\s\S]+))?$/); if (!m) return ''; const k = m[2] ?? m[3]; const v = go(m[4] ?? k); return `"${k}":${/^-?\d+(\.\d+)?$|^(true|false)$|^\{/.test(v) && !/^\s*['"`]/.test(m[4] ?? '') ? v : JSON.stringify(v)}`; }).join(',')}}`;
}
