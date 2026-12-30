import { file, sh, type LessonDef } from '../engine/script';

export const lessons: Record<string, LessonDef> = {
  'namespaces': {
    summary: 'A container is a normal Linux process that gets its own view of the system. The kernel feature behind it is called namespaces.',
    view: { az: 14, el: 24 },
    scene: (k) => {
      k.host('h', 'Linux host', { at: [0, 0, 0], w: 12, d: 5.2 });
      k.process('p1', 'systemd', { at: [-5, 0, -0.9], w: 1.6, h: 0.7, sub: 'PID 1' });
      k.process('p2', 'dockerd', { at: [-5, 0, 1], w: 1.6, h: 0.7, sub: 'PID 812' });
      k.process('n', 'nginx', { at: [0.6, 0, 0], w: 2, h: 0.9, sub: 'PID 4711' });
      k.wall('w1', 'pid', { at: [0.6, 0, -1.7], w: 4.2, h: 2.4, paint: 'blue', hidden: true });
      k.wall('w2', 'net', { at: [-1.5, 0, 0], w: 3.4, h: 2.4, ry: Math.PI / 2, paint: 'teal', hidden: true });
      k.wall('w3', 'mnt', { at: [2.7, 0, 0], w: 3.4, h: 2.4, ry: Math.PI / 2, paint: 'plum', hidden: true });
      k.wall('w4', 'uts, ipc', { at: [0.6, 0, 1.7], w: 4.2, h: 0.5, paint: 'orange', hidden: true });
      k.block('v1', 'I am PID 1', { at: [4.7, 0, 0.2], w: 2.3, h: 0.56, d: 1.1, paint: 'blue', hidden: true });
      k.block('v2', 'eth0  172.17.0.2', { at: [4.7, 0.62, 0.2], w: 2.3, h: 0.56, d: 1.1, paint: 'teal', hidden: true });
      k.block('v3', 'my own /', { at: [4.7, 1.24, 0.2], w: 2.3, h: 0.56, d: 1.1, paint: 'plum', hidden: true });
    },
    steps: [
      {
        title: 'Just another process',
        text: 'Start a container and look at the process list of the host. There is no small computer inside. nginx runs next to everything else, on the same kernel.',
        code: sh('$ docker run -d --name web nginx\n$ ps -ef | grep nginx\nroot   4711   4690   nginx: master process', 3),
        run: (s) => s.set(['p1', 'p2', 'n'], { spin: 1 }).pulse('n', { at: 0.4 }).tag('n', 'A process like the others', 'info', { at: 0.5 }),
      },
      {
        title: 'A wall for process numbers',
        text: 'The pid namespace gives the container its own numbering. Inside, nginx is process 1 and sees no other process of the host. From outside it is still 4711.',
        code: sh('$ docker top web\nPID    CMD\n4711   nginx: master process\n$ docker run --rm alpine ps\nPID   USER     COMMAND\n    1 root     ps', 3, 6),
        run: (s) => s.tag('n', '').show('w1', { from: 'drop' }).then().show('v1', { from: 'pop' }).send(['n', [-3.2, 0.5, 0]], { blocked: true, color: 'blue', dur: 0.8 }),
      },
      {
        title: 'Its own network',
        text: 'The net namespace has its own network cards, addresses and ports. That is why ten containers can all listen on port 80.',
        code: sh('$ docker run --rm alpine ip addr show eth0\n    inet 172.17.0.3/16 scope global eth0', 1),
        run: (s) => s.show('w2', { from: 'drop' }).then().show('v2', { from: 'pop' }),
      },
      {
        title: 'Its own files, name and more',
        text: 'The mnt namespace shows the image as the root folder. uts gives a host name of its own, ipc separates shared memory. A cgroup namespace hides the limits of others. A user namespace is available too, but not used by default.',
        code: sh('$ docker run --rm alpine hostname\n3f2a91c07b1e', 1),
        run: (s) => s.show(['w3', 'w4'], { from: 'drop', stagger: 0.25 }).then().show('v3', { from: 'pop' }),
      },
      {
        title: 'Opening a wall on purpose',
        text: 'You can share a namespace when you need it. --network host removes the network wall. --pid=container:web lets a debugging container see the processes of web.',
        code: sh('$ docker run --rm --network host nginx\n$ docker run -it --rm --pid=container:web alpine ps', 1, 2),
        run: (s) => s.hide(['w2', 'v2']).move('v3', { y: 0.62 }, { at: 0.4 }).then().tag('n', 'Sees the host\'s network', 'warn').stream(['n', 'p2'], { count: 2, color: 'teal', dur: 1.8 }),
      },
    ],
    keep: [['pid, net, mnt, uts, ipc, cgroup', 'The namespaces each container gets.'], ['docker top NAME', 'Processes of a container with their numbers on the host.'], ['--pid, --network, --ipc', 'Share a namespace with the host or another container.']],
    check: {
      q: 'Inside a container ps shows only one process. Where are the others of the host?',
      options: ['They are paused', 'They run, but the pid namespace hides them', 'They are in another virtual machine'],
      answer: 1,
      why: 'All processes share one kernel. The namespace decides what a process can see.',
    },
  },

  'resource-limits': {
    summary: 'Without limits one container can use up a whole machine. Control groups set an upper bound for memory and CPU.',
    view: { az: 12, el: 23 },
    scene: (k) => {
      k.host('h', 'Host with 8 GB and 4 CPUs', { at: [0, 0, 0], w: 12, d: 4.6 });
      k.app('a', { at: [-3.4, 0, 0], w: 3.2, d: 2, text: 'web', proc: 'node' });
      k.app('b', { at: [2, 0, 0], w: 3.2, d: 2, text: 'report', proc: 'java', paint: 'orange' });
      k.gauge('ma', 'memory', { at: [-1.2, 0, 0.9], paint: 'red', v: 0.15, h: 2 });
      k.gauge('mb', 'memory', { at: [4.2, 0, 0.9], paint: 'orange', v: 0.2, h: 2 });
      k.gauge('ml', 'memory', { at: [4.2, 0, 0.9], paint: 'orange', v: 0.36, h: 2, limit: 0.42, hidden: true });
      k.gauge('cb', 'cpu', { at: [5.3, 0, 0.9], paint: 'yellow', v: 0.2, h: 2 });
    },
    steps: [
      {
        title: 'No limits by default',
        text: 'A container may take as much memory and CPU as the kernel gives it. If report has a leak, it eats the memory that web needs.',
        code: sh('$ docker run -d --name report report-app', 1),
        run: (s) => s.start(['a', 'b']).set('mb', { v: 0.95 }, { dur: 1.6 }).set('cb', { v: 0.95 }, { dur: 1.6 }).then().tag('mb', '7.4 GB', 'bad').tag('a', 'Has nothing left', 'bad'),
      },
      {
        title: 'When memory runs out',
        text: 'The kernel then kills processes to save the system. It may be any process, not necessarily the guilty one. This is called an out-of-memory kill.',
        code: sh('$ docker inspect web --format "{{.State.OOMKilled}} {{.State.ExitCode}}"\ntrue 137', 2),
        run: (s) => s.tag('mb', '').stop('a', { lamp: 'bad' }).tag('a', 'Killed, code 137', 'bad'),
      },
      {
        title: 'A hard limit for memory',
        text: '--memory sets the upper bound. If the container goes beyond it, only this container is hit. Without --memory-swap it may use the same amount again as swap, if the host has any.',
        code: sh('$ docker run -d --name report --memory 1g --memory-swap 1g report-app', 1),
        run: (s) => s.tag('a', '').start('a').hide('mb', { dur: 0.3 }).show('ml', { at: 0.3 }).then().tag('ml', 'Limit 1 GB', 'good').tag('a', 'Safe', 'good'),
      },
      {
        title: 'A limit for CPU',
        text: '--cpus=1.5 allows one and a half processors. Unlike memory, going over the limit kills nothing. The container is just slowed down.',
        code: sh('$ docker run -d --name report --memory 1g --cpus 1.5 report-app\n$ docker update --cpus 2 report       # change it while running', 1, 2),
        run: (s) => s.tag(['a', 'ml'], '').set('cb', { v: 0.375 }, { dur: 0.9 }).then().tag('cb', '1.5 of 4', 'good'),
      },
      {
        title: 'Measure, then set',
        text: 'docker stats shows what your containers use right now. Set the limit a bit above the normal peak. In Compose the same limits go under deploy.resources.',
        code: file('compose.yaml', 'services:\n  report:\n    image: report-app\n    deploy:\n      resources:\n        limits:\n          cpus: "1.5"\n          memory: 1G', 7, 8),
        run: (s) => s.tag('cb', '').set('ma', { v: 0.3 }, { dur: 0.6 }).set('ml', { v: 0.3 }, { dur: 0.6 }).then().set('ma', { v: 0.22 }, { dur: 0.6 }).set('ml', { v: 0.36 }, { dur: 0.6 }).tag('b', 'docker stats', 'info'),
      },
    ],
    keep: [['--memory 512m', 'Upper bound for memory.'], ['--cpus 1.5', 'Upper bound for CPU time.'], ['docker stats', 'Live usage of all containers.'], ['Exit code 137', 'Killed with SIGKILL, often for lack of memory.']],
    check: {
      q: 'What happens to a container that wants more CPU than --cpus allows?',
      options: ['It is stopped', 'It runs slower', 'It gets more from the next container'],
      answer: 1,
      why: 'CPU time is rationed. Only memory leads to a kill.',
    },
  },

  'overlay-filesystem': {
    summary: 'Read-only layers and one writable layer look like a single folder. The kernel\'s overlay filesystem does the merging.',
    view: { az: 16, el: 23 },
    scene: (k) => {
      k.host('h', 'Docker host', { at: [0, -0.02, 0], w: 11.6, d: 5 });
      k.layer('l1', 'lower: base image', { at: [-1.8, 0.05, 0], w: 6.4, d: 2.6, h: 0.4 });
      k.layer('l2', 'lower: app', { at: [-1.8, 0.95, 0], w: 6.4, d: 2.6, h: 0.4, paint: 'teal' });
      k.layer('u', 'upper: container', { at: [-1.8, 1.85, 0], w: 6.4, d: 2.6, h: 0.3, paint: 'yellow', o: 0.75 });
      k.block('a1', 'a.txt', { at: [-4.1, 0.45, 0.6], w: 0.95, h: 0.4, d: 0.7, paint: 'sky' });
      k.block('b1', 'b.txt', { at: [-2.6, 0.45, 0.6], w: 0.95, h: 0.4, d: 0.7, paint: 'sky' });
      k.block('b2', 'b.txt', { at: [-2.6, 1.35, 0.6], w: 0.95, h: 0.4, d: 0.7, paint: 'green' });
      k.block('c2', 'c.txt', { at: [-1.1, 1.35, 0.6], w: 0.95, h: 0.4, d: 0.7, paint: 'green' });
      k.block('a3', 'a.txt', { at: [-4.1, 2.15, 0.6], w: 0.95, h: 0.4, d: 0.7, paint: 'orange', hidden: true });
      k.block('c3', 'deleted', { at: [-1.1, 2.15, 0.6], w: 0.95, h: 0.4, d: 0.7, paint: 'ink', hidden: true });
      k.block('n3', 'new.txt', { at: [0.4, 2.15, 0.6], w: 1, h: 0.4, d: 0.7, paint: 'yellow', hidden: true });
      k.folder('m', 'merged', { at: [3.9, 0, 0.2], w: 2.2, h: 1.5 });
      k.process('p', 'app', { at: [4.4, 0, 1.75], w: 1.3, h: 0.55 });
    },
    steps: [
      {
        title: 'Folders on top of each other',
        text: 'Each image layer is a folder on disk. The overlay filesystem puts them on top of each other. The process sees only the result, called merged.',
        code: sh('$ docker run -it --rm shop ls /data\na.txt  b.txt  c.txt', 2),
        run: (s) => s.pulse(['l1', 'l2', 'u'], { stagger: 0.25 }).then().send(['u', 'm'], { color: 'white', dur: 0.9 }).then().tag('m', 'a, b and c', 'info'),
      },
      {
        title: 'The upper one wins',
        text: 'If a file exists in several layers, you see the topmost one. The older b.txt is still there, it is only covered. That is why deleting a file in a later layer doesn\'t make an image smaller.',
        run: (s) => s.tag('m', '').set('b1', { o: 0.35 }, { dur: 0.5 }).pulse('b2').then().tag('b2', 'This one is visible', 'good'),
      },
      {
        title: 'Copy-up on first write',
        text: 'Image layers are read-only. When the process changes a.txt, the whole file is first copied into the upper folder and changed there. For large files, such as databases, the first write takes time.',
        code: sh('$ echo hello >> /data/a.txt', 1),
        run: (s) => s.tag('b2', '').send(['p', 'a1'], { color: 'orange', dur: 0.8 }).then().show('a3', { from: 'pop' }).send(['a1', 'a3'], { shape: 'box', color: 'orange', dur: 0.6, arc: 0.1 }).then().set('a1', { o: 0.35 }).tag('a3', 'Copied, then changed', 'warn'),
      },
      {
        title: 'Deleting means hiding',
        text: 'A deleted file cannot be removed from a read-only layer. Overlay puts a marker, a whiteout, in the upper folder. New files go there as well.',
        code: sh('$ rm /data/c.txt\n$ touch /data/new.txt\n$ docker diff CONTAINER\nC /data\nC /data/a.txt\nD /data/c.txt\nA /data/new.txt', 1, 6, 7),
        run: (s) => s.tag('a3', '').show('c3', { from: 'pop' }).set('c2', { o: 0.35 }).then().show('n3', { from: 'drop' }).then().tag('c3', 'Whiteout', 'plain').tag('n3', 'New', 'plain'),
      },
      {
        title: 'Who does this',
        text: 'On a fresh Engine 29 the containerd image store with its overlayfs snapshotter does the work. Installations that were upgraded may still use the older overlay2 driver. For heavy writing use a volume, which goes around all of this.',
        code: sh('$ docker info --format "{{.Driver}}"\noverlayfs', 1),
        run: (s) => s.tag(['c3', 'n3'], '').tag('u', 'Gone with the container', 'warn').pulse('u'),
      },
    ],
    keep: [['docker diff NAME', 'What changed: A added, C changed, D deleted.'], ['Copy-on-write', 'A file is copied to the upper layer when it is first changed.'], ['Whiteout', 'Marker that hides a deleted file.']],
    check: {
      q: 'A layer adds a 500 MB file, the next RUN deletes it. How large is the image?',
      options: ['As if the file never existed', 'It still contains the 500 MB', 'Twice as large'],
      answer: 1,
      why: 'The second layer only hides the file. Create and delete it in the same RUN, or use a stage.',
    },
  },

  'image-manifest': {
    summary: 'An image is a set of files found by checksum: an index, a manifest, a configuration and the layers.',
    view: { az: 12, el: 22 },
    scene: (k) => {
      k.block('tag', 'nginx:alpine', { at: [-6, 0, 0], w: 2.3, h: 0.7, d: 1, paint: 'yellow' });
      k.doc('ix', 'index', 'amd64  sha256:c1..\narm64  sha256:7e..', { at: [-2.9, 0, 0], w: 2.8, h: 1.5, size: 0.24, paint: 'orange', hidden: true });
      k.doc('mf', 'manifest amd64', 'config sha256:ad..\nlayer  sha256:3f..\nlayer  sha256:b2..\nlayer  sha256:90..', { at: [0.7, 0, 0], w: 3, h: 2.2, size: 0.24, paint: 'blue', hidden: true });
      k.doc('cf', 'config', 'Env PATH=...\nEntrypoint [...]\nCmd ["nginx", ...]', { at: [4.6, 0, -2], w: 2.9, h: 1.7, size: 0.22, paint: 'plum', hidden: true });
      k.image('l', ['3f..  base', 'b2..  nginx', '90..  config files'], { at: [4.8, 0, 1.2], w: 3.2, d: 1.7, h: 0.4, hidden: true });
      k.wire('w1', ['tag', 'right'], ['ix', 'left'], { r: 0.05, arrow: true, arc: 0.03, v: 0, hidden: true });
      k.wire('w2', ['ix', 'right'], ['mf', 'left'], { r: 0.05, arrow: true, arc: 0.03, v: 0, hidden: true });
      k.wire('w3', ['mf', 'right'], ['cf', 'left'], { r: 0.05, arrow: true, arc: 0.03, v: 0, hidden: true });
      k.wire('w4', ['mf', 'right'], ['l2', 'left'], { r: 0.05, arrow: true, arc: 0.03, v: 0, hidden: true });
    },
    steps: [
      {
        title: 'A tag is only a name',
        text: 'nginx:alpine is a label in a registry. It points to a checksum, and the publisher can move it to another image at any time.',
        code: sh('$ docker pull nginx:alpine\nDigest: sha256:9d6b...41c2', 2),
        run: (s) => s.pulse('tag').tag('tag', 'Can move', 'warn', { at: 0.4 }),
      },
      {
        title: 'The index',
        text: 'The checksum leads to an index, a small JSON file with one entry per platform. Attestations such as an SBOM are listed here as well.',
        code: sh('$ docker buildx imagetools inspect --raw nginx:alpine\n{ "mediaType": "application/vnd.oci.image.index.v1+json",\n  "manifests": [\n    { "digest": "sha256:c1...", "platform": { "architecture": "amd64", "os": "linux" } },\n    { "digest": "sha256:7e...", "platform": { "architecture": "arm64", "os": "linux" } } ] }', 4),
        run: (s) => s.tag('tag', '').show('ix', { from: 'rise' }).set('w1', { s: 1 }, { dur: 0.01 }).set('w1', { v: 1 }, { dur: 0.5 }).then().set('ix', { hl: 0 }, { dur: 0.2 }).tag('ix', 'Your platform', 'good'),
      },
      {
        title: 'The manifest',
        text: 'The manifest describes one version of the image. It names one configuration file and the layers in order, each by checksum and size.',
        run: (s) => s.tag('ix', '').show('mf', { from: 'rise' }).set('w2', { s: 1 }, { dur: 0.01 }).set('w2', { v: 1 }, { dur: 0.5 }).then().set('mf', { hl: 0 }, { dur: 0.2 }).then(0.3).set('mf', { hl: 3 }, { dur: 0.8, ease: 'linear' }),
      },
      {
        title: 'Configuration and layers',
        text: 'The configuration holds what you set with ENV, CMD or USER. The layers are compressed archives with the files. containerd unpacks them and keeps both forms on disk.',
        code: sh('$ docker image inspect nginx:alpine --format "{{json .Config.Cmd}}"\n["nginx","-g","daemon off;"]', 1),
        run: (s) => s.set('mf', { hl: -1 }, { dur: 0 }).show('cf', { from: 'rise' }).set('w3', { s: 1 }, { dur: 0.01 }).set('w3', { v: 1 }, { dur: 0.5 }).show(['l1', 'l2', 'l3'], { from: 'drop', stagger: 0.15, at: 0.5 }).set('w4', { s: 1 }, { at: 0.6, dur: 0.01 }).set('w4', { v: 1 }, { at: 0.6, dur: 0.5 }),
      },
      {
        title: 'Why checksums are clever',
        text: 'The name of each part is calculated from its content. If a byte is changed on the way, Docker notices. If two images share a layer, it is stored only once. And a digest always means exactly the same image.',
        code: sh('$ docker run nginx@sha256:9d6b...41c2', 1),
        run: (s) => s.set('l1', { color: 'green' }, { dur: 0.4 }).tag('l1', '', 'plain').tag('l3', 'Checked and shared', 'good').then().tag('ix', 'nginx@sha256:9d6b', 'info'),
      },
    ],
    keep: [['Index', 'List of versions, one per platform.'], ['Manifest', 'Configuration and layers of one version.'], ['Digest', 'Checksum that names exactly one content.']],
    check: {
      q: 'Which reference is sure to give you the same image next year?',
      options: ['nginx:alpine', 'nginx:1.29', 'nginx@sha256:9d6b...'],
      answer: 2,
      why: 'Tags can be moved, even version tags. A digest is calculated from the content.',
    },
  },

  'container-runtimes': {
    summary: 'docker run passes through several programs: the daemon, containerd, a shim and runc. Each has one job, and the last can be exchanged.',
    view: { az: 12, el: 23 },
    scene: (k) => {
      k.terminal('t', { at: [-6.7, 0, 0.5], text: '$ docker\n  run nginx', w: 2 });
      k.host('h', 'Linux host', { at: [1, 0, 0], w: 12.6, d: 4.8 });
      k.daemon('d', { at: [-3.7, 0, 0], w: 2.1 });
      k.block('cd', 'containerd', { at: [-1.1, 0, 0], w: 2, h: 1.1, d: 1.3, paint: 'teal' });
      k.block('sh', 'shim', { at: [1.2, 0, 0.9], w: 1.3, h: 0.7, d: 0.9, paint: 'plum', hidden: true });
      k.block('rc', 'runc', { at: [1.2, 0, -1.2], w: 1.3, h: 0.7, d: 0.9, paint: 'orange', hidden: true });
      k.app('c', { at: [4.7, 0, 0], w: 3.4, d: 2.1, text: 'web', proc: 'nginx', hidden: true });
    },
    steps: [
      {
        title: 'The daemon takes the order',
        text: 'dockerd offers the API, manages networks, volumes and builds, and decides what should happen. It does not start processes itself.',
        code: sh('$ docker run -d --name web nginx', 1),
        run: (s) => s.send(['t', 'd'], { shape: 'sheet', dur: 0.8 }).then().tag('d', 'API, networks, volumes', 'info'),
      },
      {
        title: 'containerd manages containers',
        text: 'containerd pulls and stores images, prepares the file system and follows the life of each container. Kubernetes uses it too, without Docker.',
        run: (s) => s.tag('d', '').send(['d', 'cd'], { shape: 'sheet', dur: 0.6 }).then().set('cd', { glow: 0.3 }).tag('cd', 'Images and life cycle', 'info'),
      },
      {
        title: 'runc creates the walls',
        text: 'For each start containerd calls runc. It sets up namespaces and limits, starts the process and ends. It is needed only for a moment.',
        code: sh('$ docker info --format "{{.DefaultRuntime}}"\nrunc', 2),
        run: (s) => s.tag('cd', '').show('rc', { from: 'pop' }).then().send(['cd', 'rc'], { dur: 0.5 }).then().send(['rc', [4.7, 0.6, 0]], { color: 'orange', dur: 0.6 }).show('c', { from: 'rise' }).then().start('c').then().set('rc', { o: 0.25 }).tag('rc', 'Done, gone again', 'plain'),
      },
      {
        title: 'The shim stays',
        text: 'A small shim process stays beside every container. It holds the output streams and the exit code. With live-restore the daemon can be restarted for an update while your containers carry on.',
        code: file('/etc/docker/daemon.json', '{ "live-restore": true }', 1),
        run: (s) => s.tag('rc', '').hide('rc').show('sh', { from: 'pop' }).stream(['sh', 'c.p'], { count: 1, color: 'plum', dur: 1.8 }).then().set('d', { glow: 0, o: 0.35 }).tag('d', 'Restarting', 'warn').tag('c', 'Keeps running', 'good'),
      },
      {
        title: 'Another runtime for more isolation',
        text: 'runc shares the host\'s kernel. For code you don\'t trust, install a different runtime: gVisor puts its own kernel in between, Kata Containers uses a small virtual machine. Everything else stays the same.',
        code: sh('$ docker run --runtime io.containerd.kata.v2 hello-world\n$ docker run --runtime io.containerd.runsc.v1 hello-world      # gVisor', 1, 2),
        run: (s) => s.tag(['d', 'c'], '').set('d', { o: 1 }).show('rc', { from: 'pop' }).set('rc', { o: 1, text: 'kata', color: 'green' }, { dur: 0.3 }).then().send(['cd', 'rc', 'c'], { color: 'green', dur: 1 }).then().set('c', { color: 'green' }, { dur: 0.4 }).tag('c', 'In its own small VM', 'good'),
      },
    ],
    keep: [['dockerd > containerd > shim > runc', 'The chain behind docker run.'], ['"live-restore": true', 'Containers survive a restart of the daemon.'], ['--runtime NAME', 'Use another runtime for this container.']],
    check: {
      q: 'Which program is still there while your container runs, one for each container?',
      options: ['runc', 'The containerd shim', 'The docker command'],
      answer: 1,
      why: 'runc ends after the start. The shim stays and looks after the process.',
    },
  },
};
