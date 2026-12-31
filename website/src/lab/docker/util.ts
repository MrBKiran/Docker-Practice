// Small helpers that copy how Docker writes ids, sizes and times.

/** A steady 64-digit id from any text. Not cryptography, only a stable fingerprint. */
export function digest(text: string): string {
  let out = '';
  for (let k = 0; k < 8; k++) {
    let h = 0x811c9dc5 ^ (k * 0x9e3779b1);
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); h ^= h >>> 13; }
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16;
    out += (h >>> 0).toString(16).padStart(8, '0');
  }
  return out;
}
let serial = 0;
const salt = Math.random().toString(36);
export const freshId = () => digest(`${salt}${serial++}`);
const B36 = '0123456789abcdefghijklmnopqrstuvwxyz';
/** Swarm ids are 25 letters and digits. */
export const swarmId = () => { const h = freshId() + freshId(); let s = ''; for (let i = 0; i < 25; i++) s += B36[parseInt(h.slice(i * 2, i * 2 + 2), 16) % 36]; return s; };

/** 63.2MB: four figures at most, powers of a thousand. */
export function size(n: number): string {
  const u = ['B', 'kB', 'MB', 'GB', 'TB']; let i = 0; let v = n;
  while (v >= 1000 && i < 4) { v /= 1000; i++; }
  return `${parseFloat(v.toPrecision(i ? 4 : 3))}${u[i]}`;
}
export const size3 = (n: number) => { const u = ['B', 'kB', 'MB', 'GB']; let i = 0; let v = n; while (v >= 1000 && i < 3) { v /= 1000; i++; } return `${parseFloat(v.toPrecision(3))}${u[i]}`; };
export const parseSize = (s: string) => { const m = s.match(/^([\d.]+)\s*([kKmMgG]?)[iI]?[bB]?$/); return m ? Math.round(parseFloat(m[1]) * ({ '': 1, k: 1e3, m: 1e6, g: 1e9 }[m[2].toLowerCase()] ?? 1)) : NaN; };
/** Memory flags count in powers of 1024. */
export const parseMem = (s: string) => { const m = s.match(/^([\d.]+)\s*([bkKmMgG]?)[bB]?$/); return m ? Math.round(parseFloat(m[1]) * ({ '': 1, b: 1, k: 1024, m: 1024 ** 2, g: 1024 ** 3 }[m[2].toLowerCase()] ?? 1)) : NaN; };
export const mem = (n: number) => { const u = ['B', 'KiB', 'MiB', 'GiB']; let i = 0; let v = n; while (v >= 1024 && i < 3) { v /= 1024; i++; } return `${parseFloat(v.toPrecision(4))}${u[i]}`; };

export function ago(ms: number): string {
  const s = Math.floor(ms / 1000);
  if (s < 1) return 'Less than a second';
  if (s === 1) return '1 second';
  if (s < 60) return `${s} seconds`;
  const m = Math.floor(s / 60);
  if (m === 1) return 'About a minute';
  if (m < 60) return `${m} minutes`;
  const h = Math.round(m / 60);
  if (h === 1) return 'About an hour';
  if (h < 48) return `${h} hours`;
  if (h < 24 * 7 * 2) return `${Math.floor(h / 24)} days`;
  if (h < 24 * 30 * 2) return `${Math.floor(h / 24 / 7)} weeks`;
  if (h < 24 * 365 * 2) return `${Math.floor(h / 24 / 30)} months`;
  return `${Math.floor(h / 24 / 365)} years`;
}
export const stamp = (t: number) => (t ? new Date(t).toISOString().replace(/(\.\d+)Z$/, (_m, d) => `${d.padEnd(10, '1')}Z`) : '0001-01-01T00:00:00Z');

/** Columns the way Docker lines them up: three spaces between, last one not padded unless empty. */
export function table(rows: string[][]): string {
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => [...r[i]].length)));
  return rows.map((r) => r.map((c, i) => (i === r.length - 1 ? c : c + ' '.repeat(w[i] - [...c].length))).join('   ')).join('\n') + '\n';
}

export const cut = (s: string, n: number) => ([...s].length > n ? `${[...s].slice(0, n - 1).join('')}…` : s);

const LEFT = 'admiring adoring agitated amazing awesome bold brave busy charming clever cool dazzling determined eager ecstatic elegant epic fervent festive focused friendly gallant gifted gracious happy hopeful hungry jolly keen kind laughing loving lucid modest mystifying nice nifty nostalgic objective optimistic peaceful pensive practical priceless quirky quizzical relaxed reverent romantic serene sharp silly sleepy stoic strange suspicious sweet tender trusting upbeat vibrant vigilant vigorous wizardly wonderful youthful zealous zen'.split(' ');
const RIGHT = 'agnesi archimedes babbage banach bardeen bartik bell blackwell bohr boyd brahmagupta carson chandrasekhar clarke curie darwin dijkstra dirac easley edison einstein elion euclid euler faraday fermat fermi feynman franklin galileo gauss goldberg goodall haslett hawking hermann hopper hypatia jackson jang jemison jennings johnson joliot kalam kapitsa kepler khayyam khorana kilby kowalevski lamarr leakey leavitt lovelace lumiere mayer mccarthy mendel mirzakhani morse murdock nash newton nightingale nobel noether panini pare pasteur payne perlman poincare ptolemy raman ramanujan ride ritchie saha sammet shannon shaw shockley sinoussi stonebraker swartz tesla thompson torvalds turing varahamihira visvesvaraya volhard wiles williams wozniak wright yalow yonath'.split(' ');
export const petName = (taken: (n: string) => boolean): string => { for (;;) { const h = freshId(); const n = `${LEFT[parseInt(h.slice(0, 6), 16) % LEFT.length]}_${RIGHT[parseInt(h.slice(6, 12), 16) % RIGHT.length]}`; if (!taken(n)) return n; } };

/** nginx → docker.io/library/nginx:latest, split up. */
export interface Ref { host: string; path: string; tag: string; digest: string; short: string; full: string; }
export function parseRef(s: string): Ref {
  let rest = s; let dg = '';
  const at = rest.indexOf('@'); if (at >= 0) { dg = rest.slice(at + 1); rest = rest.slice(0, at); }
  const slash = rest.lastIndexOf('/'); const colon = rest.indexOf(':', slash + 1);
  const tag = colon >= 0 ? rest.slice(colon + 1) : dg ? '' : 'latest'; if (colon >= 0) rest = rest.slice(0, colon);
  const first = rest.split('/')[0];
  let host = 'docker.io'; let path = rest;
  if (rest.includes('/') && (/[.:]/.test(first) || first === 'localhost')) { host = first; path = rest.slice(first.length + 1); }
  if (host === 'docker.io' && !path.includes('/')) path = `library/${path}`;
  const familiar = host === 'docker.io' ? path.replace(/^library\//, '') : `${host}/${path}`;
  return { host, path, tag, digest: dg, short: `${familiar}${tag ? `:${tag}` : ''}`, full: `${host}/${path}${tag ? `:${tag}` : ''}` };
}
export const badRef = (s: string): string => { const name = s.split('@')[0].replace(/:[\w][\w.-]*$/, ''); if (/[A-Z]/.test(name.replace(/^[^/]*[.:][^/]*\//, ''))) return 'repository name must be lowercase'; return /^[a-z0-9]+(?:[._/:-]+[a-z0-9]+)*$/i.test(name) ? '' : 'invalid reference format'; };

export const quoteCmd = (argv: string[]) => argv.map((a) => (/[\s;'"&|]/.test(a) ? `'${a.replace(/'/g, "'\\''")}'` : a)).join(' ');
/** A `docker run` failure and its exit code. */
export class Trouble extends Error { constructor(m: string, public code = 125) { super(m); } }
