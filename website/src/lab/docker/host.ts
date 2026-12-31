// Puts the pretend Docker together for a lab: one host or several, the learner's
// folder, and the terminal commands that belong to them.

import { Clock } from '../core/clock';
import { Files } from '../core/files';
import type { SceneEvent, Sim, Thing } from '../core/lab';
import { Shell, type Command } from '../core/shell';
import { dockerCommand } from './cli';
import { Engine } from './engine';
import { curl, netFail } from './programs';
import type { Swarm } from './swarm';
import { view } from './view';

export const HOME = '/home/learner';
export const NAMES = ['manager-1', 'worker-1', 'worker-2', 'worker-3', 'worker-4'];

const HELP = `This terminal runs inside the page and behaves like one with Docker installed.

  docker --help              the docker commands it knows
  ls, cat, edit <file>       look at files, or open one in the editor
  echo "text" > file         write a file
  curl localhost:8080        ask a web server for a page
  clear                      empty the screen

Ctrl+C stops a command. The up arrow brings back earlier commands, and Tab
completes names. You can paste several lines at once.
`;

export class DockerSim implements Sim {
  engines: Engine[]; commands: Record<string, Command>; private f: (e: SceneEvent) => void = () => {}; onChange: () => void = () => {};
  /** the last command, shown on the little laptop */
  lastLine = 'docker'; page = { url: 'localhost', title: 'Your browser' };
  constructor(public clock: Clock, public fs: Files, hosts = 1) {
    this.engines = Array.from({ length: hosts }, (_, i) => new Engine(clock, i ? new Files({ [`${HOME}/`]: '' }) : fs, hosts > 1 ? NAMES[i] : 'lab', i));
    for (const e of this.engines) { e.siblings = () => (hosts > 1 ? this.engines : []); e.onEvent = (x) => this.f(x); e.onChange = () => this.onChange(); }
    this.commands = this.on1(this.engines[0]);
  }
  get engine() { return this.engines[0]; }
  get swarm(): Swarm | null { return this.engines[0].swarm; }
  on(f: (e: SceneEvent) => void) { this.f = f; }

  /** The commands of one host. DOCKER_HOST=ssh://worker-1 sends docker to another. */
  private on1(e: Engine): Record<string, Command> {
    const host = (s?: string) => { const n = s?.replace(/^(ssh|tcp):\/\/(\w+@)?/, '').split(':')[0]; return this.engines.find((x) => x.hostname === n || `192.168.99.${100 + x.node}` === n); };
    const docker: Command = (a, c) => { const h = c.env.DOCKER_HOST; const to = h ? host(h) : e; if (!to) { c.err(`error during connect: this practice page has no host at ${h}\n`); return 1; } return dockerCommand(() => to)(a, c); };
    const off = (x: Engine) => !!x.swarm && x.swarm.me(x)?.up === false && x.swarm.peers.some((p) => p.engine === x);
    return {
      'help': (_a, c) => c.out(HELP), 'docker': docker, 'docker-compose': (a, c) => docker(['compose', ...a], c), 'curl': curl(() => e, () => null), 'hostname': (_a, c) => c.out(`${e.hostname}\n`), 'uname': (a, c) => c.out(a.includes('-a') ? `Linux ${e.hostname} 6.17.0-lab #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux\n` : a.includes('-r') ? '6.17.0-lab\n' : a.includes('-m') ? 'x86_64\n' : 'Linux\n'), 'sudo': (a, c) => { const f = c.sh.commands[a[0]]; if (!f) { c.err(`sudo: ${a[0]}: command not found\n`); return 1; } return f(a.slice(1), c); }, 'whoami': (_a, c) => c.out('learner\n'),
      'wget': async (a, c) => { const url = a.filter((x) => !x.startsWith('-')).pop() ?? ''; const r = await e.http(null, url, { agent: 'Wget' }); if (!('res' in r)) { const [m, code] = netFail('wget', r); c.err(m); return code; } c.out(r.res.body); return 0; },
      'ping': (a, c) => { const n = a.filter((x) => !x.startsWith('-')).pop() ?? ''; const x = host(n); if (!x || off(x)) { c.err(`ping: ${n}: ${x ? 'Destination Host Unreachable' : 'Name or service not known'}\n`); return 1; } c.out(`64 bytes from 192.168.99.${100 + x.node}: icmp_seq=1 ttl=64 time=0.4 ms\n`); return 0; },
      'ssh': (a, c) => {
        const n = a.find((x) => !x.startsWith('-')); const rest = n ? a.slice(a.indexOf(n) + 1) : []; const x = host(n?.replace(/^.*@/, '')); if (!x || this.engines.length < 2) { c.err(`ssh: Could not resolve hostname ${n ?? ''}: Name or service not known\n`); return 255; }
        if (off(x)) { c.err(`ssh: connect to host ${x.hostname} port 22: No route to host\n`); return 255; }
        const inner = new Shell({ fs: x.fs, clock: c.sh.clock, commands: this.on1(x), cwd: HOME, env: { HOME, USER: 'learner' }, prompt: () => `learner@${x.hostname}:~$ `, name: 'bash' });
        if (rest.length) return inner.script(rest.join(' '), (s, k) => (k === 'live' ? c.live(s) : k === 'err' ? c.err(s) : c.out(s))); c.sh.open(inner); return 0;
      },
      // Labs about failure switch hosts off and on.
      'poweroff': (a, c) => { const x = a[0] ? host(a[0]) : e; if (this.engines.length < 2 || !x) { c.err('poweroff: this lab has one host, and it stays on\n'); return 1; } if (!x.swarm) { c.err(`poweroff: ${x.hostname} isn't in a swarm yet\n`); return 1; } if (x === this.engines[0] && !a[0]) { c.err('poweroff: this terminal runs on this host, so it stays on. Name another one: poweroff worker-1\n'); return 1; } x.swarm.power(x, false); c.out(`${x.hostname} is switched off\n`); if (c.sh !== undefined && x === e) c.sh.closed = true; return 0; },
      'poweron': (a, c) => { const x = host(a[0]); if (!x?.swarm) { c.err(`poweron: which host? One of: ${this.engines.slice(1).map((y) => y.hostname).join(', ')}\n`); return 1; } x.swarm.power(x, true); c.out(`${x.hostname} is switched on\n`); return 0; },
    };
  }

  /** The terminal in front of the learner. */
  shell(): Shell { const e = this.engine; const many = this.engines.length > 1; return new Shell({ fs: this.fs, clock: this.clock, commands: this.commands, cwd: HOME, env: { HOME, USER: 'learner', PWD: HOME }, name: 'bash', prompt: (sh) => `${many ? `${e.hostname}:` : ''}${sh.cwd === HOME ? '~' : sh.cwd.startsWith(`${HOME}/`) ? `~${sh.cwd.slice(HOME.length)}` : sh.cwd}$ ` }); }

  view(): Thing[] { return view(this); }

  /** What a browser on this computer would show. */
  async open(url: string) {
    const r = await this.engine.http(null, /^\w+:\/\//.test(url) ? url : `http://${url}`, { agent: 'Mozilla/5.0', headers: { Accept: 'text/html' } });
    if (!('res' in r)) return { refused: `${r.host} refused to connect.`, reset: `${r.host} closed the connection without sending anything.`, noname: `No host is called ${r.host} here.`, unreachable: `${r.host} can’t be reached.`, timeout: `${r.host} took too long to answer.`, outside: 'This little browser only opens what runs in this lab, such as http://localhost:8080.' }[r.why];
    return { status: r.res.status, body: r.res.body, type: r.res.type };
  }
}
