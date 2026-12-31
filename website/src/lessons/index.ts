// Lessons load one module at a time, so opening the site fetches only what it shows.

import type { LessonDef } from '../engine/script';

type Bundle = { lessons: Record<string, LessonDef> };
const modules: Record<string, () => Promise<Bundle>> = {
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
  platform: () => import('./platform'),
};

export async function loadLesson(module: string, id: string): Promise<LessonDef> {
  const def = (await modules[module]()).lessons[id];
  if (!def) throw new Error(`no lesson called ${id}`);
  return def;
}

export async function loadAll(): Promise<Record<string, LessonDef>> {
  const all = await Promise.all(Object.values(modules).map((f) => f()));
  return Object.assign({}, ...all.map((m) => m.lessons));
}
