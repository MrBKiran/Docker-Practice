// Labs load one module at a time, like the lessons.

import course from '../curriculum.json';
import type { LabDef } from '../lab/core/lab';
import type { DockerSim } from '../lab/docker';
import { LABS, moduleOf } from './list';

/** A lab for a lesson takes its title and its documentation from the lesson. */
export type Lab = Omit<LabDef<DockerSim>, 'title' | 'docs'> & { title?: string; docs?: string[] };
type Bundle = { labs: Lab[] };
const modules: Record<string, () => Promise<Bundle>> = {
  free: () => import('./free'),
  zero: () => import('./zero'),
  basics: () => import('./basics'),
  containers: () => import('./containers'),
  images: () => import('./images'),
  storage: () => import('./storage'),
  networking: () => import('./networking'),
  compose: () => import('./compose'),
  buildkit: () => import('./buildkit'),
  internals: () => import('./internals'),
  security: () => import('./security'),
  production: () => import('./production'),
  swarm: () => import('./swarm'),
};
const lessons = new Map(course.modules.flatMap((m) => m.lessons.map((l) => [l.id, l] as const)));
const whole = (l: Lab): LabDef<DockerSim> => ({ ...l, title: l.title ?? lessons.get(l.id)!.title, docs: l.docs ?? lessons.get(l.id)!.docs });

export async function loadLab(id: string): Promise<LabDef<DockerSim>> {
  const lab = (await modules[moduleOf(id)]()).labs.find((l) => l.id === id);
  if (!lab) throw new Error(`no lab called ${id}`);
  return whole(lab);
}
export async function loadLabs(): Promise<Record<string, LabDef<DockerSim>[]>> {
  return Object.fromEntries(await Promise.all(Object.keys(LABS).map(async (m) => [m, (await modules[m]()).labs.map(whole)] as const)));
}
