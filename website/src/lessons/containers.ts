import { sh, type LessonDef } from '../engine/script';

export const lessons: Record<string, LessonDef> = {
  'container-lifecycle': {
    summary: 'A container is created, started, perhaps paused, stopped and finally removed. Stopping keeps it, removing does not.',
    view: { az: 10, el: 27 },
    scene: (k) => {
      const names = ['Created', 'Running', 'Paused', 'Exited', 'Removed'];
      const paints = ['steel', 'green', 'yellow', 'slate', 'bad'];
      names.forEach((n, i) => k.zone(`z${i}`, n, { at: [-7 + i * 3.5, 0, 0.35], w: 3.3, d: 3.5, paint: paints[i], size: 0.4 }));
      k.image('img', ['nginx image'], { at: [-7, 0, -2.4], w: 2.2, d: 1 });
      k.app('web', { at: [-7, 0.06, -0.1], w: 2.7, d: 1.7, text: 'web', proc: 'nginx', hidden: true });
      k.layer('rw', '', { in: 'web', at: [0, 0.42, 0], w: 2.3, d: 1.25, h: 0.08, paint: 'yellow' });
    },
    steps: [
      {
        title: 'Create',
        text: 'docker create prepares everything: a writable layer, a name, network settings. No process runs yet. docker run does this step and the next one in a single command.',
        code: sh('$ docker create --name web nginx\n$ docker ps -a\nIMAGE   STATUS    NAMES\nnginx   Created   web', 1),
        view: { frame: ['z0', 'z1', 'z2', 'web', 'img1'] },
        run: (s) => s.send(['img1', 'web'], { shape: 'box', color: 'blue', dur: 0.7 }).then(-0.1).show('web', { from: 'rise' }),
      },
      {
        title: 'Start',
        text: 'docker start launches the main process. As long as that process runs, the container is running. The lamp on the corner turns green.',
        code: sh('$ docker start web\n$ docker ps\nIMAGE   STATUS         NAMES\nnginx   Up 2 seconds   web', 1),
        view: { frame: ['z0', 'z1', 'z2', 'web', 'img1'] },
        run: (s) => s.move('web', { x: -3.5 }, { dur: 0.9, hop: 0.5 }).then().start('web'),
      },
      {
        title: 'Pause and unpause',
        text: 'Pausing freezes every process where it stands. Memory stays in use, but nothing gets CPU time until you unpause. It is useful for a moment of quiet, for example during a snapshot.',
        code: sh('$ docker pause web\n$ docker unpause web'),
        view: { frame: ['z0', 'z1', 'z2', 'web', 'img1'] },
        run: (s) => s.move('web', { x: 0 }, { dur: 0.8, hop: 0.5 }).then().set('web', { lamp: 'yellow' }, { dur: 0.2 }).set('web.p', { spin: 0 }, { dur: 0.2 }).tag('web', 'Frozen, still in memory', 'warn').wait(1.8).tag('web', '').move('web', { x: -3.5 }, { dur: 0.8, hop: 0.5 }).then().start('web'),
      },
      {
        title: 'Stop',
        text: 'Stopping ends the main process. The container keeps its name, its settings and the files it wrote, so docker start can bring it back exactly as it was.',
        code: sh('$ docker stop web\n$ docker ps -a\nIMAGE   STATUS                     NAMES\nnginx   Exited (0) 4 seconds ago   web', 1),
        view: { frame: ['z1', 'z2', 'z3', 'z4', 'web'] },
        run: (s) => s.stop('web').then().move('web', { x: 3.5 }, { dur: 1, hop: 0.6 }).then().tag('web', 'Files and settings kept', 'info'),
      },
      {
        title: 'Remove',
        text: 'Removing deletes the container and its writable layer for good. The image stays. A running container has to be stopped first, or removed with -f.',
        code: sh('$ docker rm web\n$ docker rm -f web   # stops it first', 1),
        view: { frame: ['z1', 'z2', 'z3', 'z4'] },
        run: (s) => s.tag('web', '').move('web', { x: 7 }, { dur: 0.9, hop: 0.6 }).then().hide('web', { dur: 0.7 }).then().tag('z4', 'Writable layer deleted', 'bad').pulse('img1'),
      },
    ],
    keep: [['docker ps -a', 'Every container with its state. Without -a you see only running ones.'], ['docker stop / start NAME', 'End or restart the same container. Its files stay.'], ['docker rm NAME', 'Delete a stopped container and what it wrote.']],
    check: {
      q: 'You stop a container, then start it again. What happened to a file the app wrote inside it?',
      options: ['It is still there', 'It is gone, because stopping resets the container', 'It moved into the image'],
      answer: 0,
      why: 'Stopping only ends the process. The writable layer is deleted when you remove the container.',
    },
  },

  'exec-and-attach': {
    summary: 'Run a container in front of you or behind you, and step inside a running one with exec.',
    view: { az: 15, el: 24 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [2.2, 0, 0], w: 6, d: 4 });
      k.terminal('t1', { at: [-3.6, 0, 0.4], w: 3, h: 1.9, text: '$ ' });
      k.app('todo', { at: [2.2, 0, 0], w: 4.4, d: 2.3, h: 1.9, text: 'todo', image: 'todo-app image', hidden: true });
      k.process('main', 'node', { in: 'todo', at: [-0.95, 0.44, -0.2], w: 1.35, sub: 'PID 1' });
      k.process('sh', 'bash', { in: 'todo', at: [0.95, 0.44, -0.2], w: 1.35, sub: 'extra process', paint: 'plum', hidden: true });
      k.wire('line', ['t1', 'right'], ['main', 'top'], { arc: 0.8, paint: 'yellow', v: 0, hidden: true });
      k.wire('line2', ['t1', 'right'], ['sh', 'top'], { arc: 1.1, paint: 'plum', v: 0, hidden: true });
    },
    steps: [
      {
        title: 'In the foreground',
        text: 'Without extra flags, docker run connects your terminal to the main process. You see its output live, and the terminal is busy until the process ends. Ctrl+C sends it a signal to stop.',
        code: sh('$ docker run --name todo todo-app\nUsing sqlite database at /etc/todos/todo.db\nListening on port 3000', 1),
        run: (s) => s.set('t1', { text: '$ docker run \\\n  --name todo todo-app' }).show('todo', { from: 'rise' }).then().run('todo', 'main').set('line', { s: 1 }, { dur: 0.01 }).set('line', { v: 1 }, { dur: 0.6 }).then().set('t1', { text: '$ docker run \\\n  --name todo todo-app\nListening on port\n3000' }).stream([['line', 'rev']], { count: 2, shape: 'sheet', color: 'white', size: 0.12 }).tag('t1', 'Terminal is busy', 'warn'),
      },
      {
        title: 'In the background',
        text: 'With -d the container runs detached. Docker prints its id and gives your terminal straight back. This is how you run anything that should stay up.',
        code: sh('$ docker run -d --name todo todo-app\n8c1f0b4e5d2a...', 1),
        run: (s) => s.tag('t1', '').set('line', { v: 0 }, { dur: 0.5 }).set('t1', { text: '$ docker run -d \\\n  --name todo todo-app\n8c1f0b4e5d2a...\n$ ' }, { at: 0.5 }).then().hide('line', { dur: 0.05 }).tag('t1', 'Yours again', 'good').tag('todo', 'Still running', 'good'),
      },
      {
        title: 'Run one command inside',
        text: 'docker exec starts an extra process in a container that is already running. It sees the same files, network and processes as the app, which makes it the first tool for looking around.',
        code: sh('$ docker exec todo ls -l /etc/todos\n-rw-r--r-- 1 root root 8192 todo.db', 1),
        run: (s) => s.tag(['t1', 'todo'], '').set('t1', { text: '$ docker exec todo \\\n  ls -l /etc/todos' }).set('sh', { text: 'ls' }, { dur: 0 }).send(['t1', 'sh'], { label: 'exec', color: 'plum', dur: 0.8 }).then(-0.1).show('sh').set('sh', { spin: 1 }, { dur: 0.2 }).then().send(['sh', 't1'], { shape: 'sheet', color: 'white', dur: 0.9 }).then().set('t1', { text: '$ docker exec todo \\\n  ls -l /etc/todos\n-rw-r--r-- 1 root\nroot 8192 todo.db' }).hide('sh', { dur: 0.3 }),
      },
      {
        title: 'Open a shell inside',
        text: '-i keeps the input open and -t gives you a terminal, so -it with a shell lets you type inside the container. Small images may have sh but not bash.',
        code: sh('$ docker exec -it todo bash\nroot@8c1f0b4e5d2a:/usr/local/app# ps aux', 1),
        run: (s) => s.set('t1', { text: '$ docker exec -it todo \\\n  bash\nroot@8c1f0b4e5d2a:/usr\n/local/app# ' }).set('sh', { text: 'bash' }, { dur: 0 }).show('sh').set('sh', { spin: 1 }, { dur: 0.3 }).set('line2', { s: 1 }, { dur: 0.01, at: 0.3 }).set('line2', { v: 1 }, { dur: 0.6, at: 0.3 }).then().stream(['line2'], { count: 2, color: 'plum', dur: 1.8 }).tag('sh', 'You are in here', 'info'),
      },
      {
        title: 'Leave without stopping the app',
        text: 'Type exit and only your shell ends. The app is a different process, PID 1, and does not notice. The container stops only when PID 1 ends.',
        code: sh('root@8c1f0b4e5d2a:/usr/local/app# exit\n$ docker ps\nIMAGE      STATUS         NAMES\ntodo-app   Up 6 minutes   todo'),
        run: (s) => s.tag('sh', '').set('line2', { v: 0 }, { dur: 0.4 }).then().hide(['line2', 'sh'], { dur: 0.3 }).set('t1', { text: '$ docker ps\nIMAGE     STATUS\ntodo-app  Up 6 minutes' }).then().pulse('main').tag('main', 'PID 1 keeps the container alive', 'good'),
      },
    ],
    keep: [['docker run -d', 'Start in the background.'], ['docker exec -it NAME sh', 'Open a shell in a running container.'], ['docker attach NAME', 'Reconnect your terminal to PID 1. Ctrl+P then Ctrl+Q leaves it running, if it was started with -it.']],
    check: {
      q: 'You open a shell with docker exec -it and then type exit. What stops?',
      options: ['The whole container', 'Only the shell you opened', 'The Docker daemon'],
      answer: 1,
      why: 'exec starts a second process next to the app. Ending it does not touch PID 1.',
    },
  },

  'publish-ports': {
    summary: 'A container has its own network. Publishing a port opens one door from your machine into it.',
    view: { az: 18, el: 24 },
    scene: (k) => {
      k.host('pc', 'Your computer', { at: [2, 0, 0], w: 8.4, d: 4.6 });
      k.browser('b', { at: [-4.6, 0, 0.3], w: 2.9, h: 1.9, sub: 'localhost:8080', text: '\n Can’t connect', lamp: 'bad' });
      k.wall('edge', '', { at: [-1.9, 0, 0], ry: Math.PI / 2, w: 4.2, h: 1.9, paint: 'slate' });
      k.app('web', { at: [2.6, 0, -0.9], w: 3, text: 'web', proc: 'nginx', pid: 'port 80' });
      k.port('p80', '80', { at: [1.05, 0, -0.9], ry: -Math.PI / 2, s: 0.8, paint: 'white' });
      k.port('p8080', '8080', { at: [-1.9, 0, -0.9], ry: -Math.PI / 2, s: 0.95, hidden: true });
      k.port('p8081', '8081', { at: [-1.9, 0, 1.15], ry: -Math.PI / 2, s: 0.95, hidden: true });
      k.app('web2', { at: [2.6, 0, 1.2], w: 3, text: 'web-2', proc: 'nginx', pid: 'port 80', paint: 'blue', hidden: true });
      k.port('p80b', '80', { at: [1.05, 0, 1.2], ry: -Math.PI / 2, s: 0.8, paint: 'white', hidden: true });
      k.wire('w1', ['p8080', 'centre'], ['p80', 'centre'], { arc: 0, paint: 'yellow', v: 0, hidden: true });
      k.wire('w2', ['p8081', 'centre'], ['p80b', 'centre'], { arc: 0, paint: 'yellow', v: 0, hidden: true });
      k.icon('evil', 'bug', { at: [-3.6, 0, 2.4], paint: 'plum', s: 0.8, hidden: true });
    },
    steps: [
      {
        title: 'Listening, but not reachable',
        text: 'nginx listens on port 80, but that is port 80 of the container\'s own network. Your browser asks your computer for a page, and nothing on your computer is listening.',
        code: sh('$ docker run -d --name web nginx\n$ curl http://localhost:8080\ncurl: (7) Failed to connect to localhost port 8080', 1),
        run: (s) => s.start('web').send(['b', [-1.95, 1.2, 0]], { blocked: true, color: 'yellow', label: 'localhost:8080', dur: 0.9, at: 0.7 }),
      },
      {
        title: 'Publish the port',
        text: '-p 8080:80 opens port 8080 on your computer and forwards it to port 80 in the container. Read it as outside, then inside.',
        code: sh('$ docker rm -f web\n$ docker run -d --name web -p 8080:80 nginx', 2),
        run: (s) => s.show('p8080', { from: 'rise' }).then().set('w1', { s: 1 }, { dur: 0.01 }).set('w1', { v: 1 }, { dur: 0.6 }).then().set(['p8080', 'p80'], { glow: 0.9 }, { dur: 0.3 }).tag('p8080', 'On your computer', 'info').tag('web', 'In the container', 'info'),
      },
      {
        title: 'Traffic flows',
        text: 'Now a request to localhost:8080 passes through the door, reaches nginx on port 80, and the page comes back the same way.',
        code: sh('$ curl http://localhost:8080\n<title>Welcome to nginx!</title>', 1),
        run: (s) => s.tag(['p8080', 'web'], '').send(['b', 'p8080', 'web.p'], { arc: 0.3, dur: 1.4 }).then().send(['web.p', 'p8080', 'b'], { arc: 0.3, color: 'white', shape: 'sheet', dur: 1.2 }).then().set('b', { text: '\n Welcome to nginx!', lamp: 'steel' }).stream(['b', 'p8080', 'web.p'], { arc: 0.3, count: 2 }),
      },
      {
        title: 'A second copy needs another door',
        text: 'Two containers can both use port 80 inside, because each has its own network. On your computer a port can be used only once, so the second copy gets 8081.',
        code: sh('$ docker run -d --name web-2 -p 8081:80 nginx\n$ docker ps --format "table {{.Names}}\\t{{.Ports}}"\nNAMES   PORTS\nweb-2   0.0.0.0:8081->80/tcp, [::]:8081->80/tcp\nweb     0.0.0.0:8080->80/tcp, [::]:8080->80/tcp', 1),
        run: (s) => s.show(['web2', 'p80b'], { from: 'rise' }).start('web2', { at: 0.6 }).then().show('p8081', { from: 'rise' }).then().set('w2', { s: 1 }, { dur: 0.01 }).set('w2', { v: 1 }, { dur: 0.5 }).then().set(['p8081', 'p80b'], { glow: 0.9 }).stream(['b', 'p8080', 'web.p'], { arc: 0.3, count: 2 }).stream(['b', 'p8081', 'web2.p'], { arc: 0.3, count: 2, color: 'sky' }),
      },
      {
        title: 'Decide who may knock',
        text: 'By default a published port accepts connections from other machines on your network too. Put 127.0.0.1 in front to accept them only from your own computer.',
        code: sh('$ docker run -d -p 127.0.0.1:8080:80 nginx', 1),
        run: (s) => s.show('evil').tag('evil', 'Another machine', 'plain').then().send(['evil', [-2, 0.9, -0.9]], { blocked: true, arc: 0.3, color: 'plum', dur: 1 }).set('p8080', { text: 'local' }, { at: 0.3, dur: 0 }).then().tag('p8080', '127.0.0.1 only', 'good'),
      },
    ],
    keep: [['-p 8080:80', 'Port 8080 on the host goes to port 80 in the container.'], ['-p 127.0.0.1:8080:80', 'The same, reachable only from this computer.'], ['docker port NAME', 'Shows which host ports lead into a container.']],
    check: {
      q: 'Your app listens on port 3000 in the container and you want to open it at localhost:5000. Which flag is right?',
      options: ['-p 3000:5000', '-p 5000:3000', '-p 5000'],
      answer: 1,
      why: 'The host port comes first, then the container port.',
    },
  },

  'environment-variables': {
    summary: 'Pass settings in from outside when you create a container, and keep one image for every situation.',
    view: { az: 14, el: 25 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [1, 0, 0], w: 10, d: 4.6 });
      k.image('img', ['base', 'api image'], { at: [-2.4, 0, 0], w: 2.2, d: 1.3 });
      k.app('dev', { at: [1.3, 0, 0], w: 2.9, text: 'api-dev', proc: 'api', paint: 'blue', hidden: true });
      k.app('prod', { at: [4.4, 0, 0], w: 2.9, text: 'api-prod', proc: 'api', paint: 'red', hidden: true });
      k.file('e1', 'LOG=debug', { at: [1.3, 2.7, 0.3], w: 1.4, h: 0.8, hidden: true });
      k.file('e2', 'LOG=error', { at: [4.4, 2.7, 0.3], w: 1.4, h: 0.8, hidden: true });
      k.file('env', 'prod.env', { at: [4.4, 0, 2], w: 1.2, h: 1, paint: 'yellow', hidden: true });
      k.terminal('t', { at: [-5.7, 0, 0.6], w: 2.8, h: 1.8, text: '$ ' });
    },
    steps: [
      {
        title: 'One image, no settings baked in',
        text: 'The image holds the program. Things that differ between your laptop and the server, such as a log level or a database address, stay outside it.',
        run: (s) => s.pulse(['img1', 'img2']).tag('img2', 'The same everywhere', 'info'),
      },
      {
        title: 'Pass a variable with -e',
        text: '-e sets an environment variable when the container is created. The app reads it at start, as it would read any variable of the operating system.',
        code: sh('$ docker run -d --name api-dev -e LOG_LEVEL=debug my-api', 1),
        run: (s) => s.tag('img2', '').set('t', { text: '$ docker run -d \\\n  --name api-dev \\\n  -e LOG_LEVEL=debug \\\n  my-api' }).send(['img2', 'dev'], { shape: 'box', color: 'blue', dur: 0.6 }).then(-0.1).show('dev', { from: 'rise' }).show('e1', { at: 0.6 }).then().move('e1', { y: 0.95, z: -0.5 }, { dur: 0.7 }).set('e1', { s: 0.55 }, { dur: 0.7 }).then().start('dev').tag('dev', 'Logs everything', 'info'),
      },
      {
        title: 'Same image, different behaviour',
        text: 'A second container from the same image gets another value and behaves differently. Nothing was rebuilt.',
        code: sh('$ docker run -d --name api-prod -e LOG_LEVEL=error my-api', 1),
        run: (s) => s.set('t', { text: '$ docker run -d \\\n  --name api-prod \\\n  -e LOG_LEVEL=error \\\n  my-api' }).send(['img2', 'prod'], { shape: 'box', color: 'blue', dur: 0.7 }).then(-0.1).show('prod', { from: 'rise' }).show('e2', { at: 0.7 }).then().move('e2', { y: 0.95, z: -0.5 }, { dur: 0.7 }).set('e2', { s: 0.55 }, { dur: 0.7 }).then().start('prod').tag('prod', 'Logs only errors', 'info'),
      },
      {
        title: 'Many variables in a file',
        text: 'With --env-file Docker reads one NAME=value per line from a file. Keep one file for each situation, and keep files with real values out of Git.',
        code: sh('$ cat prod.env\nLOG_LEVEL=error\nDB_HOST=db.internal\n$ docker run -d --env-file prod.env my-api', 4),
        run: (s) => s.tag(['dev', 'prod'], '').show('env', { from: 'drop' }).then().stream(['env', 'prod'], { shape: 'sheet', color: 'white', count: 2, arc: 0.6, dur: 1.6 }).tag('env', 'NAME=value on each line', 'plain'),
      },
      {
        title: 'Not a safe for passwords',
        text: 'Anyone who can run docker inspect on the container can read its variables. That is fine for a log level. For passwords use secrets, which arrive as files. A later lesson covers them.',
        code: sh('$ docker inspect --format "{{.Config.Env}}" api-prod\n[LOG_LEVEL=error DB_HOST=db.internal PATH=/usr/local/bin...]', 1),
        run: (s) => s.tag('env', '').hide('env').set('t', { text: '$ docker inspect \\\n  api-prod' }).send(['prod', 't'], { shape: 'sheet', color: 'white', dur: 1.4, label: 'all variables' }).then().set('t', { text: '"Env": [\n "LOG_LEVEL=error",\n "DB_HOST=db.internal"\n]' }).tag('t', 'Readable by anyone here', 'warn'),
      },
    ],
    keep: [['-e NAME=value', 'Set one variable.'], ['--env-file FILE', 'Set many from a file.'], ['docker exec NAME printenv', 'See what the container received.']],
    check: {
      q: 'A container is running with LOG_LEVEL=debug and you want LOG_LEVEL=error. What do you do?',
      options: ['Edit the image and rebuild it', 'Create a new container with the new value', 'Run docker exec to export the variable'],
      answer: 1,
      why: 'Variables are fixed when a container is created. Containers are cheap to replace, so you replace it.',
    },
  },

  'logs-and-inspect': {
    summary: 'logs shows what the app says, inspect shows how it is set up, stats and top show what it is doing now.',
    view: { az: 15, el: 23 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [1.6, 0, 0], w: 8.6, d: 4 });
      k.app('web', { at: [0.2, 0, 0], w: 3.4, d: 2, text: 'web', image: 'nginx image', proc: 'nginx', pid: 'PID 1' });
      k.daemon('d', { at: [4.4, 0, -0.4], s: 0.95 });
      k.drum('log', 'log', { at: [4.4, 0, 1.3], w: 0.95, h: 0.75, paint: 'slate', hidden: true });
      k.terminal('t', { at: [-5, 0, 0.5], w: 3.4, h: 2.1, text: '$ ' });
      k.gauge('cpu', 'CPU', { at: [2.6, 0, 1.1], s: 0.85, hidden: true, v: 0.05 });
      k.gauge('mem', 'Memory', { at: [3.5, 0, 1.1], s: 0.85, hidden: true, v: 0.05, paint: 'blue' });
      k.doc('json', 'docker inspect web', '"State": "running",\n"Image": "nginx",\n"IPAddress":\n  "172.17.0.2",\n"Mounts": [],\n"RestartPolicy": "no"', { at: [3.6, 0, 1.4], w: 2.9, h: 2.1, hidden: true });
    },
    steps: [
      {
        title: 'What the app prints is kept',
        text: 'Docker records everything the main process writes to its normal output and its error output. That is why containerised apps log to the screen and not to a file.',
        run: (s) => s.start('web').then().show('log', { from: 'rise' }).stream(['web.p', 'd', 'log'], { shape: 'sheet', color: 'white', count: 3, arc: 0.5, dur: 2.6 }).tag('web', 'stdout and stderr', 'info').tag('log', '', 'plain'),
      },
      {
        title: 'Read it with docker logs',
        text: 'Ask for the last lines with --tail, follow new ones live with -f, and add -t for times. The logs of a stopped container are still there until you remove it.',
        code: sh('$ docker logs --tail 2 -f web\n172.17.0.1 - - "GET / HTTP/1.1" 200\n172.17.0.1 - - "GET /missing HTTP/1.1" 404', 1),
        run: (s) => s.tag('web', '').set('t', { text: '$ docker logs -f web' }).stream(['log', 't'], { shape: 'sheet', color: 'white', count: 3, dur: 2.2 }).then().set('t', { text: '$ docker logs -f web\n"GET /" 200\n"GET /missing" 404' }, { at: 1.6 }),
      },
      {
        title: 'See the setup with inspect',
        text: 'docker inspect prints everything Docker knows about a container as JSON: state, address, mounts, variables, limits. Use --format to pull out one value.',
        code: sh('$ docker inspect --format "{{.State.Status}}" web\nrunning\n$ docker inspect --format "{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}" web\n172.17.0.2', 1, 3),
        run: (s) => s.hide('log').set('t', { text: '$ docker inspect web' }).show('json', { from: 'rise', at: 0.2 }).then().set('json', { hl: 0 }, { dur: 0.1 }).set('json', { hl: 3 }, { dur: 1.4 }),
      },
      {
        title: 'Watch it live with stats and top',
        text: 'docker stats shows CPU, memory, network and disk use as they change. docker top lists the processes in the container.',
        code: sh('$ docker stats --no-stream web\nNAME   CPU %   MEM USAGE / LIMIT\nweb    0.35%   9.1MiB / 7.6GiB\n$ docker top web', 1, 4),
        run: (s) => s.hide('json').set('t', { text: '$ docker stats web\nNAME  CPU %  MEM\nweb   0.35%  9.1MiB' }).show(['cpu', 'mem'], { from: 'rise', at: 0.3, stagger: 0.15 }).then().set('cpu', { v: 0.45 }, { dur: 0.5 }).set('mem', { v: 0.3 }, { dur: 0.6 }).then(0).set('cpu', { v: 0.2 }, { dur: 0.5 }).then(0).set('cpu', { v: 0.62 }, { dur: 0.5 }).then(0).set('cpu', { v: 0.32 }, { dur: 0.5 }),
      },
      {
        title: 'When a container dies at once',
        text: 'Work in this order. docker ps -a tells you it exited and with which code. docker logs usually shows the reason. inspect shows whether it ran out of memory or got the wrong settings.',
        code: sh('$ docker ps -a --filter name=web\nSTATUS                     NAMES\nExited (1) 5 seconds ago   web\n$ docker logs web\nnginx: [emerg] unknown directive "servr"', 1, 4),
        run: (s) => s.hide(['cpu', 'mem']).stop('web', { lamp: 'bad' }).tag('web', 'Exited (1)', 'bad').set('t', { text: '$ docker ps -a\nExited (1)\n$ docker logs web\nunknown directive\n"servr"' }, { at: 0.6 }),
      },
    ],
    keep: [['docker logs -f NAME', 'Follow the output.'], ['docker inspect NAME', 'All settings and state as JSON.'], ['docker stats', 'Live use of CPU and memory for every container.']],
    check: {
      q: 'A container shows "Exited (1)". Where do you look first for the reason?',
      options: ['docker logs', 'docker stats', 'docker pull'],
      answer: 0,
      why: 'The app usually prints an error before it exits, and Docker keeps that output. stats only shows running containers.',
    },
  },

  'stop-signals': {
    summary: 'docker stop politely asks PID 1 to finish and pulls the plug after ten seconds. Your app has to hear the request.',
    view: { az: 14, el: 23 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [0.6, 0, 0], w: 10.6, d: 4 });
      k.daemon('d', { at: [-3.4, 0, 0] });
      k.app('good', { at: [0.4, 0, 0], w: 3.4, d: 2, text: 'api', image: 'CMD ["node", "app.js"]', proc: 'node', pid: 'PID 1' });
      k.app('bad', { at: [4.2, 0, 0], w: 3.4, d: 2, text: 'api', sub: 'started through a shell', paint: 'blue', hidden: true });
      k.process('shell', '/bin/sh', { in: 'bad', at: [-0.75, 0.44, -0.2], w: 1.25, sub: 'PID 1', paint: 'plum' });
      k.process('child', 'node', { in: 'bad', at: [0.75, 0.44, -0.2], w: 1.25, sub: 'PID 7' });
      k.gauge('clock', '10 s', { at: [2.3, 0, 1.4], s: 0.8, v: 1, paint: 'yellow', hidden: true });
      k.icon('init', 'shield', { in: 'bad', at: [-0.75, 1.2, -0.2], paint: 'yellow', s: 0.6, hidden: true });
    },
    steps: [
      {
        title: 'The first process has a special role',
        text: 'The command that starts the container becomes process number 1. The container lives exactly as long as PID 1 does, and signals from Docker go to PID 1.',
        code: sh('$ docker run -d --name api my-api\n$ docker exec api ps\nPID   COMMAND\n  1   node app.js', 4),
        run: (s) => s.start('good').then().tag('good.p', 'PID 1', 'info').pulse('good.p'),
      },
      {
        title: 'docker stop asks first',
        text: 'docker stop sends SIGTERM to PID 1. A well-behaved app finishes open requests, closes its database connection and exits. That usually takes a moment.',
        code: sh('$ docker stop api', 1),
        run: (s) => s.tag('good.p', '').send(['d', 'good.p'], { label: 'SIGTERM', dur: 1 }).then().tag('good', 'Finishing requests', 'info').show('clock').set('clock', { v: 0.82 }, { dur: 1.2 }).then().stop('good').tag('good', 'Exited (0), clean', 'good'),
      },
      {
        title: 'A shell in the way',
        text: 'Written as plain text, CMD node app.js runs through /bin/sh. Now the shell is PID 1 and the shell does not pass signals on. Your app never hears the request.',
        code: sh('# Dockerfile: CMD node app.js\n$ docker exec api ps\nPID   COMMAND\n  1   /bin/sh -c node app.js\n  7   node app.js', 4),
        run: (s) => s.tag('good', '').set('clock', { v: 1 }, { dur: 0.2 }).show('bad', { from: 'rise' }).then().run('bad', ['shell', 'child']).then().send(['d', 'shell'], { label: 'SIGTERM', blocked: true, dur: 1.1 }).then().tag('shell', 'Not passed on', 'warn'),
      },
      {
        title: 'After ten seconds, the plug',
        text: 'If PID 1 is still there after the grace period, Docker sends SIGKILL. Nothing can catch it. The process is gone in the middle of whatever it was doing, and the exit code is 137.',
        code: sh('$ docker stop api        # waits 10 seconds, then kills\n$ docker ps -a\nSTATUS                       NAMES\nExited (137) 2 seconds ago   api', 4),
        run: (s) => s.tag('shell', '').set('clock', { v: 0 }, { dur: 2.2, ease: 'linear' }).then().send(['d', 'bad'], { label: 'SIGKILL', color: 'bad', dur: 0.6, tone: 'bad' }).then(-0.1).halt('bad', ['shell', 'child'], { lamp: 'bad', dur: 0.15 }).tag('bad', 'Exited (137)', 'bad'),
      },
      {
        title: 'Two ways to do it right',
        text: 'Write the command as a list, so your app itself is PID 1. If the app cannot handle that role, --init puts a tiny helper in front that forwards signals and tidies up finished child processes.',
        code: sh('# Dockerfile: CMD ["node", "app.js"]\n$ docker run -d --init --name api my-api\n$ docker stop --timeout 30 api   # allow a longer goodbye', 1, 2),
        run: (s) => s.tag('bad', '').hide('clock').set('shell', { text: 'init', color: 'yellow' }, { dur: 0.4 }).show('init', { at: 0.3 }).run('bad', ['shell', 'child'], { at: 0.5 }).then().send(['d', 'shell', 'child'], { label: 'SIGTERM', dur: 1.6, arc: 0.6 }).then().tag('child', 'Hears it', 'good'),
      },
    ],
    keep: [['CMD ["node", "app.js"]', 'The list form makes your program PID 1.'], ['docker run --init', 'Adds a small init process as PID 1.'], ['docker stop -t 30 NAME', 'Wait 30 seconds before killing.']],
    check: {
      q: 'docker stop always takes ten seconds for your app. What is the likely cause?',
      options: ['The image is too large', 'PID 1 does not react to SIGTERM', 'The container has no published port'],
      answer: 1,
      why: 'Ten seconds is the grace period before SIGKILL. Something never answered the polite request.',
    },
  },

  'restart-policies': {
    summary: 'A restart policy tells the daemon what to do when a container ends or the machine reboots.',
    view: { az: 14, el: 26 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [0, 0, 0], w: 12.6, d: 5 });
      k.block('ped', '', { at: [0, 0, -1.5], w: 2.4, h: 1.5, d: 1.5, paint: 'slate' });
      k.daemon('d', { at: [0, 1.5, -1.5] });
      const p: [string, string, string][] = [['no', 'no', 'slate'], ['fail', 'on-failure', 'orange'], ['always', 'always', 'red'], ['unless', 'unless-stopped', 'blue']];
      p.forEach(([id, text, paint], i) => k.app(id, { at: [-4.6 + i * 3.07, 0, 0.9], w: 2.7, d: 1.8, text, proc: 'app', paint }));
    },
    steps: [
      {
        title: 'Four policies',
        text: 'The policy belongs to the container and is set when you create it. All four containers here run the same app. Only the label differs.',
        code: sh('$ docker run -d --restart no my-app\n$ docker run -d --restart on-failure:5 my-app\n$ docker run -d --restart always my-app\n$ docker run -d --restart unless-stopped my-app'),
        run: (s) => s.start(['no', 'fail', 'always', 'unless'], { stagger: 0.15 }).tag('no', 'The default', 'plain', { at: 0.6 }),
      },
      {
        title: 'The app crashes',
        text: 'An error ends the process with a code other than 0. The daemon notices and restarts three of them. Only "no" stays down.',
        code: sh('$ docker inspect --format "{{.RestartCount}}" CONTAINER\n1'),
        run: (s) => s.tag('no', '').stop(['no', 'fail', 'always', 'unless'], { lamp: 'bad' }).then(0.4).send(['d', 'fail'], { dur: 0.7, label: 'restart' }).send(['d', 'always'], { dur: 0.7 }).send(['d', 'unless'], { dur: 0.7 }).then().start(['fail', 'always', 'unless']).tag('no', 'Stays down', 'bad'),
      },
      {
        title: 'The app finishes normally',
        text: 'If the process ends with code 0, on-failure sees nothing to repair and leaves it. always and unless-stopped start it again regardless.',
        run: (s) => s.stop(['fail', 'always', 'unless']).then(0.4).send(['d', 'always'], { dur: 0.7, label: 'restart' }).send(['d', 'unless'], { dur: 0.7 }).then().start(['always', 'unless']).tag('fail', 'Exited (0), leaves it', 'plain'),
      },
      {
        title: 'You stop it yourself',
        text: 'docker stop is respected at once by every policy. The daemon does not fight you by starting the container again.',
        code: sh('$ docker stop always-app unless-app', 1),
        run: (s) => s.tag(['no', 'fail'], '').stop(['always', 'unless']).then().tag('always', 'Stopped by you', 'plain').tag('unless', 'Stopped by you', 'plain'),
      },
      {
        title: 'The machine reboots',
        text: 'Now the two differ. After the daemon restarts, always comes back even though you stopped it. unless-stopped remembers your decision and stays down. That makes it the better choice for most services.',
        code: sh('$ docker update --restart unless-stopped web   # change it later', 1),
        run: (s) => s.tag(['always', 'unless'], '').set('d', { s: 0 }, { dur: 0.4 }).then(0.4).show('d', { from: 'drop' }).tag('d', 'Daemon started', 'info').then().send(['d', 'always'], { dur: 0.7, label: 'restart' }).then().start('always').tag('always', 'Back again', 'warn').tag('unless', 'Stays stopped', 'good').tag('d', ''),
      },
    ],
    keep: [['--restart unless-stopped', 'Restart after crashes and reboots, but respect docker stop.'], ['--restart on-failure:5', 'Restart only after errors, five times at most.'], ['docker update --restart ...', 'Change the policy of an existing container.']],
    check: {
      q: 'A job should run once and end. It should try again if it crashes. Which policy fits?',
      options: ['always', 'on-failure', 'no'],
      answer: 1,
      why: 'on-failure restarts after an error and leaves a clean exit alone. always would run the finished job again and again.',
    },
  },

  'clean-up': {
    summary: 'Docker never deletes things on its own. Prune removes what is no longer in use, and you choose how far it goes.',
    view: { az: 13, el: 30 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [0, 0, 0], w: 13, d: 5.4 });
      k.app('web', { at: [-4.6, 0, -1.2], w: 2.6, d: 1.6, text: 'web', proc: 'nginx' });
      k.app('old1', { at: [-4.6, 0, 1.4], w: 2.6, d: 1.6, text: 'old-test', paint: 'slate' });
      k.app('old2', { at: [-1.8, 0, 1.4], w: 2.6, d: 1.6, text: 'tmp', paint: 'slate' });
      k.image('used', ['nginx image'], { at: [-1.5, 0, -1.2], w: 2, d: 1.2 });
      k.image('dang', ['<none>'], { at: [1.1, 0, -1.2], w: 1.9, d: 1.2, paint: 'steel' });
      k.image('spare', ['redis image'], { at: [3.5, 0, -1.2], w: 2, d: 1.2, paint: 'teal' });
      k.bridge('net', 'old-net', { at: [1.1, 0, 1.5], w: 1.9, d: 0.8 });
      k.drum('anon', 'anonymous', { at: [3.2, 0, 1.5], w: 1.3, h: 1, paint: 'steel' });
      k.drum('data', 'db-data', { at: [5.2, 0, 1.5], w: 1.4, h: 1.05 });
      k.gauge('disk', 'Disk', { at: [5.6, 0, -1.2], v: 0.92, paint: 'bad' });
    },
    steps: [
      {
        title: 'Things pile up',
        text: 'Stopped containers, images you no longer use, networks and build cache all stay on disk until you ask for their removal. docker system df shows how much space they take.',
        code: sh('$ docker system df\nTYPE            TOTAL   ACTIVE   SIZE      RECLAIMABLE\nImages          3       1        1.4GB     1.2GB (85%)\nContainers      3       1        220MB     180MB (81%)\nLocal Volumes   2       0        610MB     610MB (100%)\nBuild Cache     48      0        2.1GB     2.1GB', 1),
        run: (s) => s.start('web').then().tag('old2', 'Stopped', 'plain').tag('dang1', 'Dangling: no name left', 'plain').tag('disk', '92%', 'bad'),
      },
      {
        title: 'Remove stopped containers',
        text: 'container prune deletes every stopped container with its writable layer. Running ones are never touched.',
        code: sh('$ docker container prune\nWARNING! This will remove all stopped containers.\nAre you sure you want to continue? [y/N] y', 1),
        run: (s) => s.tag(['old2', 'dang1', 'disk'], '').hide(['old1', 'old2'], { stagger: 0.25 }).set('disk', { v: 0.8 }).then().tag('web', 'Untouched', 'good'),
      },
      {
        title: 'Clean up in one go',
        text: 'system prune removes stopped containers, unused networks, dangling images and unused build cache together. A dangling image has lost its name, usually to a newer build.',
        code: sh('$ docker system prune', 1),
        run: (s) => s.tag('web', '').hide(['dang1', 'net'], { stagger: 0.25 }).set('disk', { v: 0.5, color: 'yellow' }, { dur: 0.8 }).then().tag('spare1', 'Kept: it has a name', 'info'),
      },
      {
        title: 'Go further with -a',
        text: 'With -a, every image that no container uses is removed too, named or not. You can always pull or build it again, but that takes time.',
        code: sh('$ docker system prune -a', 1),
        run: (s) => s.tag('spare1', '').hide('spare1').set('disk', { v: 0.34, color: 'green' }, { dur: 0.7 }).then().tag('used1', 'In use, so it stays', 'good'),
      },
      {
        title: 'Volumes are protected',
        text: 'Volumes hold data that exists nowhere else, so nothing above deletes them. volume prune removes only anonymous ones. Named volumes go only if you add --all.',
        code: sh('$ docker volume prune          # anonymous volumes only\n$ docker volume prune --all    # named ones too, be careful', 1),
        run: (s) => s.tag('used1', '').hide('anon').set('disk', { v: 0.26 }).then().pulse('data').tag('data', 'Your data is safe', 'good'),
      },
    ],
    keep: [['docker system df', 'What is using the disk.'], ['docker system prune', 'Remove what is unused, except volumes and named images.'], ['docker volume prune --all', 'Also deletes unused named volumes and the data in them.']],
    check: {
      q: 'You run docker system prune -a. Your stopped database container used the volume db-data. What is left?',
      options: ['Everything is gone', 'The volume with your data', 'The container, but not its data'],
      answer: 1,
      why: 'The container and its image are removed. A named volume is left alone.',
    },
  },
};
