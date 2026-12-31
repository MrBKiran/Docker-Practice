// Reads flags the way the docker command does, and complains the same way.

export class Usage extends Error { constructor(m: string, public code = 125) { super(m); } }
/** b: on or off, s: one value, l: may be repeated */
export type Spec = Record<string, 'b' | 's' | 'l'>;
export interface Parsed { b: (n: string) => boolean; s: (n: string) => string | undefined; l: (n: string) => string[]; has: (n: string) => boolean; rest: string[]; }

/** Names are written `long,s` with the short letter after the comma. */
export function parse(args: string[], spec: Spec, cmd: string, o: { loose?: boolean } = {}): Parsed {
  const long = new Map<string, [string, 'b' | 's' | 'l']>(); const short = new Map<string, [string, 'b' | 's' | 'l']>();
  for (const [k, t] of Object.entries(spec)) { const [l, s] = k.split(','); long.set(l, [l, t]); if (s) short.set(s, [l, t]); }
  const got = new Map<string, string[]>(); const put = (n: string, v: string) => { got.set(n, [...(got.get(n) ?? []), v]); }; const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') { rest.push(...args.slice(i + 1)); break; }
    if (a.startsWith('--')) {
      const e = a.indexOf('='); const n = a.slice(2, e < 0 ? undefined : e); const f = long.get(n);
      if (!f) throw new Usage(`unknown flag: --${n}\n\nUsage:  ${cmd}\n\nRun '${cmd.split(' [')[0].split(' IMAGE')[0]} --help' for more information\n`);
      if (f[1] === 'b') put(f[0], e < 0 ? 'true' : a.slice(e + 1)); else if (e >= 0) put(f[0], a.slice(e + 1)); else { if (i + 1 >= args.length) throw new Usage(`flag needs an argument: --${n}\n`); put(f[0], args[++i]); }
      continue;
    }
    if (a.startsWith('-') && a.length > 1) {
      for (let k = 1; k < a.length; k++) {
        const f = short.get(a[k]); if (!f) throw new Usage(`unknown shorthand flag: '${a[k]}' in ${a}\n\nUsage:  ${cmd}\n\nRun '${cmd.split(' [')[0]} --help' for more information\n`);
        if (f[1] === 'b') { put(f[0], 'true'); continue; }
        const v = a.slice(k + 1).replace(/^=/, ''); if (v) put(f[0], v); else { if (i + 1 >= args.length) throw new Usage(`flag needs an argument: '${a[k]}' in ${a}\n`); put(f[0], args[++i]); } break;
      }
      continue;
    }
    rest.push(a); if (!o.loose) { rest.push(...args.slice(i + 1)); break; }
  }
  return { rest, has: (n) => got.has(n), b: (n) => got.get(n)?.at(-1) === 'true', s: (n) => got.get(n)?.at(-1), l: (n) => got.get(n) ?? [] };
}
