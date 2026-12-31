import type { Lab } from '.';
import { all, box, gone, need, ran, running } from './help';

export const labs: Lab[] = [
  {
    id: 'namespaces',
    intro: 'A container is an ordinary process that has been given its own view of the computer. Look through both sides of that view.',
    tasks: [
      { do: 'Start a container called one from alpine:3.25 that runs sleep 1000, and list its processes from inside.', hint: 'docker run -d --name one alpine:3.25 sleep 1000, then docker exec one ps', answer: 'docker run -d --name one alpine:3.25 sleep 1000\ndocker exec one ps', check: (t) => all(running(t, 'one'), ran(t, /^docker exec one ps/, 'Now type docker exec one ps.')), after: 'It sees itself as number 1, and nobody else. This is the PID namespace.' },
      { do: 'Look at the same process from the host.', hint: 'docker top one', answer: 'docker top one', check: (t) => ran(t, /^docker top/, 'Type docker top one.'), after: 'The same sleep has a normal, high number here. There is no second computer, just one process with two numbers.' },
      { do: 'Start a container that shares the host’s PID namespace, and list its processes.', hint: 'docker run --rm --pid host alpine:3.25 ps', answer: 'docker run --rm --pid host alpine:3.25 ps', check: (t) => need(t.ran.some((r) => /^docker run .*--pid[= ]host/.test(r.line) && /dockerd/.test(r.out)), 'Use --pid host and run ps.'), after: 'Without that wall it sees everything, even Docker itself. So use this only for tools that watch the host.' },
      { do: 'Now compare the network: show the addresses of a container with ip addr, once normally and once with --network host and the command hostname.', hint: 'docker run --rm alpine:3.25 ip addr, then docker run --rm --network host alpine:3.25 hostname', answer: 'docker run --rm alpine:3.25 ip addr\ndocker run --rm --network host alpine:3.25 hostname', check: (t) => all(ran(t, /^docker run .*ip (a|addr|address)/, 'Start with ip addr in a normal container.'), ran(t, /^docker run .*--net(work)?[= ]host .*hostname/, 'Now use --network host with hostname.')), after: 'Normally a container has its own network card and its own name. With --network host it has the host’s.' },
      { do: 'Join the namespace of another container: list the processes of one from a new container.', hint: 'docker run --rm --pid container:one alpine:3.25 ps', answer: 'docker run --rm --pid container:one alpine:3.25 ps', check: (t) => need(t.ran.some((r) => /^docker run .*--pid[= ]container:one/.test(r.line) && /sleep 1000/.test(r.out)), 'Use --pid container:one and run ps.'), after: 'This is how you examine a container that has no tools of its own.' },
    ],
  },
  {
    id: 'resource-limits',
    intro: 'Without limits, one container can take all the memory and all the processors of the host. Set some, and see what happens at the edge.',
    tasks: [
      { do: 'Start a container called hog from alpine:3.25 that wants endless memory: tail /dev/zero. Allow it 64 MB.', hint: 'docker run -d --name hog -m 64m alpine:3.25 tail /dev/zero', answer: 'docker run -d --name hog -m 64m alpine:3.25 tail /dev/zero', check: (t) => all(need(box(t, 'hog'), 'There is no container called hog yet.'), need(box(t, 'hog')?.spec.memory === 64 * 1024 ** 2, 'hog should have a limit of 64m.')), after: 'tail tries to remember an endless line, so it needs more and more.' },
      { do: 'Find out how it ended.', hint: "docker ps -a shows the code. docker inspect -f '{{.State.OOMKilled}}' hog shows the reason.", answer: "sleep 1\ndocker ps -a\ndocker inspect -f '{{.State.OOMKilled}}' hog", check: (t) => all(need(!box(t, 'hog')?.running, 'It’s still running. Wait a moment.'), need(t.ran.some((r) => (/inspect/.test(r.line) && /true/.test(r.out)) || (/ps -a|ps --all/.test(r.line) && /137/.test(r.out))), 'Look for it with docker ps -a or docker inspect.')), after: 'The kernel killed it with signal 9, and 128 + 9 is 137. OOM means out of memory. The host didn’t notice a thing.' },
      { do: 'Start a container called busy from alpine:3.25 that computes without end, but only gets half a processor.', hint: "docker run -d --name busy --cpus 0.5 alpine:3.25 sh -c 'while :; do :; done'", answer: "docker run -d --name busy --cpus 0.5 alpine:3.25 sh -c 'while :; do :; done'", check: (t) => all(running(t, 'busy'), need(box(t, 'busy')?.spec.cpus === 0.5, 'busy should have --cpus 0.5.')), after: 'A processor limit doesn’t kill anything. It slows the container down.' },
      { do: 'Measure it.', hint: 'docker stats --no-stream', answer: 'docker stats --no-stream', check: (t) => ran(t, /^docker (container )?stats/, 'Type docker stats --no-stream.'), after: 'About 50 percent of one processor, although it would like 100.' },
      { do: 'Give busy a whole processor and a memory limit of 128 MB while it runs.', hint: 'docker update --cpus 1 --memory 128m busy', answer: 'docker update --cpus 1 --memory 128m busy\ndocker stats --no-stream', check: (t) => need(box(t, 'busy')?.spec.cpus === 1 && box(t, 'busy')?.spec.memory === 128 * 1024 ** 2, 'busy should have 1 processor and 128m.'), after: 'Limits can change without a restart. Under the hood they are control groups, a feature of the Linux kernel.' },
      { do: 'Clean up: remove hog and busy.', hint: 'docker rm -f hog busy', answer: 'docker rm -f hog busy', check: (t) => all(gone(t, 'hog'), gone(t, 'busy')), after: 'On a server, give every container a memory limit. Then a leak hurts one app, not all of them.' },
    ],
  },
];
