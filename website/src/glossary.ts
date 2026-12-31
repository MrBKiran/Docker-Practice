// Docker's words in plain English. A lesson underlines a word where it first
// comes up, and a click shows its meaning. Each entry points to the lesson that
// explains the word, and that lesson links the page of Docker's documentation.

import type { LessonDef } from './engine/script';

export interface Term { word: string; find: RegExp; means: string; lesson: string; }
const t = (word: string, find: string, means: string, lesson: string, flags = 'i'): Term => ({ word, find: new RegExp(`(?<![\\w./={-]|--network |not |n[’\']t )(?:${find})(?![\\w-]|\\.\\w)`, flags), means, lesson });

export const TERMS: Term[] = [
  t('Image', 'images?', 'A package with everything a program needs to run: its files, its libraries and its settings. It never changes once it’s built.', 'what-is-an-image'),
  t('Container', 'containers?', 'A running copy of an image, kept apart from everything else on the computer. You can start many from one image.', 'what-is-a-container'),
  t('Dockerfile', 'Dockerfiles?', 'A text file with the steps for making an image, one instruction per line.', 'what-is-a-dockerfile', ''),
  t('Registry', 'registry(?! Access)|registries', 'A place on the network where images are stored, so that other computers can get them. Docker Hub is the best-known one.', 'what-is-a-registry'),
  t('Docker Hub', 'Docker Hub', 'Docker’s public registry. Docker looks there when you don’t name another one.', 'what-is-a-registry', ''),
  t('Repository', 'repository|repositories', 'All versions of one image in a registry, under one name.', 'what-is-a-registry'),
  t('Tag', 'tags?', 'The part after the colon in an image’s name, usually a version, such as alpine in nginx:alpine.', 'tags-and-digests'),
  t('Digest', 'digests?', 'A fingerprint worked out from the content of an image. If one byte changes, so does the digest.', 'tags-and-digests'),
  t('Layer', 'layers?', 'One set of file changes inside an image. An image is a stack of them, and images can share them.', 'image-layers'),
  t('Daemon', 'daemon', 'The Docker program that works in the background. It builds images and runs containers when the docker command asks it to.', 'the-docker-parts'),
  t('Docker Engine', 'Docker Engine', 'The part of Docker that does the work: the background program, its interface and the docker command.', 'the-docker-parts', ''),
  t('Client', 'client', 'The docker command you type. It passes your wishes on to the daemon.', 'the-docker-parts'),
  t('Host', 'host(?! name)', 'The computer that Docker runs on.', 'the-docker-parts'),
  t('Process', 'process|processes', 'A program that is running right now. A container lives as long as its main process.', 'what-a-program-needs'),
  t('Runtime', 'runtime', 'A program that runs other programs, such as Node.js for JavaScript or runc for containers.', 'what-a-program-needs'),
  t('Dependency', 'dependency|dependencies', 'Code from other people that a program needs in order to run.', 'what-a-program-needs'),
  t('Environment variable', 'environment variables?', 'A setting with a name and a value that a program reads when it starts, such as PORT=3000.', 'environment-variables'),
  t('Port', 'ports?', 'A numbered door for network traffic. A web server usually listens at port 80.', 'ports-and-localhost'),
  t('localhost', 'localhost', 'The name every computer uses for itself. Inside a container it means that container.', 'ports-and-localhost'),
  t('Publish', 'publish(?:ed|es|ing)?', 'To connect a port of the host to a port of a container, so that something outside can reach it.', 'publish-ports'),
  t('Volume', 'volumes?', 'Storage that Docker looks after. It stays when the container that used it is removed.', 'volumes'),
  t('Bind mount', 'bind[- ]mounts?', 'A folder of your computer that also appears inside a container. Both sides see the same files.', 'bind-mounts'),
  t('Mount', 'mounts?|mounted', 'To make a folder or a file appear at a place inside a container.', 'keeping-data'),
  t('tmpfs', 'tmpfs', 'A folder that exists only in memory. It’s gone when the container stops.', 'tmpfs-and-image-mounts'),
  t('Writable layer', 'writable layer', 'The thin top layer where a container keeps its own changes. It’s deleted with the container.', 'container-data'),
  t('Build context', 'build context|context', 'The folder that you give to docker build. The Dockerfile can only copy files from there.', 'build-context'),
  t('.dockerignore', '\\.dockerignore', 'A file that lists what a build should leave out of its context.', 'build-context'),
  t('Build cache', 'build cache|cache', 'Results of earlier build steps. If nothing changed, Docker uses them instead of doing the step again.', 'build-cache'),
  t('Base image', 'base images?', 'The image that your Dockerfile starts from, named in its FROM line.', 'base-images'),
  t('Stage', 'stages?', 'A part of a Dockerfile that starts with its own FROM. The final image only keeps what you copy out of the others.', 'multi-stage-builds'),
  t('Entrypoint', 'entrypoint', 'The program that a container always starts. What you type after the image’s name is handed to it.', 'cmd-and-entrypoint'),
  t('Compose', 'Docker Compose|Compose', 'A tool that starts several containers together, as described in one file.', 'compose-basics', ''),
  t('YAML', 'YAML', 'A text format for settings, where the spaces at the start of a line show what belongs to what.', 'compose-basics', ''),
  t('Bridge network', 'bridge networks?|bridge', 'A private network on one host. Containers on it can reach each other, and the outside can’t reach them directly.', 'bridge-network'),
  t('Overlay network', 'overlay networks?', 'A network that spans several hosts, so that containers on different computers can talk to each other.', 'overlay-networks'),
  t('DNS', 'DNS', 'The service that turns a name into an address. Docker has its own for containers, so they can find each other by name.', 'container-dns', ''),
  t('NAT', 'NAT', 'Network address translation: changing the address on a packet on its way, so that a private container can use the host’s connection.', 'port-publishing-nat', ''),
  t('Subnet', 'subnets?', 'A range of network addresses that belong together, such as 172.18.0.0/16.', 'bridge-network'),
  t('Restart policy', 'restart polic(?:y|ies)', 'A rule that says whether Docker starts a container again after it ends.', 'restart-policies'),
  t('Health check', 'health ?checks?', 'A command that Docker runs in a container again and again to find out whether the app still works.', 'health-checks'),
  t('Exit code', 'exit codes?', 'The number a program leaves behind when it ends. 0 means that all went well.', 'container-lifecycle'),
  t('Signal', 'signals?|SIGTERM|SIGKILL', 'A short message from the system to a process, such as “please stop” or “stop right now”.', 'stop-signals'),
  t('Standard output', 'standard output|stdout', 'Where a program writes its normal messages. Docker collects them as the container’s logs.', 'logs-and-inspect'),
  t('Kernel', 'kernel', 'The core of the operating system. It shares out memory, disks and processors, and all containers of a host use the same one.', 'containers-vs-vms'),
  t('Virtual machine', 'virtual machines?|VMs?', 'A whole computer imitated in software, with its own kernel. It’s heavier than a container.', 'containers-vs-vms'),
  t('Alpine', 'Alpine', 'A very small Linux, often used as the start of an image.', 'base-images', ''),
  t('BuildKit', 'BuildKit', 'The program inside Docker that builds images.', 'buildkit-graph', ''),
  t('Buildx', 'Buildx|buildx', 'The part of the docker command that talks to BuildKit.', 'builders-and-drivers', ''),
  t('Builder', 'builders?', 'A running BuildKit that takes on your builds. You can have more than one.', 'builders-and-drivers'),
  t('Bake', 'Bake', 'A way to describe many builds in one file and start them with one command.', 'bake', ''),
  t('SBOM', 'SBOMs?', 'Software bill of materials: a list of everything inside an image, with versions.', 'attestations', ''),
  t('Provenance', 'provenance', 'A record of how, where and from what an image was built.', 'attestations'),
  t('Platform', 'multi-platform|platforms?', 'An operating system and a type of processor together, such as linux/amd64 or linux/arm64.', 'multi-platform'),
  t('Manifest', 'manifests?', 'A small file in a registry that lists the layers and the settings of an image.', 'image-manifest'),
  t('Namespace', 'namespaces?', 'A feature of Linux that gives a process its own view, for example of the network or of other processes.', 'namespaces'),
  t('Control group', 'control groups?|cgroups?', 'A feature of Linux that limits and counts how much memory and processor time a group of processes uses.', 'resource-limits'),
  t('overlay2', 'OverlayFS|overlay2', 'The way Linux lays several folders on top of each other, so that they look like one.', 'overlay-filesystem'),
  t('containerd', 'containerd', 'The program below Docker that looks after images and running containers.', 'container-runtimes', ''),
  t('runc', 'runc', 'The small program that finally starts a container and then leaves.', 'container-runtimes', ''),
  t('Root', 'root user|root', 'The user on Linux who is allowed to do everything.', 'non-root-user'),
  t('Capability', 'capability|capabilities', 'One single right out of all that root may do, such as changing the network.', 'capabilities'),
  t('Seccomp', 'seccomp', 'A filter that decides which requests a program may make to the kernel.', 'seccomp-apparmor'),
  t('Socket', 'Docker socket|docker\\.sock|socket', 'A file through which programs talk to each other. Whoever may use Docker’s socket controls Docker.', 'docker-socket'),
  t('Vulnerability', 'vulnerabilit(?:y|ies)|CVEs?', 'A known weakness in a piece of software that an attacker could use.', 'image-scanning'),
  t('Secret', 'secrets?(?! create)', 'A value that nobody else should see, such as a password. Docker can hand it over as a file instead of a setting.', 'compose-secrets'),
  t('Logging driver', 'logging drivers?', 'The part of Docker that decides where a container’s messages are kept.', 'logging-drivers'),
  t('Swarm', 'Swarm|swarm', 'Several Docker hosts that work together as one.', 'swarm-nodes', ''),
  t('Node', 'nodes?', 'One host in a swarm.', 'swarm-nodes', ''),
  t('Manager', 'managers?', 'A node that decides what runs where in the swarm.', 'swarm-nodes'),
  t('Worker', 'workers?', 'A node that runs the tasks it’s given.', 'swarm-nodes'),
  t('Replica', 'replicas?', 'One of several equal copies of a service.', 'swarm-services'),
  t('Stack', 'stacks?', 'An app of several services that you hand to a swarm as one Compose file.', 'swarm-stacks'),
  t('Raft', 'Raft', 'The method by which managers agree on one state, even when some of them fail.', 'swarm-raft', ''),
  t('Rolling update', 'rolling updates?', 'Replacing the copies of a service a few at a time, so that it stays available.', 'swarm-rolling-updates'),
  t('CI', 'CI', 'Continuous integration: a server that builds and tests your code after every change.', 'ci-pipeline', ''),
];

/** Lessons where a word means something else, such as a Git repository. */
const OTHER: Record<string, string[]> = {
  Repository: ['copy-and-workdir', 'image-config', 'build-secrets', 'named-contexts', 'build-checks', 'ci-pipeline'],
  Publish: ['what-is-a-registry', 'tags-and-digests', 'image-config', 'compose-sharing', 'reproducible-builds', 'ci-pipeline', 'monitoring', 'docker-hub'],
  'Build context': ['contexts-and-remote', 'mcp-toolkit'],
  Runtime: ['arg-and-env'],
  Namespace: ['tags-and-digests'],
};
/** Words that mean something else in these modules, or are explained there all along. */
const SWARM = new Set(['Node', 'Manager', 'Worker', 'Replica', 'Stack']);
const COMMON = new Set(['Image', 'Container', 'Host', 'Port', 'Process', 'Compose', 'Tag', 'Layer', 'Root', 'Stage', 'Swarm', 'Service']);
const ORDER = [...TERMS].sort((a, b) => b.word.length - a.word.length);

export interface Mark { from: number; to: number; term: Term; }

/** Where to underline words in each step of a lesson. Everyday words are marked once per lesson, others once per step. */
export function marks(def: LessonDef, id: string, module: string): Mark[][] {
  const seen = new Set<string>();
  return def.steps.map((s) => {
    const here: Mark[] = [];
    for (const term of ORDER) {
      if (term.lesson === id || seen.has(term.word) || OTHER[term.word]?.includes(id) || (SWARM.has(term.word) && module !== 'swarm')) continue;
      let at = 0;
      for (;;) {
        const m = term.find.exec(s.text.slice(at)); if (!m) break;
        const from = at + m.index; const to = from + m[0].length;
        if (here.some((x) => from < x.to && to > x.from) || (/^[A-Z]{3,}$/.test(m[0]) && m[0] !== term.word)) { at = to; continue; }
        here.push({ from, to, term }); break;
      }
    }
    here.sort((a, b) => a.from - b.from);
    const kept = here.slice(0, 4);
    for (const m of kept) if (COMMON.has(m.term.word)) seen.add(m.term.word);
    return kept;
  });
}
