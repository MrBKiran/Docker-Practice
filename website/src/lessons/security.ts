import { file, sh, type LessonDef } from '../engine/script';

export const lessons: Record<string, LessonDef> = {
  'docker-socket': {
    summary: 'Whoever can talk to the Docker daemon can control the whole machine. Treat its socket like a master key.',
    view: { az: 13, el: 23 },
    scene: (k) => {
      k.host('h', 'Linux host', { at: [0, 0, 0], w: 12, d: 5 });
      k.daemon('d', { at: [-1.6, 0, -0.4], w: 2.3 });
      k.port('s', 'docker.sock', { at: [-3.5, 0, -0.4], ry: -Math.PI / 2, s: 0.9 });
      k.folder('root', '/  of the host', { at: [1.6, 0, -0.9], w: 1.9 });
      k.app('evil', { at: [4.3, 0, 0], w: 2.9, d: 2, text: 'alpine', proc: 'sh', paint: 'orange', hidden: true });
      k.app('mon', { at: [4.3, 0, 0], w: 2.9, d: 2, text: 'dashboard', proc: 'web', paint: 'plum', hidden: true });
      k.agent('u', 'dev', { at: [-7, 0, 0.6] });
      k.icon('key', 'key', { at: [-3.5, 1.9, -0.4], s: 0.7, paint: 'yellow' });
    },
    steps: [
      {
        title: 'One door to the daemon',
        text: 'The docker command talks to the daemon through a file called a socket. The daemon runs as root and does what it is told. It doesn\'t ask who you are, only whether you can open the socket.',
        code: sh('$ ls -l /var/run/docker.sock\nsrw-rw---- 1 root docker 0 Dec 29 10:12 /var/run/docker.sock', 2),
        run: (s) => s.send(['u', 's', 'd'], { shape: 'sheet', dur: 1.2 }).then().set('d', { glow: 0.3 }).tag('s', 'root and group docker', 'info'),
      },
      {
        title: 'The docker group is root',
        text: 'A member of the docker group can start a container with the host\'s whole disk inside and change any file there. So add only people you would give the root password.',
        code: sh('$ docker run --rm -it -v /:/host alpine chroot /host', 1),
        run: (s) => s.tag('s', '').show('evil', { from: 'drop' }).then().start('evil').send(['root', 'evil.p'], { shape: 'box', color: 'red', dur: 0.9 }).then().tag('evil', 'Can change the whole host', 'bad').set('root', { color: 'red' }, { dur: 0.4 }),
      },
      {
        title: 'Don\'t mount the socket carelessly',
        text: 'Some tools ask for the socket inside their container. If such a container is broken into, the attacker can start others, with all the rights above. Look for a way without it, or a proxy that allows only a few calls.',
        code: file('compose.yaml', '  dashboard:\n    image: some-tool\n    volumes:\n      - /var/run/docker.sock:/var/run/docker.sock     # full control', 4),
        run: (s) => s.tag('evil', '').hide('evil').set('root', { color: 'sand' }).then().show('mon', { from: 'drop' }).then().start('mon').stream(['mon.p', 'd'], { color: 'red', count: 2, dur: 1.8 }).tag('mon', 'Holds the master key', 'bad'),
      },
      {
        title: 'Never open it to the network',
        text: 'The daemon can also listen on a network port. Without certificates, anyone who reaches that port owns the machine, so current versions refuse to start that way. For remote work use SSH.',
        code: sh('$ docker context create server --docker host=ssh://me@host1.example.com\n$ docker context use server', 1),
        run: (s) => s.tag('mon', '').hide('mon').then().send([[-7.5, 2.2, -2.2], 'd'], { blocked: true, color: 'red', dur: 1, label: 'tcp, no TLS' }).then().stream(['u', 's', 'd'], { color: 'green', count: 2, dur: 2, label: 'ssh' }),
      },
      {
        title: 'Smaller doors',
        text: 'Three ways to lower the risk: run the daemon without root (rootless mode), keep other services off that machine, and give programs that only watch a read-only view of the API through a proxy.',
        run: (s) => s.set('key', { color: 'green' }, { dur: 0.4 }).tag('key', 'Few people, few programs', 'good').tag('d', 'Rootless is possible', 'info'),
      },
    ],
    keep: [['/var/run/docker.sock', 'The way in. Access to it means control over the host.'], ['Group docker', 'As powerful as root.'], ['ssh://user@host', 'The simple, safe way to a remote daemon.']],
    check: {
      q: 'A tool wants /var/run/docker.sock mounted, "read-only" with :ro. Is that harmless?',
      options: ['Yes, it can only read', 'No, it can still send any command through the socket', 'Only on Windows'],
      answer: 1,
      why: ':ro protects the file itself. Commands sent through the socket are still carried out.',
    },
  },

  'non-root-user': {
    summary: 'Processes in a container run as root unless you say otherwise. A normal user makes a break-in far less useful.',
    view: { az: 13, el: 22 },
    scene: (k) => {
      k.host('h', 'Docker host', { at: [0, 0, 0], w: 12, d: 4.8 });
      k.app('a', { at: [-2.6, 0, 0], w: 4.4, d: 2.3, h: 2, text: 'api', proc: 'node', pid: 'root' });
      k.file('etc', '/etc/passwd', { in: 'a', at: [1.45, 0.45, 0.4], w: 0.95, h: 0.85, paint: 'white' });
      k.folder('data', './data', { at: [3.2, 0, 0.2], w: 1.9 });
      k.icon('bug', 'bug', { at: [-6.6, 0, 1.2], paint: 'red', s: 0.9, hidden: true });
      k.icon('sh', 'shield', { at: [-2.6, 2.3, 0], paint: 'green', s: 0.8, hidden: true });
      k.wire('w', ['data', 'left'], ['a', 'right'], { r: 0.06, paint: 'sand', arc: 0.05 });
    },
    steps: [
      {
        title: 'Root by default',
        text: 'If the Dockerfile doesn\'t name a user, your program runs as root, user number 0. On Linux that is the same number as root on the host. Only the container\'s walls are in between.',
        code: sh('$ docker run --rm api id\nuid=0(root) gid=0(root)', 2),
        run: (s) => s.start('a').then().tag('a', 'uid 0', 'warn'),
      },
      {
        title: 'What an attacker gets',
        text: 'A hole in your app lets someone run commands in the container. As root they can change every file inside, install tools and write to the folders you mounted.',
        run: (s) => s.tag('a', '').show('bug', { from: 'pop' }).then().send(['bug', 'a.p'], { color: 'red', dur: 0.8 }).then().set('a.p', { color: 'red' }, { dur: 0.3 }).send(['a.p', 'etc'], { color: 'red', dur: 0.5 }).send(['a.p', 'data'], { color: 'red', dur: 0.8 }).then().set(['etc', 'data'], { color: 'red' }, { dur: 0.3 }).tag('data', 'Can be changed', 'bad'),
      },
      {
        title: 'Create a user',
        text: 'Add a user in the Dockerfile and switch to it with USER, after the steps that need root. Many official images already have one, for example node.',
        code: file('Dockerfile', 'FROM node:24-alpine\nWORKDIR /app\nCOPY --chown=node:node . .\nRUN npm ci --omit=dev\nUSER node\nCMD ["node", "server.js"]', 3, 5),
        run: (s) => s.tag('data', '').hide('bug').set(['etc'], { color: 'white' }).set('data', { color: 'sand' }).stop('a').then().set('a.p', { sub: 'node', color: 'ink' }).set('a', { color: 'green' }, { dur: 0.4 }).then().start('a').show('sh', { from: 'drop' }).tag('sh', 'uid 1000', 'good'),
      },
      {
        title: 'Now the break-in is dull',
        text: 'The same attack arrives as a normal user. System files belong to root and can\'t be changed. The attacker can still read what the app can read, so other protections remain important.',
        run: (s) => s.tag('sh', '').show('bug', { from: 'pop' }).then().send(['bug', 'a.p'], { color: 'red', dur: 0.7 }).then().send(['a.p', 'etc'], { color: 'red', dur: 0.6, blocked: true }).then().tag('etc', 'Permission denied', 'good'),
      },
      {
        title: 'Files in mounted folders',
        text: 'Numbers count, not names. If the folder on the host belongs to user 1000 and the container runs as 1001, writing fails. Give the folder the right owner, or choose the user at start.',
        code: sh('$ docker run --rm --user "$(id -u):$(id -g)" -v "$PWD/data:/data" api', 1),
        run: (s) => s.tag('etc', '').hide('bug').then().send(['a.p', 'data'], { color: 'green', dur: 0.8, label: 'uid 1000' }).then().tag('data', 'Owner 1000: works', 'good'),
      },
    ],
    keep: [['USER name', 'Run the following steps and the program as this user.'], ['COPY --chown=user:group', 'Set the owner while copying.'], ['docker run --user 1000:1000', 'Choose the user at start.']],
    check: {
      q: 'Where in the Dockerfile does USER belong?',
      options: ['Right after FROM, always', 'After the steps that need root, before CMD', 'It must be the last line'],
      answer: 1,
      why: 'Installing system packages needs root. After that nothing should run as root any more.',
    },
  },

  'capabilities': {
    summary: 'The power of root is split into about 40 single rights, called capabilities. Docker hands out only some, and you can take away the rest.',
    view: { az: 12, el: 22 },
    scene: (k) => {
      k.host('h', 'Docker host', { at: [0, 0, 0], w: 12.4, d: 4.4 });
      k.app('a', { at: [-3.6, 0, 0], w: 3.6, d: 2.2, h: 1.9, text: 'web', proc: 'nginx', pid: 'root' });
      const caps: [string, string][] = [['CHOWN', 'c1'], ['SETUID', 'c2'], ['NET_BIND', 'c3'], ['KILL', 'c4']];
      caps.forEach(([t, id], i) => k.block(id, t, { at: [0.6, (3 - i) * 0.62, 0], w: 2.3, h: 0.56, d: 1.2, paint: 'green' }));
      const no: [string, string][] = [['SYS_ADMIN', 'n1'], ['NET_ADMIN', 'n2'], ['SYS_TIME', 'n3'], ['SYS_MODULE', 'n4']];
      no.forEach(([t, id], i) => k.block(id, t, { at: [4, (3 - i) * 0.62, 0], w: 2.3, h: 0.56, d: 1.2, paint: 'slate' }));
    },
    steps: [
      {
        title: 'Root in slices',
        text: 'Linux doesn\'t have to grant all or nothing. Changing the owner of files, using a port below 1024, setting the clock and loading drivers are separate rights.',
        run: (s) => s.start('a').pulse(['c1', 'c2', 'c3', 'c4', 'n1', 'n2', 'n3', 'n4'], { stagger: 0.08 }),
      },
      {
        title: 'What Docker gives',
        text: 'A container starts with a short list, enough for usual programs. Rights that affect the whole machine are missing. So root in a container is much weaker than root on the host.',
        code: sh('$ docker run --rm alpine date -s "2030-01-01"\ndate: can\'t set date: Operation not permitted', 2),
        run: (s) => s.set(['c1', 'c2', 'c3', 'c4'], { glow: 0.35 }).tag('c1', 'Granted', 'good').tag('n1', 'Not granted', 'bad').set(['n1', 'n2', 'n3', 'n4'], { o: 0.4 }).then().send(['a.p', 'n3'], { blocked: true, dur: 0.9, color: 'red', label: 'set clock' }),
      },
      {
        title: 'Take all, give one',
        text: 'Most apps need far less than the default list. Drop everything and add back only what the program complains about.',
        code: sh('$ docker run -d --cap-drop ALL --cap-add NET_BIND_SERVICE my-web', 1),
        run: (s) => s.tag(['c1', 'n1'], '').set(['c1', 'c2', 'c4'], { o: 0.25, glow: 0, color: 'slate' }, { dur: 0.5, stagger: 0.15 }).then().tag('c3', 'Only this one', 'good'),
      },
      {
        title: 'In Compose',
        text: 'The same settings in the Compose file. With no-new-privileges a program can\'t get more rights later either, for example through a file with the setuid bit.',
        code: file('compose.yaml', 'services:\n  web:\n    image: my-web\n    cap_drop: [ALL]\n    cap_add: [NET_BIND_SERVICE]\n    security_opt:\n      - no-new-privileges:true', 4, 5, 7),
        run: (s) => s.tag('c3', '').pulse('a').tag('a', 'One right, no more', 'good'),
      },
      {
        title: '--privileged: everything',
        text: 'This option grants all capabilities, access to all devices, and switches off most other protections. Such a container is as good as root on the host. Look for the one right or device you really need.',
        code: sh('$ docker run --privileged ...                  # avoid\n$ docker run --device /dev/snd ...              # one device\n$ docker run --cap-add NET_ADMIN ...            # one right', 1),
        run: (s) => s.tag('a', '').set(['c1', 'c2', 'c3', 'c4', 'n1', 'n2', 'n3', 'n4'], { o: 1, color: 'red', glow: 0.3 }, { dur: 0.5 }).set('a', { color: 'red' }).tag('a', 'No walls left', 'bad'),
      },
    ],
    keep: [['--cap-drop ALL', 'Start with no rights.'], ['--cap-add NAME', 'Add a single one.'], ['--security-opt no-new-privileges', 'No extra rights later on.']],
    check: {
      q: 'Your container needs to change network settings. What do you use?',
      options: ['--privileged', '--cap-add NET_ADMIN', '--user root'],
      answer: 1,
      why: 'Give the one right that is missing, not all of them.',
    },
  },

  'seccomp-apparmor': {
    summary: 'Two more guards of the kernel: seccomp filters system calls, AppArmor limits files and actions. Both are on by default.',
    view: { az: 12, el: 22 },
    scene: (k) => {
      k.host('h', 'Linux host', { at: [0, 0, 0], w: 12.4, d: 4.8 });
      k.app('a', { at: [-3.9, 0, 0], w: 3.3, d: 2.1, text: 'app', proc: 'app' });
      k.wall('g1', 'seccomp', { at: [-0.7, 0, 0], ry: Math.PI / 2, w: 3.8, h: 2.3, paint: 'yellow' });
      k.wall('g2', 'AppArmor', { at: [1.3, 0, 0], ry: Math.PI / 2, w: 3.8, h: 2.3, paint: 'plum' });
      k.block('ker', 'Linux kernel', { at: [4.3, 0, 0], w: 2.8, h: 1.2, d: 2.6, paint: 'slate' });
    },
    steps: [
      {
        title: 'Every action is a system call',
        text: 'Reading a file, opening a connection, starting a process: a program asks the kernel for all of it. There are more than 300 such calls. All containers share this one kernel, so the calls are worth guarding.',
        run: (s) => s.start('a').set(['g1', 'g2'], { o: 0.25 }, { dur: 0.2 }).stream(['a.p', 'ker'], { count: 3, dur: 2, label: 'read, write, open' }),
      },
      {
        title: 'seccomp: a list of calls',
        text: 'Docker\'s standard profile allows what normal programs use and blocks about 44 calls that are risky or outdated, such as loading kernel modules. The program gets an error instead.',
        code: sh('$ docker run --rm alpine unshare --mount true\nunshare: unshare(0x20000): Operation not permitted', 2),
        run: (s) => s.set('g1', { o: 1 }, { dur: 0.3 }).then().send(['a.p', 'g1', 'ker'], { color: 'green', dur: 1.1, label: 'read' }).then().send(['a.p', 'g1'], { color: 'red', blocked: true, dur: 0.8, label: 'init_module' }).then().tag('g1', 'Unknown calls stop here', 'good'),
      },
      {
        title: 'Your own profile',
        text: 'If you know exactly which calls your program needs, you can write a stricter profile. Switching the filter off makes sense only for debugging.',
        code: sh('$ docker run --security-opt seccomp=./profile.json my-app\n$ docker run --security-opt seccomp=unconfined my-app      # debugging only', 1),
        run: (s) => s.tag('g1', '').pulse('g1').tag('g1', 'profile.json', 'info'),
      },
      {
        title: 'AppArmor: files and actions',
        text: 'On Debian and Ubuntu, Docker also loads the AppArmor profile docker-default. It forbids things like writing to sensitive places under /proc or mounting, even for root in the container.',
        code: sh('$ docker run --rm -it --security-opt apparmor=docker-default hello-world\n$ docker inspect web --format "{{.AppArmorProfile}}"\ndocker-default', 1, 3),
        run: (s) => s.tag('g1', '').set('g2', { o: 1 }, { dur: 0.3 }).then().send(['a.p', 'g1', 'g2'], { color: 'red', blocked: true, dur: 1.1, label: 'write /proc/...' }).then().tag('g2', 'docker-default', 'good'),
      },
      {
        title: 'Layers of defence',
        text: 'Namespaces hide, capabilities take rights away, seccomp filters calls, AppArmor guards files. Each one catches something the others let through. You get all four without doing anything. On Red Hat systems SELinux plays the part of AppArmor.',
        run: (s) => s.tag('g2', '').send(['a.p', 'g1', 'g2', 'ker'], { color: 'green', dur: 1.4 }).then().tag('g1', 'On by default', 'good').tag('ker', 'Protected', 'good'),
      },
    ],
    keep: [['seccomp', 'Which system calls are allowed.'], ['AppArmor / SELinux', 'Which files and actions are allowed.'], ['--security-opt', 'Choose another profile for a container.']],
    check: {
      q: 'What do you have to do to use Docker\'s seccomp profile?',
      options: ['Nothing, it applies to every container', 'Download it first', 'Start containers with --privileged'],
      answer: 0,
      why: 'It is on by default. --privileged would switch it off.',
    },
  },

  'rootless-and-userns': {
    summary: 'User numbers can be shifted, so root in the container is a nobody on the host. In rootless mode even the daemon has no root rights.',
    view: { az: 13, el: 23 },
    scene: (k) => {
      k.host('h', 'Linux host', { at: [0, 0, 0], w: 12, d: 5 });
      k.app('a', { at: [-2.9, 0, -0.2], w: 3.6, d: 2.1, text: 'web', proc: 'nginx', pid: 'uid 0' });
      k.block('u0', 'uid 0  root', { at: [3.4, 1.7, 0], w: 3.1, h: 0.75, d: 1.2, paint: 'red' });
      k.block('u1', 'uid 1000  you', { at: [3.4, 0.85, 0], w: 3.1, h: 0.75, d: 1.2, paint: 'blue' });
      k.block('u2', 'uid 231072  nobody', { at: [3.4, 0, 0], w: 3.1, h: 0.75, d: 1.2, paint: 'slate' });
      k.wire('w0', ['a', 'right'], ['u0', 'left'], { r: 0.07, arrow: true, paint: 'red', arc: 0.05, v: 0, hidden: true });
      k.wire('w2', ['a', 'right'], ['u2', 'left'], { r: 0.07, arrow: true, paint: 'green', arc: 0.05, v: 0, hidden: true });
      k.daemon('d', { at: [-5.3, 0, 1.2], w: 1.5, s: 0.9 });
    },
    steps: [
      {
        title: 'The same zero',
        text: 'Without further settings, root in the container is user 0, and so is root on the host. The walls hold. But if someone finds a way through, they arrive as root.',
        run: (s) => s.start('a').then().set('w0', { s: 1 }, { dur: 0.01 }).set('w0', { v: 1 }, { dur: 0.7 }).then().tag('u0', 'Same number', 'bad'),
      },
      {
        title: 'Shift the numbers',
        text: 'A user namespace translates user numbers. Inside, the program is still root and works as before. Outside it is number 231072, a user that owns nothing.',
        code: sh('$ cat /etc/subuid\ntestuser:231072:65536', 2),
        run: (s) => s.tag('u0', '').set('w0', { v: 0 }, { dur: 0.3 }).then().set('w2', { s: 1 }, { dur: 0.01 }).set('w2', { v: 1 }, { dur: 0.7 }).then().tag('u2', 'Root inside, nobody outside', 'good'),
      },
      {
        title: 'userns-remap',
        text: 'One line in the daemon\'s settings turns this on for all containers. The daemon itself still runs as root. Note that this mode doesn\'t work together with the containerd image store yet.',
        code: file('/etc/docker/daemon.json', '{\n  "userns-remap": "default"\n}', 2),
        run: (s) => s.tag('u2', '').pulse('d').tag('d', 'Still root', 'warn'),
      },
      {
        title: 'Rootless mode',
        text: 'Here the daemon too runs as a normal user, without any root rights. A hole in Docker itself then gives an attacker only what this user may do.',
        code: sh('$ dockerd-rootless-setuptool.sh install\n$ docker context use rootless\n$ docker run -d -p 8080:80 nginx', 1, 2),
        run: (s) => s.tag('d', '').set('d', { color: 'green' }, { dur: 0.5 }).tag('d', 'Runs as uid 1000', 'good').pulse('u1').send(['d', 'u1'], { color: 'green', dur: 1 }),
      },
      {
        title: 'What it costs',
        text: 'Rootless has limits: ports below 1024 need an extra setting, some storage and network features are missing or slower. On Docker Desktop you already have a wall more, because the engine runs in a virtual machine.',
        code: sh('$ docker info --format "{{.SecurityOptions}}"\n[name=seccomp,profile=builtin name=rootless name=cgroupns]', 2),
        run: (s) => s.tag('d', '').send([[-7.4, 1.4, 2.4], 'a'], { blocked: true, dur: 0.9, label: 'port 80' }).then().tag('a', 'Use 8080 instead', 'info'),
      },
    ],
    keep: [['"userns-remap": "default"', 'Shift user numbers for all containers.'], ['Rootless mode', 'Daemon and containers without root rights.'], ['/etc/subuid', 'Which numbers a user may hand out.']],
    check: {
      q: 'What is the difference between userns-remap and rootless mode?',
      options: ['None', 'In rootless mode the daemon doesn\'t run as root either', 'Rootless is only for Windows'],
      answer: 1,
      why: 'Both shift user numbers. Only rootless mode takes the rights from the daemon as well.',
    },
  },

  'locked-down-container': {
    summary: 'A few options turn an ordinary container into a very small target. Add them one after the other and test.',
    view: { az: 13, el: 22 },
    scene: (k) => {
      k.host('h', 'Docker host', { at: [0, 0, 0], w: 12, d: 5 });
      k.app('a', { at: [0, 0, 0], w: 4.6, d: 2.6, h: 2.2, text: 'api', proc: 'node' });
      k.icon('i1', 'lock', { at: [-1.7, 2.35, 0], s: 0.75, paint: 'yellow', hidden: true });
      k.drum('tmp', '/tmp', { in: 'a', at: [-1.45, 0.45, 0.4], w: 0.95, h: 0.6, paint: 'sky', hidden: true });
      k.icon('i2', 'shield', { at: [0, 2.35, 0], s: 0.75, paint: 'green', hidden: true });
      k.gauge('g', 'limits', { at: [3.6, 0, 0.7], limit: 0.5, v: 0, h: 1.7, paint: 'teal', hidden: true });
      k.zone('n', 'internal network', { at: [0, 0.01, 0], w: 11, d: 4.2, paint: 'plum', hidden: true });
      k.icon('bug', 'bug', { at: [-6.8, 0, 1.4], paint: 'red', s: 0.9 });
    },
    steps: [
      {
        title: 'A normal container',
        text: 'It already has walls. But whoever gets in can write files, download tools and use the network. Each option below takes one of these away.',
        code: sh('$ docker run -d --name api my-api', 1),
        run: (s) => s.start('a').send(['bug', 'a.p'], { color: 'red', dur: 0.9 }).then().tag('a', 'Can write, download, call out', 'warn'),
      },
      {
        title: 'Read-only file system',
        text: '--read-only forbids writing anywhere in the container, so nobody can drop a tool there. Programs that need a scratch folder get one in memory with --tmpfs.',
        code: sh('$ docker run -d --read-only --tmpfs /tmp my-api', 1),
        run: (s) => s.tag('a', '').show('i1', { from: 'drop' }).show('tmp', { from: 'pop', at: 0.3 }).then().send(['bug', 'a'], { shape: 'box', color: 'red', dur: 0.8, blocked: true }).then().tag('i1', 'Read-only', 'good'),
      },
      {
        title: 'No user rights, no capabilities',
        text: 'Run as a normal user, drop all capabilities and forbid gaining new ones.',
        code: sh('$ docker run -d --read-only --tmpfs /tmp \\\n    --user 1000:1000 --cap-drop ALL \\\n    --security-opt no-new-privileges my-api', 2, 3),
        run: (s) => s.tag('i1', '').show('i2', { from: 'drop' }).then().tag('i2', 'uid 1000, no rights', 'good'),
      },
      {
        title: 'Limits',
        text: 'Upper bounds for memory, CPU and the number of processes stop a runaway program and simple attacks that try to fill the machine.',
        code: sh('    --memory 512m --cpus 1 --pids-limit 200 \\', 1),
        run: (s) => s.tag('i2', '').show('g', { from: 'rise' }).then().set('g', { v: 0.45 }, { dur: 0.9 }).then().tag('g', '512 MB, 1 CPU', 'good'),
      },
      {
        title: 'No way out',
        text: 'An internal network has no connection to the internet, so stolen data can\'t be sent away. Here is everything together in Compose. Start with it and loosen only what your app really needs.',
        code: file('compose.yaml', 'services:\n  api:\n    image: my-api\n    read_only: true\n    tmpfs: [/tmp]\n    user: "1000:1000"\n    cap_drop: [ALL]\n    security_opt: ["no-new-privileges:true"]\n    pids_limit: 200\n    mem_limit: 512m\n    networks: [backend]\nnetworks:\n  backend:\n    internal: true', 4, 6, 7, 14),
        run: (s) => s.tag('g', '').show('n').then().send(['a.p', [7.4, 1.6, 0]], { blocked: true, color: 'red', dur: 1 }).then().set('a', { color: 'green' }, { dur: 0.4 }).tag('a', 'A very small target', 'good'),
      },
    ],
    keep: [['--read-only --tmpfs /tmp', 'No writing, except to memory.'], ['--cap-drop ALL', 'No special rights.'], ['--pids-limit 200', 'Upper bound for processes.'], ['internal: true', 'Network without internet.']],
    check: {
      q: 'With --read-only your app fails with "Read-only file system: /tmp/cache". What now?',
      options: ['Remove --read-only', 'Add --tmpfs /tmp', 'Run it as root'],
      answer: 1,
      why: 'The app needs one writable place. Give it exactly that and keep the rest closed.',
    },
  },

  'image-scanning': {
    summary: 'Docker Scout compares the packages in your image with lists of known vulnerabilities, and tells you how to fix them.',
    view: { az: 13, el: 22 },
    scene: (k) => {
      k.host('pc', 'Your computer', { at: [-1.6, 0, 0], w: 8.6, d: 4.4 });
      k.image('l', ['node:20', 'express 4.17.1', 'your code'], { at: [-3, 0, 0], w: 4, d: 2.1, h: 0.42 });
      k.block('sc', 'Docker Scout', { at: [1.3, 0, 0.1], w: 2.2, h: 1, d: 1.2, paint: 'plum' });
      k.registry('db', 'Known vulnerabilities', { at: [5.6, 0, -0.8], w: 3 });
      k.icon('b1', 'bug', { at: [-4.4, 1.35, 0.3], s: 0.6, paint: 'red', hidden: true });
      k.icon('b2', 'bug', { at: [-3, 1.35, 0.3], s: 0.6, paint: 'orange', hidden: true });
      k.icon('b3', 'bug', { at: [-1.7, 1.35, 0.3], s: 0.6, paint: 'orange', hidden: true });
      k.icon('ok', 'check', { at: [-3, 1.5, 0], paint: 'green', hidden: true });
    },
    steps: [
      {
        title: 'Old packages, known holes',
        text: 'An image holds hundreds of packages. For some of them vulnerabilities are found later. Each gets a public number that starts with CVE. The image that was fine in May may be at risk in June.',
        run: (s) => s.show(['b1', 'b2', 'b3'], { from: 'pop', stagger: 0.2 }).then().tag('b2', 'You can\'t see them', 'warn'),
      },
      {
        title: 'Look at the summary',
        text: 'Scout makes a list of the contents, the SBOM, and compares it with its database. quickview shows how many problems there are, by severity, and whether another base image would help.',
        code: sh('$ docker scout quickview my-app:latest\n  Target             my-app:latest   1C  4H  6M  21L\n    Base image       node:20         0C  2H  5M  20L\n  Updated base image node:24         0C  0H  1M  18L', 1),
        run: (s) => s.tag('b2', '').send(['l2', 'sc'], { shape: 'sheet', dur: 0.8, label: 'SBOM' }).then().send(['sc', 'db'], { dur: 0.6 }).then(0).send(['db', 'sc'], { dur: 0.6, color: 'red' }).then().tag('sc', '1 critical, 4 high', 'bad'),
      },
      {
        title: 'See the details',
        text: 'cves lists every finding with the package, your version and the version that fixes it. Filter by severity, or by whether a fix exists.',
        code: sh('$ docker scout cves --only-severity critical,high --only-fixed my-app\n  express 4.17.1\n    HIGH CVE-2022-24999     Fixed version: 4.17.3', 1, 3),
        run: (s) => s.tag('sc', '').set('l2', { color: 'red' }, { dur: 0.4 }).tag('l2', '', 'plain').tag('b2', 'Fixed in 4.17.3', 'info').pulse('b2'),
      },
      {
        title: 'Fix it',
        text: 'Two steps clear most findings: update your dependencies, and move to a newer or smaller base image. Then build again. Nothing is repaired inside existing images.',
        code: sh('$ npm install express@latest\n$ docker build --pull -t my-app .\n$ docker scout compare my-app:latest --to my-app:old', 1, 2, 3),
        run: (s) => s.tag('b2', '').hide(['b1', 'b2', 'b3'], { stagger: 0.15 }).set('l2', { color: 'green', text: 'express 5' }, { dur: 0.5, at: 0.4 }).set('l1', { color: 'green', text: 'node:24' }, { dur: 0.5, at: 0.7 }).then().show('ok', { from: 'drop' }).tag('ok', '0 critical, 0 high', 'good'),
      },
      {
        title: 'Keep looking',
        text: 'Scan in your pipeline and stop the release when something serious turns up. And scan again later, because new holes are found in images that haven\'t changed.',
        code: sh('$ docker scout cves --exit-code --only-severity critical,high my-app', 1),
        run: (s) => s.tag('ok', '').stream(['db', 'sc', 'l2'], { count: 2, dur: 2.6, color: 'plum' }).tag('sc', 'In every pipeline run', 'info'),
      },
    ],
    keep: [['docker scout quickview', 'Short overview and a better base image.'], ['docker scout cves', 'All findings.'], ['docker scout recommendations', 'Suggestions for the base image.'], ['--exit-code', 'Fail the pipeline when something is found.']],
    check: {
      q: 'You scanned an image in spring and it was clean. Why scan the same image again?',
      options: ['Images change by themselves', 'New vulnerabilities are found in old packages', 'Scans expire'],
      answer: 1,
      why: 'The image stays the same, but the list of known problems grows.',
    },
  },

  'hardened-images': {
    summary: 'The best protection is less to attack. Hardened images contain only what the program needs and come with signed proof.',
    view: { az: 12, el: 23 },
    scene: (k) => {
      k.host('a', 'Usual image', { at: [-4.1, 0, 0], w: 5, d: 4.2 });
      k.host('b', 'Hardened image', { at: [2.3, 0, 0], w: 5, d: 4.2 });
      const parts: [string, number, number][] = [['shell', -5.5, 0.6], ['apt', -4.1, 0.6], ['curl', -2.7, 0.6], ['perl', -5.5, 0], ['compiler', -4.1, 0], ['git', -2.7, 0]];
      parts.forEach(([t, x, z], i) => k.block(`x${i}`, t, { at: [x, z, -0.6], w: 1.32, h: 0.54, d: 1, paint: 'orange' }));
      k.block('py', 'python', { at: [-4.1, 0, 1], w: 2, h: 0.55, d: 0.8, paint: 'blue' });
      k.block('py2', 'python', { at: [2.3, 0, 0.2], w: 2, h: 0.8, d: 1.1, paint: 'blue', hidden: true });
      k.icon('sh', 'shield', { at: [2.3, 1.1, 0.2], paint: 'green', s: 0.8, hidden: true });
      k.doc('pf', 'Signed proof', 'SBOM\nProvenance, SLSA 3\nVulnerabilities (VEX)', { at: [6.6, 0, 0.2], w: 2.6, h: 1.6, size: 0.22, paint: 'green', hidden: true });
    },
    steps: [
      {
        title: 'More than you use',
        text: 'A common Python image brings a shell, a package manager, a compiler and much more. Your app needs only Python. Everything else is extra work to update and useful to an attacker.',
        run: (s) => s.pulse(['x0', 'x1', 'x2', 'x3', 'x4', 'x5'], { stagger: 0.1 }).tag('x1', 'Not needed to run your app', 'warn', { at: 0.6 }),
      },
      {
        title: 'Only the program',
        text: 'Docker Hardened Images leave all that out. They run as a normal user, are rebuilt when a fix appears, and have close to no known vulnerabilities. The community edition is free.',
        code: sh('$ docker login dhi.io\n$ docker pull dhi.io/python:3.13\n$ docker run --rm dhi.io/python:3.13 python -c "print(\'Hello\')"', 2),
        run: (s) => s.tag('x1', '').show('py2', { from: 'drop' }).then().show('sh', { from: 'drop' }).then().tag('sh', 'No shell, not root', 'good'),
      },
      {
        title: 'Build with one, run with another',
        text: 'Without a shell and package manager you can\'t install anything in it. So build in the variant that ends in -dev, and copy the result into the small one.',
        code: file('Dockerfile', 'FROM dhi.io/python:3.13-dev AS build\nWORKDIR /app\nRUN python -m venv venv\nCOPY requirements.txt .\nRUN venv/bin/pip install -r requirements.txt\n\nFROM dhi.io/python:3.13\nWORKDIR /app\nCOPY --from=build /app/venv venv\nCOPY app.py .\nCMD ["/app/venv/bin/python", "app.py"]', 1, 7, 9),
        run: (s) => s.tag('sh', '').set('a', { text: '-dev variant' }, { dur: 0 }).pulse('x4').then().send(['py', 'py2'], { shape: 'box', color: 'blue', dur: 1.1, label: 'your packages' }).then().pulse('py2'),
      },
      {
        title: 'Proof you can check',
        text: 'Each image carries signed records: what is inside, how it was built, and which reported holes don\'t apply. Docker Scout checks the signature.',
        code: sh('$ docker scout attest list registry://dhi.io/python:3.13', 1),
        run: (s) => s.show('pf', { from: 'rise' }).then().send(['pf', 'py2'], { color: 'green', dur: 0.7 }).then().tag('pf', 'Signed by Docker', 'good'),
      },
      {
        title: 'Look inside without a shell',
        text: 'docker exec needs a shell that isn\'t there. docker debug attaches a toolbox to a container or image while you look around, and changes nothing in the image.',
        code: sh('$ docker debug my-container', 1),
        run: (s) => s.tag('pf', '').set('x0', { color: 'green' }).then().move('x0', [4, 0, 1.3], { dur: 0.9, hop: 1 }).then().tag('x0', 'Borrowed tools', 'info'),
      },
    ],
    keep: [['dhi.io/IMAGE:TAG', 'Docker Hardened Images, after docker login dhi.io.'], ['-dev', 'Variant with shell and package manager, for the build stage.'], ['docker debug', 'Tools for containers without a shell.']],
    check: {
      q: 'Why does a hardened image have fewer vulnerabilities?',
      options: ['It is encrypted', 'It contains far fewer packages, and they are updated quickly', 'It cannot be scanned'],
      answer: 1,
      why: 'What isn\'t in the image can\'t have a hole. The rest is rebuilt when fixes appear.',
    },
  },
};
