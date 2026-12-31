import type { Subject } from '../core/run';
import { DockerSim, HOME } from './host';

/** Docker as the subject of a lab. */
export const docker: Subject<DockerSim> = { home: HOME, make: (clock, fs, lab) => new DockerSim(clock, fs, lab.hosts ?? 1) };
export type { DockerSim } from './host';
