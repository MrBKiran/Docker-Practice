import { file, sh, type LessonDef } from '../engine/script';

export const lessons: Record<string, LessonDef> = {
  'why-containers': {
    summary: 'A container packs an app with everything it needs, so it runs the same way on every machine.',
    view: { az: 12, el: 24 },
    scene: (k) => {
      k.host('laptop', 'Your laptop', { at: [-3.5, 0, 0], w: 5.6, d: 3.6 });
      k.host('server', 'The server', { at: [3.7, 0, 0], w: 7.2, d: 3.6 });
      k.block('node24', 'Node 24', { at: [-3.5, 0, 0], w: 2.8, h: 0.6, d: 1.5, paint: 'green' });
      k.block('node18', 'Node 18', { at: [3.7, 0, 0], w: 2.8, h: 0.6, d: 1.5, paint: 'slate' });
      k.process('app', 'your app', { at: [-3.5, 0.6, 0], w: 1.7, h: 0.7, spin: 1 });
      k.process('copy', 'your app', { at: [-3.5, 0.6, 0], w: 1.7, h: 0.7, hidden: true });
      k.app('box', { at: [-3.5, 0, 0], text: 'your app', image: 'Node 24', proc: 'your app', hidden: true });
      k.app('box2', { at: [-3.5, 0, 0], text: 'your app', image: 'Node 24', proc: 'your app', hidden: true });
      k.app('old', { at: [5.45, 0, 0], text: 'old app', image: 'Node 18', proc: 'old app', paint: 'blue', hidden: true });
    },
    steps: [
      {
        title: 'It works on your laptop',
        text: 'Your app stands on things that are installed on your machine: a language runtime, libraries, system tools. This one needs Node 24, and your laptop has Node 24.',
        code: sh('$ node --version\nv24.0.0\n$ node server.js\nListening on port 3000'),
        run: (s) => s.tag('app', 'Running', 'good', { at: 0.3 }),
      },
      {
        title: 'Copy only the code and it breaks',
        text: 'The server was set up long ago and still has Node 18. The code is identical, but what it stands on is different, so the same app stops with an error.',
        code: sh('$ node server.js\nTypeError: Promise.try is not a function', 2),
        run: (s) => s.show('copy', { dur: 0.2 }).move('copy', [3.7, 0.6, 0], { dur: 1.5, hop: 1.6 }).then().set('copy', { color: 'bad' }, { dur: 0.3 }).tag('copy', 'TypeError', 'bad'),
      },
      {
        title: 'Pack the app with what it needs',
        text: 'A container holds the app together with its own runtime, libraries and files. The machine around it no longer needs Node at all.',
        code: file('Dockerfile', 'FROM node:24-slim\nWORKDIR /app\nCOPY . .\nCMD ["node", "server.js"]', 1),
        run: (s) => s.hide(['copy', 'node18']).tag('app', '').hide(['app', 'node24'], { at: 0.35, dur: 0.5 }).show('box', { at: 0.4, from: 'drop', dur: 0.8 }).then().start('box').tag('box', 'App and runtime together', 'info'),
      },
      {
        title: 'Move the whole container',
        text: 'Now you ship the container, not just the code. The server gets the same app on the same Node 24, so it behaves the way it did on your laptop.',
        code: sh('$ docker run -d -p 3000:3000 your-app'),
        run: (s) => s.tag('box', '').show('box2', { dur: 0.2 }).move('box2', [3.7, 0, 0], { dur: 1.7, hop: 1.8 }).then().start('box2').then(0).tag('box2', 'Same result', 'good'),
      },
      {
        title: 'Different needs, side by side',
        text: 'Each container carries its own versions. An older app can keep Node 18 on the same server, right next to yours, and neither one sees the other.',
        code: sh('$ docker ps\nIMAGE      STATUS         NAMES\nyour-app   Up 5 minutes   your-app\nold-app    Up 2 seconds   old-app'),
        run: (s) => s.tag('box2', '').move('box2', { x: 2 }, { dur: 0.7 }).then().show('old', { from: 'drop', dur: 0.8 }).then().start('old').tag('old', 'Uses Node 18', 'info').tag('box2', 'Uses Node 24', 'info'),
      },
    ],
    keep: [['Container', 'An app packed with its runtime, libraries and files, running in isolation.'], ['Host', 'The machine that containers run on.']],
    check: {
      q: 'Your app needs Node 24, but the server has Node 18 installed. What has to change on the server before it can run your container?',
      options: ['Upgrade Node on the server first', 'Nothing about Node, because the container brings its own', 'Install the same operating system as your laptop'],
      answer: 1,
      why: 'The runtime is inside the container. The server only needs a container engine such as Docker.',
    },
  },

  'containers-vs-vms': {
    summary: 'A virtual machine brings a whole operating system. A container shares the kernel of its host.',
    view: { az: 12, el: 17 },
    scene: (k) => {
      k.block('vhw', 'Hardware', { at: [-3.6, 0, 0], w: 6.6, h: 0.5, d: 2.2, paint: 'slate' });
      k.block('chw', 'Hardware', { at: [3.6, 0, 0], w: 6.6, h: 0.5, d: 2.2, paint: 'slate' });
      k.block('hyp', 'Hypervisor', { at: [-3.6, 0.53, 0], w: 6.6, h: 0.5, d: 2.2, paint: 'plum' });
      k.block('kern', 'One shared Linux kernel', { at: [3.6, 0.53, 0], w: 6.6, h: 0.5, d: 2.2, paint: 'yellow' });
      const paints = ['red', 'blue', 'green', 'orange', 'teal', 'plum'];
      for (let i = 0; i < 3; i++) {
        const x = -5.75 + i * 2.15;
        k.block(`gk${i}`, 'Own kernel', { at: [x, 1.06, 0], w: 2, h: 0.55, d: 2, paint: 'yellow', hidden: true });
        k.block(`go${i}`, 'Guest OS', { at: [x, 1.64, 0], w: 2, h: 1.1, d: 2, paint: 'sky', hidden: true });
        k.process(`ga${i}`, `app ${i + 1}`, { at: [x, 2.76, 0], w: 1.4, hidden: true });
      }
      for (let i = 0; i < 6; i++) k.app(`ct${i}`, { at: [1.4 + (i % 3) * 2.2, i < 3 ? 1.04 : 2.6, 0], w: 2.1, d: 1.8, h: 1.5, text: `app ${i + 1}`, proc: `app ${i + 1}`, paint: paints[i], hidden: true });
    },
    steps: [
      {
        title: 'Two ways to share one machine',
        text: 'Both sides start from the same hardware. On the left a hypervisor hands out virtual computers. On the right a single Linux kernel runs everything.',
        run: (s) => s.pulse('hyp', { at: 0.4 }).pulse('kern', { at: 1 }),
      },
      {
        title: 'Every virtual machine boots a system',
        text: 'A virtual machine contains a full guest operating system with its own kernel. The wall between machines is strong, but every copy takes disk space, memory and time to boot.',
        view: { frame: ['vhw', 'hyp', 'gk0', 'go2', 'ga0', 'ga1', 'ga2'] },
        run: (s) => { for (let i = 0; i < 3; i++) s.at(i * 0.5).show([`gk${i}`, `go${i}`, `ga${i}`], { from: 'drop', stagger: 0.3, dur: 0.6 }); s.then().set(['ga0', 'ga1', 'ga2'], { spin: 1 }).tag('ga1', 'Boots like a computer', 'info'); },
      },
      {
        title: 'A container is an isolated process',
        text: 'A container has no kernel of its own. It is an ordinary process on the host that gets its own files, network and process list. Nothing has to boot, so it starts quickly.',
        view: { frame: ['chw', 'kern', 'ct0', 'ct1', 'ct2'] },
        run: (s) => { s.tag('ga1', ''); for (let i = 0; i < 3; i++) s.at(i * 0.25).show(`ct${i}`, { from: 'drop' }).start(`ct${i}`, { at: i * 0.25 + 0.6 }); s.then().tag('ct1', 'Starts like a program', 'info'); },
      },
      {
        title: 'So more of them fit',
        text: 'Without a guest system for each app, the same hardware holds more containers than virtual machines. The exchange is a thinner wall, because all containers depend on one kernel.',
        run: (s) => { s.tag('ct1', ''); for (let i = 3; i < 6; i++) s.at((i - 3) * 0.2).show(`ct${i}`, { from: 'drop' }).start(`ct${i}`, { at: (i - 3) * 0.2 + 0.6 }); s.then().pulse('kern'); },
      },
      {
        title: 'Often you use both',
        text: 'Cloud servers are usually virtual machines with containers inside. Docker Desktop does the same on Windows and Mac: one small Linux virtual machine, and your containers in it.',
        view: { frame: ['vhw', 'hyp', 'gk0', 'ct0', 'ct2', 'go1'] },
        run: (s) => s.hide(['ga0', 'ga1', 'ga2', 'go0', 'go1', 'go2', 'gk1', 'gk2']).set('gk0', { x: -3.6 }, { dur: 0.6 }).then().move('ct0', [-3.6, 1.64, 0], { dur: 1.3, hop: 0.6 }).then().tag('ct0', 'A container in a virtual machine', 'good'),
      },
    ],
    keep: [['Virtual machine', 'Hypervisor, guest operating system and a kernel of its own.'], ['Container', 'A process with its own view of the system, on the kernel of the host.']],
    check: {
      q: 'Ten containers run on one Linux server. How many Linux kernels are running?',
      options: ['Ten, one in each container', 'Eleven, counting the host', 'One, shared by all of them'],
      answer: 2,
      why: 'Containers share the kernel of the host. Only virtual machines bring their own.',
    },
  },

  architecture: {
    summary: 'The docker command only sends requests. A background program, the daemon, does the work.',
    view: { az: 14, el: 26 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [1, 0, 0], w: 7.4, d: 3.8 });
      k.terminal('cli', { at: [-4.6, 0, 0.6], text: '$ docker ps', w: 2.6 });
      k.daemon('dockerd', { at: [-1.2, 0, 0.3] });
      k.registry('hub', 'Registry', { at: [6.7, 0, -0.3], w: 3 });
      k.image('img', ['base files', 'nginx'], { at: [1.4, 0, 0.2], w: 1.7, d: 1.2, hidden: true });
      k.app('web', { at: [3.6, 0, 0.1], w: 2.4, text: 'web', proc: 'nginx', hidden: true });
      k.wire('api', ['cli', 'right'], ['dockerd', 'left'], { arc: 0, paint: 'slate' });
    },
    steps: [
      {
        title: 'Three parts',
        text: 'Docker Engine is a client and a server. You type in the client, the daemon does the work on the Docker host, and a registry stores images for download.',
        run: (s) => s.tag('cli', 'Client: docker', 'info', { at: 0.3 }).tag('dockerd', 'Daemon: dockerd', 'info', { at: 0.8 }).tag('hub', 'Images to download', 'info', { at: 1.3 }),
      },
      {
        title: 'The client only asks',
        text: 'The docker command turns what you type into an API request and sends it to the daemon. It then prints the answer. The client itself never runs a container.',
        code: sh('$ docker ps\nCONTAINER ID   IMAGE   STATUS   NAMES', 1),
        run: (s) => s.tag(['cli', 'dockerd', 'hub'], '').set('cli', { text: '$ docker ps\nCONTAINER ID\n(none yet)' }, { at: 2.1 }).send(['api'], { label: 'GET /containers/json', at: 0.2, dur: 1 }).pulse('dockerd', { at: 1.1 }).send([['api', 'rev']], { label: 'empty list', color: 'white', at: 1.3, dur: 0.9 }),
      },
      {
        title: 'The daemon fetches images',
        text: 'Ask for a container and the daemon first looks for the image on this host. If it is missing, the daemon downloads it from a registry. Docker Hub is the default one.',
        code: sh('$ docker run -d --name web nginx\nUnable to find image \'nginx:latest\' locally\nlatest: Pulling from library/nginx', 1),
        run: (s) => s.set('cli', { text: '$ docker run -d \\\n  --name web nginx' }).send(['api'], { label: 'create a container', at: 0.2, dur: 0.9 }).then().send(['dockerd', 'hub'], { label: 'nginx, please', dur: 1 }).then().send(['hub', [1.4, 0.9, 0.2]], { label: 'layers', shape: 'box', color: 'blue', dur: 1.1 }).then(-0.2).show(['img1', 'img2'], { from: 'drop', stagger: 0.25 }),
      },
      {
        title: 'The daemon runs the container',
        text: 'From that image the daemon creates and starts the container. It also looks after networks and volumes. Close the terminal and the container keeps running.',
        code: sh('$ docker ps\nCONTAINER ID   IMAGE   STATUS         NAMES\nd2f1c0a9be31   nginx   Up 4 seconds   web'),
        run: (s) => s.send(['img2', 'web'], { shape: 'box', color: 'blue', dur: 0.7 }).then(-0.2).show('web', { from: 'rise' }).then().start('web').tag('web', 'Managed by the daemon', 'good'),
      },
      {
        title: 'Anything can be the client',
        text: 'Because everything goes through one API, Docker Compose, Docker Desktop and your own scripts can all talk to the same daemon. The client can even be on another computer.',
        run: (s) => s.tag('web', '').stream(['api'], { count: 2, at: 0.1 }).tag('cli', 'Or Compose, or a script', 'info').pulse('dockerd', { at: 0.5 }),
      },
    ],
    keep: [['docker', 'The client you type into.'], ['dockerd', 'The daemon that builds images and runs containers.'], ['docker version', 'Shows the version of the client and of the server it talks to.']],
    check: {
      q: 'You run "docker run nginx" and then close your terminal window by mistake after starting it with -d. What happens to the container?',
      options: ['It stops, because the client is gone', 'It keeps running, because the daemon runs it', 'It is deleted'],
      answer: 1,
      why: 'The client only sent a request. The container belongs to the daemon, which is still running.',
    },
  },

  'first-run': {
    summary: 'One docker run command pulls an image, creates a container, starts its process and shows you the output.',
    view: { az: 16, el: 25 },
    scene: (k) => {
      k.host('pc', 'Your computer', { at: [0.6, 0, 0], w: 9, d: 4 });
      k.terminal('cli', { at: [-2.4, 0, 0.5], w: 2.8, h: 1.8, text: '$ docker run \\\n  hello-world' });
      k.registry('hub', 'Docker Hub', { at: [7.3, 0, -0.4], w: 2.9 });
      k.image('img', ['hello-world'], { at: [0.6, 0, 0.1], w: 1.9, d: 1.2, hidden: true });
      k.app('hello', { at: [3.3, 0, 0], w: 2.7, text: 'hello-world', proc: '/hello', hidden: true });
      k.layer('top', '', { in: 'hello', at: [0, 0.42, 0], w: 2.3, d: 1.4, h: 0.08, paint: 'yellow', hidden: true });
    },
    steps: [
      {
        title: 'You ask for an image by name',
        text: 'hello-world is a tiny test image. The daemon checks whether this computer already has it. On a fresh install it does not.',
        code: sh('$ docker run hello-world\nUnable to find image \'hello-world:latest\' locally', 1),
        run: (s) => s.tag('cli', 'Looking for hello-world', 'plain', { at: 0.3 }).then().set('cli', { text: '$ docker run \\\n  hello-world\nUnable to find\nimage locally' }, { at: 1 }).tag('cli', 'Not on this computer', 'warn', { at: 1 }),
      },
      {
        title: 'Pull',
        text: 'The missing image is downloaded from Docker Hub, layer by layer, and stored on your disk. The next run skips this step.',
        code: sh('latest: Pulling from library/hello-world\nPull complete\nStatus: Downloaded newer image for hello-world:latest'),
        run: (s) => s.tag('cli', '').send(['hub', [0.6, 0.4, 0.1]], { shape: 'box', color: 'blue', label: 'pull', dur: 1.4, at: 0.2 }).then(-0.15).show('img1', { from: 'drop' }).then().tag('img1', 'Image', 'info'),
      },
      {
        title: 'Create',
        text: 'Docker makes a container from the image: the image as read-only files, plus a thin writable layer on top that belongs to this container alone.',
        code: sh('$ docker create hello-world', 1),
        run: (s) => s.tag('img1', '').send(['img1', 'hello'], { shape: 'box', color: 'blue', dur: 0.8 }).then(-0.1).show('hello', { from: 'rise' }).then().show('top', { from: 'drop' }).tag('hello', 'Created, not running yet', 'plain'),
      },
      {
        title: 'Start',
        text: 'The container starts the one command that the image names, here a small program called /hello. Whatever it prints is sent to your terminal.',
        code: sh('Hello from Docker!\nThis message shows that your installation appears\nto be working correctly.'),
        run: (s) => s.start('hello').tag('hello', 'Running', 'good').then().send(['hello', 'cli'], { shape: 'sheet', color: 'white', label: 'output', dur: 1.3 }).then().set('cli', { text: 'Hello from Docker!\n\nThis message shows\nthat your install-\nation works.' }),
      },
      {
        title: 'Finish',
        text: 'When the main process ends, the container stops. It is not deleted: it stays in the list as exited, together with its writable layer, until you remove it.',
        code: sh('$ docker ps -a\nIMAGE         STATUS                     NAMES\nhello-world   Exited (0) 3 seconds ago   eager_bell\n$ docker rm eager_bell', 4),
        run: (s) => s.stop('hello').tag('hello', 'Exited (0)', 'plain').set(['hello', 'hello.i', 'hello.p', 'top'], { o: 0.55 }, { at: 0.2 }),
      },
    ],
    keep: [['docker run IMAGE', 'Pull if needed, create a container, start it.'], ['docker ps -a', 'List all containers, stopped ones too.'], ['docker run --rm IMAGE', 'Remove the container as soon as it exits.']],
    check: {
      q: 'You run hello-world a second time. Which step is skipped?',
      options: ['Pulling the image', 'Creating a container', 'Starting the process'],
      answer: 0,
      why: 'The image is already on your disk. Every docker run still creates and starts a new container.',
    },
  },

  'images-and-containers': {
    summary: 'An image is a read-only template. Each container is a running copy with its own thin layer of changes.',
    view: { az: 14, el: 30 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [0, 0, 0], w: 11.4, d: 5.4 });
      k.image('img', ['base system', 'node runtime', 'todo app'], { at: [0, 0, -1.6], w: 3.2, d: 1.3 });
      const xs = [-3.7, 0, 3.7]; const paints = ['red', 'blue', 'green'];
      for (let i = 0; i < 3; i++) {
        k.app(`c${i}`, { at: [xs[i], 0, 1.35], w: 3, d: 1.8, text: ['todo-1', 'todo-2', 'todo-3'][i], proc: 'node', paint: paints[i], hidden: true });
        k.layer(`w${i}`, '', { in: `c${i}`, at: [0, 0.42, 0], w: 2.6, d: 1.35, h: 0.09, paint: 'yellow' });
        k.cube(`d${i}`, { in: `c${i}`, at: [-0.95, 0.52, 0.2], w: 0.36, paint: ['white', 'orange', 'sky'][i], hidden: true });
        k.wire(`l${i}`, ['img3', i === 1 ? 'front' : i ? 'right' : 'left'], [`c${i}`, 'back'], { arc: 0.4, r: 0.035, v: 0, hidden: true });
      }
    },
    steps: [
      {
        title: 'An image is a template',
        text: 'An image holds the files an app needs and the command to start it. It never changes after it is built, and it does nothing by itself.',
        code: sh('$ docker image ls\nIMAGE             ID             DISK USAGE\ntodo-app:latest   5d1f8c2ab9e4   1.87GB'),
        run: (s) => s.pulse(['img1', 'img2', 'img3'], { stagger: 0.2 }).tag('img3', 'Image: read-only', 'info', { at: 0.6 }),
      },
      {
        title: 'Start one container from it',
        text: 'A container is a running instance of the image. It reads its files from the image and gets a thin writable layer, shown in yellow, for anything it changes.',
        code: sh('$ docker run -d --name todo-1 todo-app'),
        run: (s) => s.set('l0', { s: 1 }, { dur: 0.01 }).set('l0', { v: 1 }, { dur: 0.7 }).then(-0.2).show('c0', { from: 'rise' }).then().start('c0').tag('c0', 'Container', 'good'),
      },
      {
        title: 'Start more, in moments',
        text: 'The same image can start as many containers as you like. They share the image files on disk instead of copying them, so each new one costs very little space.',
        code: sh('$ docker run -d --name todo-2 todo-app\n$ docker run -d --name todo-3 todo-app'),
        run: (s) => { s.tag('c0', ''); for (const i of [1, 2]) s.at((i - 1) * 0.5).set(`l${i}`, { s: 1 }, { dur: 0.01 }).set(`l${i}`, { v: 1 }, { dur: 0.6 }).show(`c${i}`, { from: 'rise', at: (i - 1) * 0.5 + 0.4 }).start(`c${i}`, { at: (i - 1) * 0.5 + 1 }); },
      },
      {
        title: 'Changes stay in their own container',
        text: 'A file written in one container lands in that container\'s yellow layer. The other containers and the image never see it.',
        code: sh('$ docker exec todo-1 touch /note.txt\n$ docker exec todo-2 ls /note.txt\nls: cannot access \'/note.txt\': No such file or directory', 1),
        run: (s) => s.show('d0', { from: 'drop' }).then().tag('c0', '/note.txt is only here', 'warn').tag('img3', '').then().tag('c1', 'No such file', 'plain'),
      },
      {
        title: 'Remove a container, keep the image',
        text: 'Deleting a container throws away its writable layer and the note with it. The image is untouched, ready to start a clean container again.',
        code: sh('$ docker rm -f todo-1\n$ docker image ls todo-app\nIMAGE             ID             DISK USAGE\ntodo-app:latest   5d1f8c2ab9e4   1.87GB', 1),
        run: (s) => s.tag(['c0', 'c1'], '').stop('c0', { dur: 0.3 }).then().hide(['c0', 'l0'], { dur: 0.5 }).then().pulse(['img1', 'img2', 'img3']).tag('img3', 'Image: unchanged', 'good'),
      },
    ],
    keep: [['Image', 'Read-only files plus the command to start.'], ['Container', 'A running instance of an image with its own writable layer.'], ['docker rm -f NAME', 'Stop and remove a container.']],
    check: {
      q: 'You start five containers from one 1 GB image. Roughly how much disk space do the image files take?',
      options: ['About 5 GB, one copy for each', 'About 1 GB, shared by all five', 'Nothing until the containers write data'],
      answer: 1,
      why: 'Containers share the read-only layers. Each one adds only what it changes.',
    },
  },

  'docker-desktop': {
    summary: 'Linux containers need a Linux kernel. On Windows and Mac, Docker Desktop runs one for you.',
    view: { az: 16, el: 22 },
    scene: (k) => {
      k.host('win', 'Windows or macOS', { at: [0, 0, 0], w: 10.4, d: 4.6 });
      k.terminal('cli', { at: [-3.7, 0, 0.8], w: 2.6, text: '$ docker run \\\n  -p 8080:80 nginx' });
      k.block('vm', '', { at: [1.8, 0, -0.1], w: 6.2, h: 3, d: 3.4, paint: 'sky', glass: true, hidden: true });
      k.block('kern', 'Linux kernel', { at: [1.8, 0.02, -0.1], w: 5.8, h: 0.5, d: 3, paint: 'yellow', hidden: true });
      k.daemon('dockerd', { at: [-0.1, 0.52, -0.2], s: 0.8, hidden: true });
      k.app('web', { at: [3, 0.52, -0.1], w: 2.7, text: 'nginx', proc: 'nginx', hidden: true });
      k.browser('chrome', { at: [-3.7, 0, 0.8], w: 2.6, sub: 'localhost:8080', text: '\n  Welcome to\n  nginx!', hidden: true });
      k.app('fail', { at: [1.8, 0, 0], w: 2.8, text: 'nginx', hidden: true });
    },
    steps: [
      {
        title: 'The missing kernel',
        text: 'A Linux container shares the kernel of its host. Windows and macOS have a different kernel, so a Linux container cannot run on them directly.',
        run: (s) => s.show('fail', { from: 'drop' }).then().set('fail', { lamp: 'bad' }).tag('fail', 'No Linux kernel here', 'bad'),
      },
      {
        title: 'Docker Desktop adds a small Linux VM',
        text: 'Docker Desktop starts a lightweight virtual machine with a Linux kernel. On Windows this is usually WSL 2. Docker\'s own Docker VMM is another choice you can pick in the settings.',
        code: sh('$ wsl.exe -l -v\n  NAME              STATE     VERSION\n* Ubuntu            Running   2\n  docker-desktop    Running   2', 4),
        run: (s) => s.hide('fail').then().show('kern', { from: 'rise' }).show('vm', { at: 0.7, dur: 0.7 }).then().tag('vm', 'Linux virtual machine', 'info'),
      },
      {
        title: 'The engine lives inside',
        text: 'The daemon and all your containers run in that virtual machine. The docker command runs in your normal Windows or Mac terminal and talks to the daemon inside.',
        code: sh('$ docker run -d -p 8080:80 nginx', 1),
        run: (s) => s.tag('vm', '').show('dockerd', { from: 'drop' }).then().send(['cli', 'dockerd'], { label: 'docker run', dur: 1 }).then().show('web', { from: 'rise' }).then().start('web'),
      },
      {
        title: 'Ports come through to localhost',
        text: 'Docker Desktop forwards published ports out of the virtual machine. You open localhost in your browser as if the container ran directly on your computer.',
        code: sh('$ curl http://localhost:8080\n<title>Welcome to nginx!</title>', 1),
        run: (s) => s.hide('cli', { dur: 0.3 }).show('chrome', { at: 0.3 }).then().stream(['chrome', 'web'], { count: 2, label: 'localhost:8080' }),
      },
      {
        title: 'On a Linux server there is no VM',
        text: 'Linux already has the kernel, so Docker Engine runs right on the machine. Your images and commands stay the same, which is why they move from your laptop to a server without changes.',
        run: (s) => s.hide(['vm', 'chrome'], { dur: 0.5 }).set('win', { color: 'yellow' }, { at: 0.4 }).set('kern', { y: 0.02 }).then().tag('kern', '').set('win', { text: 'Linux server' }, { at: 0.4, dur: 0 }).tag('dockerd', 'Engine directly on Linux', 'good'),
      },
    ],
    keep: [['docker info', 'Shows the server\'s operating system, so you can see the Linux side.'], ['Docker Desktop', 'Docker Engine, the CLI, Compose and a graphical dashboard in one install.']],
    check: {
      q: 'Why does Docker Desktop run a Linux virtual machine on Windows?',
      options: ['To make images smaller', 'Because Linux containers need a Linux kernel to share', 'Because Windows cannot open network ports'],
      answer: 1,
      why: 'Containers do not bring a kernel, so something has to provide a Linux one.',
    },
  },
};
