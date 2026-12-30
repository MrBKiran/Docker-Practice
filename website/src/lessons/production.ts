import { file, sh, type LessonDef } from '../engine/script';

export const lessons: Record<string, LessonDef> = {
  'health-checks': {
    summary: 'A process can run and still be useless. A health check asks the program itself, again and again, whether it works.',
    view: { az: 13, el: 22 },
    scene: (k) => {
      k.host('h', 'Docker host', { at: [0, 0, 0], w: 11.6, d: 4.6 });
      k.daemon('d', { at: [-3.9, 0, -0.2], w: 2.2 });
      k.app('a', { at: [1.4, 0, 0], w: 3.9, d: 2.2, h: 1.9, text: 'web', proc: 'nginx' });
      k.icon('ok', 'check', { at: [1.4, 2.2, 0], paint: 'green', s: 0.8, hidden: true });
      k.icon('no', 'cross', { at: [1.4, 2.2, 0], paint: 'red', s: 0.8, hidden: true });
      k.gauge('g', 'failures', { at: [4.4, 0, 0.6], paint: 'red', h: 1.7, v: 0, hidden: true });
    },
    steps: [
      {
        title: 'Running, but stuck',
        text: 'Docker sees that the process exists and says "Up". But the program may hang in an endless loop and answer nobody.',
        code: sh('$ docker ps\nNAMES   STATUS\nweb     Up 3 hours', 3),
        run: (s) => s.start('a').then().send([[-1.6, 1.2, 1.9], 'a.p'], { blocked: true, color: 'red', dur: 0.9 }).then().tag('a', 'Up, but no answer', 'warn'),
      },
      {
        title: 'Give Docker a question to ask',
        text: 'HEALTHCHECK names a command that Docker runs inside the container. Exit code 0 means healthy, 1 means unhealthy.',
        code: file('Dockerfile', 'FROM nginx\nHEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \\\n  CMD curl -f http://localhost/ || exit 1', 2, 3),
        run: (s) => s.tag('a', '').stream(['d', 'a.p'], { label: 'curl localhost', count: 1, dur: 2.2, color: 'sky' }).show('ok', { from: 'drop', at: 1 }).then().tag('ok', 'healthy', 'good'),
      },
      {
        title: 'Three states',
        text: 'A container begins as starting. The first success makes it healthy. Failures during the start period don\'t count, so slow programs get time to wake up.',
        code: sh('$ docker ps\nNAMES   STATUS\nweb     Up 12 seconds (health: starting)\nweb     Up 40 seconds (healthy)', 3, 4),
        run: (s) => s.hide('ok', { dur: 0.2 }).tag('ok', '').tag('a', 'starting', 'plain').then(0.6).tag('a', '').show('ok', { from: 'drop' }).tag('ok', 'healthy', 'good'),
      },
      {
        title: 'Three misses in a row',
        text: 'One failed check changes nothing. After as many failures in a row as retries says, the container is marked unhealthy.',
        code: sh('$ docker inspect web --format "{{json .State.Health}}"\n{"Status":"unhealthy","FailingStreak":3, ...}', 2),
        run: (s) => s.tag('ok', '').hide('ok').show('g', { from: 'rise' }).set('a.p', { spin: 0, glow: 0 }).then().set('g', { v: 0.33 }, { dur: 0.3 }).then(0.2).set('g', { v: 0.66 }, { dur: 0.3 }).then(0.2).set('g', { v: 1 }, { dur: 0.3 }).then().show('no', { from: 'drop' }).tag('no', 'unhealthy', 'bad'),
      },
      {
        title: 'Who reacts?',
        text: 'Docker Engine on its own only shows the state. It doesn\'t restart an unhealthy container. Compose uses it to wait at startup, and Swarm replaces unhealthy tasks with new ones.',
        run: (s) => s.tag('no', '').tag('d', 'Only reports it', 'info').tag('no', 'Swarm would replace it', 'good'),
      },
    ],
    keep: [['HEALTHCHECK CMD ...', 'Command that tests the program. Exit 0 is healthy.'], ['--start-period', 'Time in which failures don\'t count.'], ['docker inspect NAME', 'Shows the last results under State.Health.']],
    check: {
      q: 'A standalone container turns unhealthy. What does Docker Engine do?',
      options: ['Restarts it', 'Shows the state and does nothing else', 'Deletes it'],
      answer: 1,
      why: 'Restart policies react when a container exits, not to its health. Swarm does replace unhealthy tasks.',
    },
  },

  'logging-drivers': {
    summary: 'Docker collects what your program prints. The logging driver decides where it goes and how much is kept.',
    view: { az: 13, el: 23 },
    scene: (k) => {
      k.host('h', 'Docker host', { at: [-1, 0, 0], w: 10.4, d: 4.8 });
      k.app('a', { at: [-4, 0, 0], w: 3.2, d: 2, text: 'api', proc: 'node' });
      k.block('dr', 'json-file', { at: [-0.7, 0, 0], w: 2, h: 0.9, d: 1.3, paint: 'yellow' });
      k.gauge('g', 'disk', { at: [1.6, 0, 0], paint: 'red', h: 2.1, v: 0.15 });
      k.file('f1', 'log 1', { at: [3, 0, 0.8], w: 0.9, h: 1, hidden: true });
      k.file('f2', 'log 2', { at: [3.2, 0, -0.1], w: 0.9, h: 1, hidden: true });
      k.file('f3', 'log 3', { at: [3.4, 0, -1], w: 0.9, h: 1, hidden: true });
      k.server('sv', 'log server', { at: [6.2, 0, 0], hidden: true });
    },
    steps: [
      {
        title: 'Print, don\'t write files',
        text: 'A container should write its messages to standard output and standard error. Docker picks them up there, and docker logs shows them.',
        code: sh('$ docker logs --tail 20 -f api', 1),
        run: (s) => s.start('a').stream(['a.p', 'dr'], { shape: 'sheet', color: 'white', count: 2, dur: 2, label: 'GET /cart 200' }),
      },
      {
        title: 'The default never cleans up',
        text: 'By default the driver json-file writes everything into one file per container. It has no size limit, so a talkative program can fill the disk.',
        code: sh('$ docker info --format "{{.LoggingDriver}}"\njson-file', 2),
        run: (s) => s.stream(['a.p', 'dr', 'g'], { shape: 'sheet', color: 'white', count: 3, dur: 1.8 }).set('g', { v: 1 }, { dur: 1.8, at: 0 }).then().tag('g', 'Disk full', 'bad'),
      },
      {
        title: 'Rotate the logs',
        text: 'The driver local rotates by itself and stores more compactly. Docker recommends it. With json-file you set the limits yourself. The numbers must be in quotes.',
        code: file('/etc/docker/daemon.json', '{\n  "log-driver": "json-file",\n  "log-opts": { "max-size": "10m", "max-file": "3" }\n}', 2, 3),
        run: (s) => s.tag('g', '').set('g', { v: 0.25, color: 'green' }, { dur: 0.8 }).show(['f1', 'f2', 'f3'], { from: 'pop', stagger: 0.2 }).then().tag('f2', 'Never more than 3 files', 'good'),
      },
      {
        title: 'Send them elsewhere',
        text: 'Other drivers pass the messages to a central place, for example syslog, journald, fluentd, gelf or awslogs. Useful when you have many machines.',
        code: sh('$ docker run -d --log-driver fluentd --log-opt fluentd-address=logs:24224 api', 1),
        run: (s) => s.tag('f2', '').hide(['f1', 'f2', 'f3']).set('dr', { text: 'fluentd', color: 'plum' }, { dur: 0.3 }).show('sv', { from: 'drop' }).then().stream(['a.p', 'dr', 'sv'], { shape: 'sheet', color: 'white', count: 3, dur: 2.4 }).tag('sv', 'For all hosts', 'info'),
      },
      {
        title: 'New containers only',
        text: 'A change in daemon.json needs a restart of Docker and applies to containers created afterwards. Existing ones keep their old setting until you create them again.',
        code: sh('$ sudo systemctl restart docker\n$ docker compose up -d --force-recreate', 1, 2),
        run: (s) => s.tag('sv', '').tag('a', 'Create it again', 'warn').pulse('a').pulse('dr', { at: 0.3 }),
      },
    ],
    keep: [['"log-driver": "local"', 'Rotates by itself, recommended.'], ['max-size, max-file', 'Limits for json-file.'], ['docker logs -f --tail 20', 'Follow the newest lines.']],
    check: {
      q: 'Your server\'s disk is full, and one container prints a lot. What prevents this next time?',
      options: ['A larger image', 'Log rotation with the local driver or max-size', 'docker logs --tail'],
      answer: 1,
      why: 'json-file keeps everything without a limit. --tail only shortens what you see.',
    },
  },

  'daemon-config': {
    summary: 'One JSON file sets the defaults for the Docker daemon and with that for all containers on the machine.',
    view: { az: 13, el: 23 },
    scene: (k) => {
      k.doc('f', 'daemon.json', '{\n  "log-driver": "local",\n  "live-restore": true,\n  "data-root":\n    "/mnt/docker"\n}', { at: [-5.2, 0, 0], w: 3.3, h: 2.5, size: 0.25, paint: 'yellow' });
      k.host('h', 'Docker host', { at: [2, 0, 0.7], w: 9.6, d: 6.2 });
      k.daemon('d', { at: [-0.8, 0, -0.2], w: 2.3 });
      k.app('a', { at: [2.2, 0, 0], w: 2.4, d: 1.8, text: 'web', proc: 'nginx' });
      k.app('b', { at: [5, 0, 0], w: 2.4, d: 1.8, text: 'db', proc: 'postgres', paint: 'green' });
      k.drum('v', '/var/lib/docker', { at: [-0.8, 0, 2.7], w: 1.7, h: 0.5, paint: 'steel' });
    },
    steps: [
      {
        title: 'One file for the daemon',
        text: 'On Linux it is /etc/docker/daemon.json. In Docker Desktop you find the same text under Settings, Docker Engine. If the file doesn\'t exist, create it.',
        code: file('/etc/docker/daemon.json', '{\n  "log-driver": "local",\n  "live-restore": true\n}'),
        run: (s) => s.start(['a', 'b']).send(['f', 'd'], { shape: 'sheet', dur: 1 }).then().tag('d', 'Reads it at start', 'info'),
      },
      {
        title: 'Check before you restart',
        text: 'A missing comma or the same option given twice, in the file and as a flag, keeps the daemon from starting. Let Docker test the file first.',
        code: sh('$ sudo dockerd --validate --config-file=/etc/docker/daemon.json\nconfiguration OK\n$ sudo systemctl restart docker', 1),
        run: (s) => s.tag('d', '').set('f', { hl: 1 }, { dur: 0.1 }).then().set('f', { hl: 4 }, { dur: 1, ease: 'linear' }).then().tag('f', 'configuration OK', 'good'),
      },
      {
        title: 'live-restore',
        text: 'Normally all containers stop when the daemon stops. With live-restore they keep running while you restart it or install a small update. It has no effect on Swarm services.',
        code: file('/etc/docker/daemon.json', '{\n  "live-restore": true\n}', 2),
        run: (s) => s.tag('f', '').set('f', { hl: 2 }, { dur: 0.2 }).set('d', { o: 0.3 }, { dur: 0.4 }).tag('d', 'Restarting', 'warn').then().tag('a', 'Still running', 'good').tag('b', 'Still running', 'good').then(0.8).set('d', { o: 1 }, { dur: 0.4 }).tag('d', ''),
      },
      {
        title: 'Where the data lives',
        text: 'Volumes and other data are kept in /var/lib/docker. data-root moves this to a larger disk. On a fresh Engine 29, images are stored by containerd in its own folder, which has to be moved separately.',
        code: file('/etc/docker/daemon.json', '{\n  "data-root": "/mnt/docker"\n}', 2),
        run: (s) => s.tag(['a', 'b'], '').set('f', { hl: 4 }, { dur: 0.2 }).then().move('v', { x: 1.6 }, { dur: 0.9, hop: 0.5 }).set('v', { text: '/mnt/docker', color: 'green' }, { dur: 0.3 }).then().tag('v', 'On the larger disk', 'good'),
      },
      {
        title: 'If something goes wrong',
        text: 'The daemon writes its own log. Look there when it doesn\'t start or behaves strangely. On Linux with systemd the command is journalctl.',
        code: sh('$ sudo journalctl -u docker.service --since "10 min ago"\n$ docker info', 1),
        run: (s) => s.tag('v', '').set('f', { hl: -1 }, { dur: 0 }).pulse('d').tag('d', 'journalctl -u docker', 'info'),
      },
    ],
    keep: [['/etc/docker/daemon.json', 'Settings of the daemon on Linux.'], ['dockerd --validate', 'Check the file without starting.'], ['"live-restore": true', 'Containers survive a daemon restart.']],
    check: {
      q: 'Docker doesn\'t start after you edited daemon.json. What is the best first step?',
      options: ['Reinstall Docker', 'Run dockerd --validate and read the daemon\'s log', 'Delete /var/lib/docker'],
      answer: 1,
      why: 'It is nearly always a typing error in the file. Deleting the data folder would destroy your volumes.',
    },
  },

  'contexts-and-remote': {
    summary: 'The docker command can control a daemon on another machine. A context stores the address, so switching takes one command.',
    view: { az: 12, el: 36 },
    scene: (k) => {
      k.terminal('t', { at: [-5.4, 0, 0.3], text: '$ docker ps', w: 2.6 });
      k.block('c1', 'default', { at: [-2.4, 0, -1.2], w: 1.9, h: 0.6, d: 0.9, paint: 'steel' });
      k.block('c2', 'production', { at: [-2.4, 0, 1.2], w: 1.9, h: 0.6, d: 0.9, paint: 'red', hidden: true });
      k.host('l', 'Your computer', { at: [2.9, 0, -2.8], w: 5.6, d: 2.6 });
      k.daemon('d1', { at: [1.2, 0, -2.8], w: 1.6 });
      k.app('a1', { at: [3.8, 0, -2.8], w: 2.3, d: 1.5, text: 'test', proc: 'node', paint: 'blue' });
      k.host('r', 'Server', { at: [3.4, 0, 2.2], w: 5.6, d: 2.6 });
      k.daemon('d2', { at: [1.7, 0, 2.2], w: 1.6 });
      k.app('a2', { at: [4.3, 0, 2.2], w: 2.3, d: 1.5, text: 'shop', proc: 'node' });
    },
    steps: [
      {
        title: 'Command and daemon are separate',
        text: 'docker only sends requests. By default they go to the daemon on your own computer. The context called default stands for that.',
        code: sh('$ docker context ls\nNAME        DESCRIPTION                               DOCKER ENDPOINT\ndefault *   Current DOCKER_HOST based configuration   unix:///var/run/docker.sock', 1),
        run: (s) => s.start(['a1', 'a2']).stream(['t', 'c1', 'd1'], { count: 2, dur: 2.2 }).tag('c1', 'In use', 'good'),
      },
      {
        title: 'Add another address',
        text: 'A context for a server holds an SSH address. You need an account on that machine that may use Docker. Nothing has to be opened in the firewall except SSH.',
        code: sh('$ docker context create production --docker host=ssh://deploy@shop.example.com', 1),
        run: (s) => s.show('c2', { from: 'rise' }).then().send(['c2', 'd2'], { color: 'green', dur: 0.9, label: 'ssh' }),
      },
      {
        title: 'Switch over',
        text: 'After use, all commands go to the server. docker ps shows its containers, and docker compose up starts the app there.',
        code: sh('$ docker context use production\n$ docker ps\nNAMES   IMAGE\nshop    me/shop:1.5', 1),
        run: (s) => s.tag('c1', '').tag('c2', 'In use', 'warn').stream(['t', 'c2', 'd2'], { count: 2, dur: 2.2, color: 'red' }),
      },
      {
        title: 'Only for one command',
        text: 'It is easy to forget where you are and delete the wrong thing. For single commands it is safer to stay on default and name the context.',
        code: sh('$ docker context use default\n$ docker --context production logs shop', 2),
        run: (s) => s.tag('c2', '').tag('c1', 'In use', 'good').then().send(['t', 'c2', 'd2'], { color: 'red', dur: 1.4, label: '--context production' }),
      },
      {
        title: 'What stays where',
        text: 'Files for a build are sent to the server. A bind mount, however, refers to folders on the server, not on your computer. So for remote work use images and volumes.',
        run: (s) => s.send(['t', 'd2'], { shape: 'box', color: 'sand', dur: 1, label: 'build context' }).then().tag('c1', '').tag('a2', '-v: folders from here', 'info'),
      },
    ],
    keep: [['docker context create NAME --docker host=ssh://...', 'Store a remote daemon.'], ['docker context use NAME', 'Switch to it.'], ['docker --context NAME ...', 'Use it for one command.']],
    check: {
      q: 'On context production you run "docker run -v ./data:/data app". Which ./data is used?',
      options: ['The one on your computer', 'A folder on the server', 'Both are kept in sync'],
      answer: 1,
      why: 'The daemon does the mounting, and it runs on the server. Your local files are not there.',
    },
  },

  'monitoring': {
    summary: 'Watch use of CPU and memory, follow events, and let Prometheus collect numbers over time.',
    view: { az: 13, el: 23 },
    scene: (k) => {
      k.host('h', 'Docker host', { at: [-1.4, 0, 0], w: 10.4, d: 4.8 });
      k.app('a', { at: [-4.8, 0, 0], w: 2.6, d: 1.9, text: 'web', proc: 'node' });
      k.app('b', { at: [-1.7, 0, 0], w: 2.6, d: 1.9, text: 'db', proc: 'postgres', paint: 'green' });
      k.gauge('ga', 'cpu', { at: [-3.25, 0, 1.4], paint: 'yellow', h: 1.3, v: 0.2, s: 0.85 });
      k.gauge('gb', 'cpu', { at: [-0.1, 0, 1.4], paint: 'yellow', h: 1.3, v: 0.1, s: 0.85 });
      k.daemon('d', { at: [2, 0, -0.3], w: 2 });
      k.app('p', { at: [6, 0, 0], w: 3, d: 2, text: 'prometheus', proc: 'scrape', paint: 'orange', hidden: true });
      k.bar('b1', '', { at: [6, 0, 2.2], w: 2.6, paint: 'orange', hidden: true });
    },
    steps: [
      {
        title: 'Now: docker stats',
        text: 'Shows CPU, memory, network and disk use of every container, live. The first place to look when a machine is slow.',
        code: sh('$ docker stats\nNAME   CPU %   MEM USAGE / LIMIT   MEM %   NET I/O\nweb    84.2%   212MiB / 512MiB     41.4%   12MB / 80MB\ndb     3.1%    96MiB / 1GiB        9.4%    3MB / 9MB', 3),
        run: (s) => s.start(['a', 'b']).set('ga', { v: 0.84 }, { dur: 1 }).set('gb', { v: 0.08 }, { dur: 1 }).then().tag('ga', '84%', 'warn'),
      },
      {
        title: 'What happened: docker events',
        text: 'The daemon reports each start, stop, kill and health change. Filters show only what interests you.',
        code: sh('$ docker events --since 1h --filter event=die\n2026-12-30T10:12:04 container die 4f2a... (exitCode=137, name=web)', 1),
        run: (s) => s.tag('ga', '').stream(['a', 'd'], { count: 1, color: 'red', dur: 1.8, arc: 0.2 }).tag('d', 'Reports every change', 'info'),
      },
      {
        title: 'How much space: docker system df',
        text: 'Images, stopped containers, volumes and the build cache grow over time. This shows what takes the space and how much could be freed.',
        code: sh('$ docker system df\nTYPE            TOTAL   ACTIVE   SIZE     RECLAIMABLE\nImages          14      3        6.1GB    4.8GB (78%)\nContainers      5       2        120MB    96MB (80%)\nLocal Volumes   4       2        1.2GB    300MB (25%)\nBuild Cache     87      0        3.4GB    3.4GB', 1),
        run: (s) => s.tag('d', '').pulse(['a', 'b', 'd'], { stagger: 0.2 }).tag('b', '4.8 GB could be freed', 'info'),
      },
      {
        title: 'Over time: Prometheus',
        text: 'The daemon can offer its own numbers at a web address. Prometheus reads them every few seconds and keeps them, so you can see trends and set alarms. This covers Docker itself, not your app.',
        code: file('/etc/docker/daemon.json', '{\n  "metrics-addr": "127.0.0.1:9323"\n}', 2),
        run: (s) => s.tag('b', '').show('p', { from: 'drop' }).then().start('p').stream(['d', 'p.p'], { count: 2, color: 'orange', dur: 2 }).tag('d', 'Metrics on port 9323', 'info'),
      },
      {
        title: 'Your app needs its own numbers',
        text: 'For requests, errors and response times, your program has to publish metrics too, or a tool such as cAdvisor collects figures per container. Keep the metrics port away from the internet.',
        code: file('prometheus.yml', 'scrape_configs:\n  - job_name: docker\n    static_configs:\n      - targets: ["host.docker.internal:9323"]\n  - job_name: web\n    static_configs:\n      - targets: ["web:3000"]', 4, 7),
        run: (s) => s.tag('d', '').show('b1', { from: 'rise' }).set('b1', { v: 0.8 }, { dur: 1.2, at: 0.3 }).stream(['a.p', 'p.p'], { count: 2, color: 'sky', dur: 2.4, label: 'web:3000' }),
      },
    ],
    keep: [['docker stats', 'Live use of resources.'], ['docker events', 'What the daemon did and saw.'], ['docker system df', 'Used and reclaimable disk space.'], ['"metrics-addr"', 'Numbers of the daemon for Prometheus.']],
    check: {
      q: 'You want to know why a container vanished an hour ago. What helps first?',
      options: ['docker stats', 'docker events --since with a filter on die', 'docker system df'],
      answer: 1,
      why: 'Events show when it ended and with which exit code. stats shows only what runs now.',
    },
  },

  'gpu-access': {
    summary: 'A container sees no graphics card by default. With --gpus you hand one over, for machine learning or rendering.',
    view: { az: 13, el: 23 },
    scene: (k) => {
      k.host('h', 'Host with NVIDIA driver', { at: [0, 0, 0], w: 12, d: 4.8 });
      k.app('a', { at: [-3.4, 0, 0], w: 4, d: 2.2, h: 1.9, text: 'training', proc: 'python' });
      k.chip('g0', 'GPU 0', { at: [2.2, 0, -0.9], w: 1.7 });
      k.chip('g1', 'GPU 1', { at: [4.6, 0, -0.9], w: 1.7 });
      k.block('tk', 'NVIDIA Container Toolkit', { at: [3.4, 0, 1.4], w: 3.8, h: 0.5, d: 0.8, paint: 'green', hidden: true });
      k.wire('w0', ['a', 'right'], ['g0', 'left'], { r: 0.07, paint: 'green', arc: 0.15, v: 0, hidden: true });
      k.wire('w1', ['a', 'right'], ['g1', 'top'], { r: 0.07, paint: 'green', arc: 0.35, v: 0, hidden: true });
    },
    steps: [
      {
        title: 'Not visible by default',
        text: 'A container shares the kernel but gets no access to special devices. A program that looks for a graphics card finds none and calculates on the slow CPU.',
        code: sh('$ docker run --rm pytorch/pytorch python -c "import torch; print(torch.cuda.is_available())"\nFalse', 2),
        run: (s) => s.start('a').send(['a.p', 'g0'], { blocked: true, color: 'red', dur: 0.9 }).then().tag('a', 'No GPU found', 'warn'),
      },
      {
        title: 'What the host needs',
        text: 'The driver is installed on the host, not in the image. On Linux you add the NVIDIA Container Toolkit. On Windows, Docker Desktop supports it through WSL 2 with a current driver.',
        code: sh('$ sudo apt-get install -y nvidia-container-toolkit\n$ sudo nvidia-ctk runtime configure --runtime=docker\n$ sudo systemctl restart docker', 1, 2),
        run: (s) => s.tag('a', '').show('tk', { from: 'rise' }).then().tag('tk', 'On the host', 'info'),
      },
      {
        title: 'Hand them over',
        text: '--gpus all gives the container every card. nvidia-smi shows them from inside, a good first test.',
        code: sh('$ docker run --rm --gpus all ubuntu nvidia-smi', 1),
        run: (s) => s.tag('tk', '').set(['w0', 'w1'], { s: 1 }, { dur: 0.01 }).set(['w0', 'w1'], { v: 1 }, { dur: 0.7 }).set(['g0', 'g1'], { glow: 0.4 }, { at: 0.7, dur: 0.3 }).then().tag('g1', 'Visible inside', 'good'),
      },
      {
        title: 'Only one of them',
        text: 'Name the card by its number or its UUID. That way two jobs can each have their own.',
        code: sh('$ docker run --rm --gpus device=0 my-training\n$ docker run --rm --gpus \'"device=0,2"\' my-training', 1),
        run: (s) => s.tag('g1', '').set('w1', { v: 0 }, { dur: 0.4 }).set('g1', { glow: 0, o: 0.4 }, { dur: 0.4 }).tag('g0', 'device=0', 'good').stream(['a.p', 'g0'], { count: 3, color: 'green', dur: 1.4 }),
      },
      {
        title: 'In Compose',
        text: 'In a Compose file you reserve the device for a service. count says how many, or use device_ids to choose particular ones.',
        code: file('compose.yaml', 'services:\n  training:\n    image: my-training\n    deploy:\n      resources:\n        reservations:\n          devices:\n            - driver: nvidia\n              count: 1\n              capabilities: [gpu]', 8, 9, 10),
        run: (s) => s.tag('g0', '').pulse('a').tag('a', 'One GPU reserved', 'good').stream(['a.p', 'g0'], { count: 2, color: 'green', dur: 1.6 }),
      },
    ],
    keep: [['--gpus all', 'All graphics cards.'], ['--gpus device=0', 'A particular one.'], ['capabilities: [gpu]', 'Needed in a Compose file.']],
    check: {
      q: 'Where is the NVIDIA driver installed?',
      options: ['In the image', 'On the host', 'In a volume'],
      answer: 1,
      why: 'The driver belongs to the kernel, which all containers share. The image holds only libraries such as CUDA.',
    },
  },
};
