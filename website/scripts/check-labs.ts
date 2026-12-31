// Plays every lab in pretend time. Each task must be open before its answer is
// typed and done after it. Run with `npm run check:labs`, or give lab ids to see
// everything that the terminal prints: `npm run check:labs -- volumes`.

import titles from '../src/doc-titles.json';
import course from '../src/curriculum.json';
import { LabRun } from '../src/lab/core/run';
import { docker } from '../src/lab/docker';
import { loadLabs } from '../src/labs';
import { LABS } from '../src/labs/list';

declare const process: { argv: string[]; exit(code: number): never; stdout: { write(s: string): void } };
const want = process.argv.slice(2); const lessons = new Set(course.modules.flatMap((m) => m.lessons.map((l) => l.id)));
let bad = 0; let tasks = 0; let labsDone = 0;
const oops = (id: string, s: string) => { bad++; console.log(`✗ ${id}: ${s}`); };
const all = await loadLabs();
for (const [module, labs] of Object.entries(all)) {
  if (labs.map((l) => l.id).join() !== LABS[module].join()) oops(module, `list.ts says ${LABS[module]}, the file has ${labs.map((l) => l.id)}`);
  for (const lab of labs) {
    if (want.length && !want.includes(lab.id) && !want.includes(module)) continue;
    labsDone++; const show = want.length > 0; const say = (s: string) => { if (show) process.stdout.write(s); };
    if (module !== 'free' && !lessons.has(lab.id)) oops(lab.id, 'has no lesson');
    for (const d of lab.docs) if (!(d in titles)) oops(lab.id, `no title for ${d}`);
    say(`\n######## ${lab.id}\n`);
    const run = new LabRun(lab, docker); await run.prepare(); run.shell.onOut = (s, k) => { if (k !== 'live') say(s); };
    for (const [i, t] of lab.tasks.entries()) {
      tasks++; say(`\n== ${i + 1}. ${t.do}\n`);
      const early = await run.check(i); if (early === true) { oops(lab.id, `task ${i + 1} is done before anything was typed`); break; }
      if (!/[.”?!]$/.test(early)) oops(lab.id, `task ${i + 1}: "${early}" is not a sentence`);
      for (const line of t.answer.split('\n').length > 1 && !/<</.test(t.answer) ? t.answer.split('\n') : [t.answer]) { say(`${run.shell.top.prompt}${line}\n`); await run.answer(t, line); }
      let r = await run.check(i); for (let k = 0; k < 30 && r !== true; k++) { await run.clock.pass(1000); r = await run.check(i); }
      if (r !== true) { oops(lab.id, `task ${i + 1} is not done by its answer: ${r}`); break; }
    }
    // Coming back later: the same answers, played silently, lead to the same place.
    if (!want.length && lab.tasks.length) { const again = new LabRun(lab, docker); await again.prepare(lab.tasks.length); const names = (x: typeof run) => x.sim.engine.boxes.map((b) => `${b.spec.name ? b.name.replace(/\.[a-z0-9]{25}$/, '') : 'any'}:${b.running}`).sort().join(); if (!/sleep|poweroff/.test(lab.tasks.map((t) => t.answer).join()) && names(again) !== names(run)) oops(lab.id, `coming back gives ${names(again)} instead of ${names(run)}`); again.close(); }
    run.close();
  }
}
console.log(`${labsDone} labs, ${tasks} tasks, ${bad} problems`);
process.exit(bad ? 1 : 0);
