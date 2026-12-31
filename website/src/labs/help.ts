// Short ways to ask what a task needs to know.

import type { Tools } from '../lab/core/lab';
import type { DockerSim } from '../lab/docker';

export type T = Tools<DockerSim>;
type Answer = true | string;

export const need = (ok: unknown, say: string): Answer => (ok ? true : say);
/** All of several things, in order. The first that is missing is what the learner reads. */
export const all = (...a: Answer[]): Answer => a.find((x) => x !== true) ?? true;

export const box = ({ sim }: T, name: string) => sim.engine.boxes.find((b) => b.name === name);
export const image = ({ sim }: T, ref: string) => sim.engine.image(ref);
export const net = ({ sim }: T, name: string) => sim.engine.nets.find((n) => n.name === name);
export const vol = ({ sim }: T, name: string) => sim.engine.vols.find((v) => v.name === name);
export const env = (t: T, name: string, key: string) => box(t, name)?.env[key];
export const port = (t: T, name: string, host: number, inside?: number) => !!box(t, name)?.ports.some((p) => p.host === host && (inside === undefined || p.port === inside));

export const running = (t: T, name: string) => { const b = box(t, name); return !b ? `There is no container called ${name} yet.` : need(b.running, `${name} exists, but it isn’t running.`); };
export const gone = (t: T, name: string) => need(!box(t, name), `${name} is still there.`);
export const pulled = (t: T, ref: string) => need(image(t, ref), `The image ${ref} isn’t on this host yet.`);
/** A command was run since the last task, and it worked. */
export const ran = (t: T, re: RegExp, say: string): Answer => { const r = t.did(re); return !r ? say : need(!r.code, 'That command ended with an error. Read its message and try again.'); };
/** A command was run and answered something that matches. */
export const said = (t: T, re: RegExp, out: RegExp, say: string): Answer => need(t.ran.some((r) => re.test(r.line) && out.test(r.out)), say);
/** The page was looked at, in the browser or with curl. */
export const visited = (t: T, at: RegExp, say: string, times = 1): Answer => need(t.opened.filter((u) => at.test(u)).length + t.ran.filter((r) => /^(curl|wget)\b/.test(r.line) && at.test(r.line) && !r.code).length >= times, say);
export const has = (t: T, file: string, re: RegExp, say: string): Answer => (t.fs.isFile(`${t.home}/${file}`) ? need(re.test(t.read(file)), say) : `There is no file called ${file} yet.`);
/** Writes a file from the terminal, for answers. */
export const write = (file: string, text: string) => `cat > ${file} <<'EOF'\n${text.replace(/\n+$/, '')}\nEOF`;
