import { file, sh, type LessonDef } from '../engine/script';

export const lessons: Record<string, LessonDef> = {
  'buildkit-graph': {
    summary: 'BuildKit turns your Dockerfile into a graph of steps. It runs independent steps at the same time and skips the ones nobody needs.',
    view: { az: 14, el: 42 },
    scene: (k) => {
      const n = (id: string, t: string, x: number, z: number, p: string) => k.block(id, t, { at: [x, 0, z], w: 2.1, h: 0.75, d: 1.1, paint: p, hidden: true });
      n('u1', 'FROM node', -5, -2.3, 'sky'); n('u2', 'npm build', -1.8, -2.3, 'sky');
      n('a1', 'FROM golang', -5, 0, 'teal'); n('a2', 'go build', -1.8, 0, 'teal');
      n('t2', 'go test', -1.8, 2.3, 'plum');
      n('f1', 'FROM alpine', 1.6, 1.5, 'blue'); n('f2', 'COPY ui, api', 1.6, -1.1, 'blue');
      n('img', 'image', 4.9, -1.1, 'yellow');
      const w = (id: string, a: string, b: string) => k.wire(id, [a, 'right'], [b, 'left'], { r: 0.045, arrow: true, arc: 0.02, v: 0, hidden: true });
      w('w1', 'u1', 'u2'); w('w2', 'a1', 'a2'); w('w3', 'a1', 't2'); w('w4', 'u2', 'f2'); w('w5', 'a2', 'f2');
      k.wire('w6', ['f1', 'back'], ['f2', 'front'], { r: 0.045, arrow: true, arc: 0.02, v: 0, hidden: true });
      w('w7', 'f2', 'img');
    },
    steps: [
      {
        title: 'A list becomes a graph',
        text: 'You write a Dockerfile from top to bottom. BuildKit first translates it into a map of steps with arrows: which step needs the result of which other step.',
        code: file('Dockerfile', 'FROM node:24 AS ui\nCOPY ui .\nRUN npm ci && npm run build\n\nFROM golang:1.26 AS api\nCOPY api .\nRUN go build -o /server\n\nFROM golang:1.26 AS test\nCOPY api .\nRUN go test ./...\n\nFROM alpine\nCOPY --from=ui /dist /dist\nCOPY --from=api /server /server', 1, 5, 9, 13),
        run: (s) => s.show(['u1', 'a1', 'u2', 'a2', 't2', 'f1', 'f2', 'img'], { from: 'rise', stagger: 0.1 }).then().set(['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'], { s: 1 }, { dur: 0.01 }).set(['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'], { v: 1 }, { dur: 0.6 }),
      },
      {
        title: 'What does the result need?',
        text: 'BuildKit starts at the end and walks backwards. The final image needs ui and api. Nothing asks for the test stage, so it is left out.',
        code: sh('$ docker build -t shop .', 1),
        run: (s) => s.set('img', { glow: 0.4 }).then(0).set(['f2'], { glow: 0.4 }).then(0).set(['u2', 'a2', 'f1'], { glow: 0.4 }).then(0).set(['u1', 'a1'], { glow: 0.4 }).set(['t2', 'w3'], { o: 0.25 }, { dur: 0.5 }).tag('t2', 'Skipped', 'warn'),
      },
      {
        title: 'Independent steps run together',
        text: 'ui and api do not depend on each other. BuildKit works on both at the same time, so the build takes as long as the slower one, not as long as both.',
        run: (s) => s.tag('t2', '').set(['u1', 'a1', 'u2', 'a2', 'f1', 'f2', 'img'], { glow: 0 }, { dur: 0.1 }).then().set(['u1', 'a1', 'f1'], { color: 'green' }, { dur: 0.5 }).tag('u1', 'At the same time', 'info').then(0.1).send(['u1', 'u2'], { dur: 0.5 }).send(['a1', 'a2'], { dur: 0.5 }).then().set(['u2', 'a2'], { color: 'green' }, { dur: 0.7 }).then().send(['u2', 'f2'], { dur: 0.5 }).send(['a2', 'f2'], { dur: 0.5 }).then().set('f2', { color: 'green' }, { dur: 0.4 }).then().set('img', { color: 'green' }, { dur: 0.4 }),
      },
      {
        title: 'Only what changed',
        text: 'Each step is identified by its inputs. If you edit a file in api, only the steps that follow from it run again. The ui side is taken from the cache.',
        code: sh('$ docker build -t shop .\n => CACHED [ui 3/3] RUN npm ci && npm run build\n => [api 3/3] RUN go build -o /server        4.1s\n => [stage-3 3/3] COPY --from=api /server    0.1s', 3, 4),
        run: (s) => s.tag('u1', '').set(['a2', 'f2', 'img'], { color: 'orange' }, { dur: 0.3 }).tag('a2', 'Input changed', 'warn').tag('u2', 'CACHED', 'good').then(0.4).set('a2', { color: 'green' }, { dur: 0.5 }).then().set('f2', { color: 'green' }, { dur: 0.4 }).then().set('img', { color: 'green' }, { dur: 0.4 }),
      },
      {
        title: 'Ask for the skipped part',
        text: 'To run the tests, name their stage as the target. Now that stage is the end point, and everything else is left out.',
        code: sh('$ docker build --target test .\n$ docker buildx history ls     # earlier builds with their steps', 1),
        run: (s) => s.tag(['a2', 'u2'], '').set(['t2', 'w3'], { o: 1 }, { dur: 0.4 }).set(['u1', 'u2', 'a2', 'f1', 'f2', 'img', 'w1', 'w2', 'w4', 'w5', 'w6', 'w7'], { o: 0.2 }, { dur: 0.5 }).then().send(['a1', 't2'], { dur: 0.6 }).then().set('t2', { color: 'green' }, { dur: 0.5 }).tag('t2', 'Tests ran', 'good'),
      },
    ],
    keep: [['docker build --target STAGE', 'Build up to this stage only.'], ['docker build --progress=plain', 'See the full output of every step.'], ['docker buildx history ls', 'List recent builds.']],
    check: {
      q: 'Your test stage is not used by the final stage. Does "docker build ." run the tests?',
      options: ['Yes, every stage runs', 'No, BuildKit skips stages the target does not need', 'Only the first time'],
      answer: 1,
      why: 'Use --target test in your pipeline, or copy something from the test stage into the final one.',
    },
  },

  'builders-and-drivers': {
    summary: 'A builder is a place where BuildKit runs. The driver decides where: in Docker itself, in a container, in a cluster or on a remote machine.',
    view: { az: 12, el: 24 },
    scene: (k) => {
      k.terminal('t', { at: [-6, 0, 0.4], text: '$ docker\n  buildx', w: 2 });
      k.host('pc', 'Your computer', { at: [-0.8, 0, 0], w: 7.8, d: 4.8 });
      k.daemon('d', { at: [-3, 0, -0.2], w: 2.2 });
      k.block('bk', 'BuildKit', { in: 'd', at: [0, 1.75, 0], w: 1.7, h: 0.6, d: 0.9, paint: 'orange' });
      k.app('bc', { at: [1.2, 0, -0.2], w: 3.2, d: 2, text: 'my-builder', proc: 'BuildKit', paint: 'orange', hidden: true });
      k.server('rm', 'remote', { at: [5.2, 0, -1.2], hidden: true });
      k.server('ku', 'kubernetes', { at: [7.2, 0, -1.2], hidden: true });
      k.block('cl', 'Build Cloud', { at: [6.2, 0, 1.4], w: 2.4, h: 0.8, d: 1, paint: 'sky', hidden: true });
      k.block('im', 'shop:latest', { at: [-3, 0, 1.75], w: 1.8, h: 0.5, d: 0.8, paint: 'blue', hidden: true });
      k.block('im2', 'shop:latest', { at: [1.2, 0, 1.75], w: 1.8, h: 0.5, d: 0.8, paint: 'blue', hidden: true });
    },
    steps: [
      {
        title: 'The default builder',
        text: 'Docker Engine has BuildKit built in. This is the docker driver: nothing to set up, and finished images appear in your local image store straight away.',
        code: sh('$ docker buildx ls\nNAME/NODE     DRIVER/ENDPOINT   STATUS    PLATFORMS\ndefault*      docker\n \\_ default    \\_ default       running   linux/amd64, linux/arm64 (emulated)', 1),
        run: (s) => s.send(['t', 'd', 'bk'], { shape: 'sheet', dur: 1 }).then().set('bk', { glow: 0.4 }).show('im', { from: 'drop' }).tag('im', 'Loaded for docker run', 'good'),
      },
      {
        title: 'A builder in a container',
        text: 'The docker-container driver starts BuildKit in a container of its own. You can choose its version and its settings, and it supports more ways to export images and cache.',
        code: sh('$ docker buildx create --name my-builder \\\n    --driver docker-container --bootstrap --use', 1, 2),
        run: (s) => s.tag('im', '').set('bk', { glow: 0 }).show('bc', { from: 'drop' }).then().start('bc').tag('bc', 'docker-container', 'info'),
      },
      {
        title: 'Where is my image?',
        text: 'With this driver the result stays in the builder\'s cache. Say where it should go: --load brings it into your local image store, --push sends it to a registry.',
        code: sh('$ docker buildx build -t shop --load .', 1),
        run: (s) => s.tag('bc', 'Only in its cache', 'warn').send(['t', 'bc'], { shape: 'sheet', dur: 1, arc: 0.45 }).then().show('im2', { from: 'pop' }).then(0.3).move('im2', [-1, 0, 1.75], { dur: 0.7 }).then().tag('im2', '--load', 'good').tag('bc', ''),
      },
      {
        title: 'Builders elsewhere',
        text: 'The remote driver talks to a BuildKit that you run on another machine. The kubernetes driver starts builders in a cluster. The cloud driver uses Docker Build Cloud.',
        code: sh('$ docker buildx create --name big --driver remote tcp://build-server:1234\n$ docker buildx create --name k8s --driver kubernetes', 1, 2),
        run: (s) => s.tag('im2', '').show(['rm', 'ku', 'cl'], { from: 'drop', stagger: 0.25 }).then().send(['t', 'rm'], { shape: 'sheet', dur: 1.2, arc: 0.45 }).tag('rm', 'More power', 'info'),
      },
      {
        title: 'Switch between them',
        text: 'One builder is the current one, marked with a star. Switch with use, or pick one for a single build. Remove builders you no longer need, because each keeps its own cache.',
        code: sh('$ docker buildx use default\n$ docker buildx build --builder big .\n$ docker buildx rm my-builder', 1, 2, 3),
        run: (s) => s.tag('rm', '').set('bk', { glow: 0.4 }).tag('d', 'Current builder', 'good').stop('bc').then().hide('bc'),
      },
    ],
    keep: [['docker buildx ls', 'List the builders. The star marks the current one.'], ['--load', 'Bring the image into your local store.'], ['--push', 'Send the image to a registry.']],
    check: {
      q: 'You built with a docker-container builder, but docker run cannot find the image. Why?',
      options: ['The build failed silently', 'The result was not loaded or pushed', 'The image needs a new tag'],
      answer: 1,
      why: 'This driver keeps results in its own cache. Add --load or --push.',
    },
  },

  'build-mounts': {
    summary: 'Mounts lend files to a single RUN step: a package cache that survives between builds, or sources that never become a layer.',
    view: { az: 13, el: 23 },
    scene: (k) => {
      k.host('b', 'Builder', { at: [0, 0, 0], w: 12, d: 4.8 });
      k.image('l', ['FROM golang', 'COPY go.mod', ''], { at: [2.8, 0, 0], w: 4.2, d: 2.1 });
      k.process('p', 'RUN go build', { at: [2.8, 1.5, 0], w: 2, h: 0.7 });
      k.drum('c', 'cache', { at: [-4.4, 0, 0.9], w: 1.7, h: 1.1, paint: 'yellow', hidden: true });
      k.folder('src', 'source code', { at: [-1.7, 0, 1.4], w: 1.6, hidden: true });
      k.registry('net', 'Packages', { at: [-3.4, 0, -1.5], w: 2.2, s: 0.85 });
      k.bar('bar', 'Build time', { at: [2.8, 0, 2.1], w: 3.6 });
      k.wire('wc', ['c', 'top'], ['p', 'left'], { arc: 0.3, r: 0.07, paint: 'yellow', v: 0, hidden: true });
      k.wire('ws', ['src', 'top'], ['p', 'front'], { arc: 0.3, r: 0.07, paint: 'sand', v: 0, hidden: true });
    },
    steps: [
      {
        title: 'The problem: all or nothing',
        text: 'Layer caching is strict. If one line in go.mod changes, the whole download step runs again and fetches every package from the internet.',
        code: file('Dockerfile', 'FROM golang:1.26\nWORKDIR /src\nCOPY . .\nRUN go build -o /server', 4),
        run: (s) => s.set('l3', { text: '' }).set('p', { spin: 1, glow: 0.3 }).send(['net', 'p'], { shape: 'box', color: 'sky', dur: 0.8 }).send(['net', 'p'], { shape: 'box', color: 'sky', dur: 0.8, at: 0.3 }).send(['net', 'p'], { shape: 'box', color: 'sky', dur: 0.8, at: 0.6 }).set('bar', { v: 0.95 }, { dur: 1.5, at: 0 }).then().tag('bar', 'Everything again', 'bad'),
      },
      {
        title: 'Cache mount',
        text: 'A cache mount is a folder that belongs to the builder, not to the image. It is attached while the step runs, and it is still full at the next build.',
        code: file('Dockerfile', 'RUN --mount=type=cache,target=/go/pkg/mod \\\n    --mount=type=cache,target=/root/.cache/go-build \\\n    go build -o /server', 1, 2),
        run: (s) => s.tag('bar', '').set('bar', { v: 0 }, { dur: 0.3 }).show('c', { from: 'rise' }).set('wc', { s: 1 }, { dur: 0.01 }).set('wc', { v: 1 }, { dur: 0.6 }).then().send(['net', 'p'], { shape: 'box', color: 'sky', dur: 0.7 }).then(0).send(['p', 'c'], { shape: 'box', color: 'sky', dur: 0.7 }).then().tag('c', 'Kept by the builder', 'info'),
      },
      {
        title: 'The next build is quick',
        text: 'Even when the step has to run again, only new packages are downloaded. Everything else is already in the folder.',
        code: file('Dockerfile', '# The same idea for other tools\nRUN --mount=type=cache,target=/root/.npm        npm ci\nRUN --mount=type=cache,target=/root/.cache/pip  pip install -r requirements.txt', 2, 3),
        run: (s) => s.tag('c', '').stream(['c', 'p'], { shape: 'box', color: 'sky', count: 3, dur: 1.4 }).set('bar', { v: 0.22 }, { dur: 0.8 }).then().tag('bar', 'Much shorter', 'good'),
      },
      {
        title: 'Bind mount',
        text: 'A bind mount shows files from your build context to one step without copying them into a layer. Good for sources that you only need to compile. It is read-only unless you ask for more.',
        code: file('Dockerfile', 'FROM golang:1.26\nWORKDIR /src\nRUN --mount=type=bind,target=. go build -o /server', 3),
        run: (s) => s.tag('bar', '').show('src', { from: 'rise' }).set('ws', { s: 1 }, { dur: 0.01 }).set('ws', { v: 1 }, { dur: 0.6 }).then().stream(['src', 'p'], { shape: 'sheet', color: 'sand', count: 2, dur: 1.6 }).tag('src', 'Lent, not copied', 'info'),
      },
      {
        title: 'What ends up in the image',
        text: 'When the step is over the mounts are gone. The layer holds only what the command wrote elsewhere, here the file /server. So write results outside the mounted folders.',
        run: (s) => s.tag('src', '').set(['wc', 'ws'], { v: 0 }, { dur: 0.5 }).set('p', { spin: 0, glow: 0 }).then().move('p', { y: 0.95 }, { dur: 0.4 }).set('p', { s: 0 }, { dur: 0.4 }).set('l3', { text: '/server', color: 'green' }, { dur: 0.4 }).then().tag('l3', 'Only the result', 'good'),
      },
    ],
    keep: [['RUN --mount=type=cache,target=PATH', 'Folder that stays between builds.'], ['RUN --mount=type=bind,target=PATH', 'Use files of the context without a layer.'], ['docker builder prune', 'Clean up the build cache.']],
    check: {
      q: 'You download packages into a cache mount. Are they in the final image?',
      options: ['Yes, like every file', 'No, a cache mount never becomes part of a layer', 'Only with --load'],
      answer: 1,
      why: 'Files your program needs at run time must be written outside the mount.',
    },
  },

  'build-secrets': {
    summary: 'Passwords passed as ARG or ENV stay in the image. A secret mount exists for one step and leaves no trace.',
    view: { az: 13, el: 22 },
    scene: (k) => {
      k.file('tok', 'token', { at: [-5.2, 0, 0.6], w: 1.4, h: 1.4, paint: 'red' });
      k.host('b', 'Builder', { at: [1, 0, 0], w: 9.4, d: 4.4 });
      k.image('l', ['FROM node', 'COPY package.json', 'RUN npm ci'], { at: [1.6, 0, 0], w: 4.4, d: 2.2 });
      k.process('p', 'npm ci', { at: [1.6, 1.5, 0], w: 1.7, h: 0.7, hidden: true });
      k.registry('r', 'Private packages', { at: [5.4, 0, -1.3], w: 2.4, s: 0.85 });
      k.block('bad', 'TOKEN=abc123', { at: [1.6, 1.5, 0], w: 2.4, h: 0.45, d: 0.6, paint: 'red', hidden: true });
      k.block('mt', '/run/secrets/npm', { at: [-1.9, 0, 0.6], w: 2.1, h: 0.7, d: 0.9, paint: 'yellow', hidden: true });
      k.icon('key', 'key', { at: [-1.9, 0.95, 0.6], s: 0.7, paint: 'yellow', hidden: true });
    },
    steps: [
      {
        title: 'ARG and ENV leak',
        text: 'A token given with --build-arg is recorded in the image\'s history. Anyone who can pull the image can read it, even if a later step deletes the file.',
        code: sh('$ docker build --build-arg TOKEN=abc123 -t shop .     # do not do this\n$ docker history --no-trunc shop\nRUN |1 TOKEN=abc123 /bin/sh -c npm ci', 1, 3),
        run: (s) => s.send(['tok', 'l3'], { shape: 'sheet', color: 'red', dur: 1 }).then().show('bad', { from: 'pop' }).tag('bad', 'Readable for everyone', 'bad'),
      },
      {
        title: 'Hand it over separately',
        text: 'With --secret you give the value an id. It can come from a file or from an environment variable, and it is not part of the build context.',
        code: sh('$ docker build --secret id=npm,src=$HOME/.npmrc -t shop .\n$ docker build --secret id=npm,env=NPM_TOKEN -t shop .', 1),
        run: (s) => s.tag('bad', '').hide('bad').then().send(['tok', 'mt'], { shape: 'sheet', color: 'red', dur: 0.9 }).show('mt', { from: 'rise', at: 0.8 }).then(0).show('key', { from: 'drop' }).tag('key', 'id=npm', 'info'),
      },
      {
        title: 'Mount it for one step',
        text: 'The step asks for the secret by id. While the command runs, the file is there. By default it sits at /run/secrets/ followed by the id, or at the target you name.',
        code: file('Dockerfile', '# syntax=docker/dockerfile:1\nFROM node:24\nWORKDIR /app\nCOPY package.json package-lock.json ./\nRUN --mount=type=secret,id=npm,target=/root/.npmrc npm ci', 5),
        run: (s) => s.tag('key', '').set('l3', { o: 0.3 }, { dur: 0.2 }).show('p', { from: 'drop' }).then().set('p', { spin: 1 }).move('key', [1.6, 2.35, 0.2], { dur: 0.7, hop: 0.5 }).then().send(['p', 'r'], { color: 'yellow', dur: 0.7 }).then(0).send(['r', 'p'], { shape: 'box', color: 'sky', dur: 0.8 }).tag('key', 'Only during this step', 'info'),
      },
      {
        title: 'Nothing is left behind',
        text: 'When the step is finished the file is gone. The layer contains the installed packages, not the token. Changing the secret also doesn\'t break the cache.',
        code: sh('$ docker run --rm shop ls /root/.npmrc\nls: cannot access \'/root/.npmrc\': No such file or directory', 1),
        run: (s) => s.tag('key', '').hide(['key', 'p']).set('l3', { o: 1 }, { dur: 0.4 }).then().set('l3', { color: 'green' }, { dur: 0.3 }).tag('l3', 'Packages, no token', 'good'),
      },
      {
        title: 'SSH for private Git repositories',
        text: 'To fetch a private repository, lend your SSH agent to the build. The key itself never leaves your computer.',
        code: file('Dockerfile', '# docker buildx build --ssh default .\nFROM alpine\nRUN apk add --no-cache git openssh-client\nRUN mkdir -p -m 0700 ~/.ssh && ssh-keyscan github.com >> ~/.ssh/known_hosts\nRUN --mount=type=ssh git clone git@github.com:me/private.git', 1, 5),
        run: (s) => s.tag('l3', '').set('tok', { text: 'SSH agent', color: 'plum' }, { dur: 0.3 }).set('mt', { text: 'SSH socket', color: 'plum' }, { dur: 0.3 }).set('r', { text: 'Private Git' }, { dur: 0 }).then().stream(['tok', 'mt', 'r'], { color: 'plum', count: 3, dur: 2.4 }).tag('mt', 'The key stays with you', 'good'),
      },
    ],
    keep: [['docker build --secret id=ID,src=FILE', 'Pass a secret file to the build.'], ['RUN --mount=type=secret,id=ID', 'Use it in one step.'], ['--ssh default / --mount=type=ssh', 'Lend your SSH agent.']],
    check: {
      q: 'Someone set ARG TOKEN and removed the file in a later RUN rm. Is the token safe?',
      options: ['Yes, it was deleted', 'No, it is still in the history and in the earlier layer', 'Yes, if the image is private'],
      answer: 1,
      why: 'Layers are never changed afterwards. Treat that token as leaked and create a new one.',
    },
  },

  'named-contexts': {
    summary: 'A build can take files from several places. Each extra place gets a name that you use like a stage.',
    view: { az: 13, el: 25 },
    scene: (k) => {
      k.folder('app', '.  (your app)', { at: [-5, 0, -1.6], w: 1.9 });
      k.folder('conf', './configs/prod', { at: [-5, 0, 1.4], w: 1.9, paint: 'yellow', hidden: true });
      k.registry('git', 'Git repository', { at: [-1.9, 0, -3], w: 2.2, s: 0.85, hidden: true });
      k.host('b', 'Builder', { at: [2.4, 0, 0], w: 8, d: 4.8 });
      k.image('l', ['FROM nginx', 'COPY . /site', 'nginx.conf'], { at: [2.8, 0, 0], w: 4, d: 2.2, hidden: true });
      k.block('base', 'nginx:alpine', { at: [5.2, 0, 1.7], w: 1.9, h: 0.5, d: 0.8, paint: 'slate', hidden: true });
      k.block('alt', 'my-nginx', { at: [5.2, 0, -1.7], w: 1.9, h: 0.5, d: 0.8, paint: 'orange', hidden: true });
    },
    steps: [
      {
        title: 'One folder is the default',
        text: 'The dot in "docker build ." is the build context: the folder COPY can take files from. Files outside that folder are out of reach.',
        code: sh('$ docker build -t site .', 1),
        run: (s) => s.show(['l1', 'l2'], { from: 'rise', stagger: 0.2 }).send(['app', 'l2'], { shape: 'sheet', color: 'sand', dur: 1, at: 0.6 }).then().tag('app', 'Default context', 'info'),
      },
      {
        title: 'Add a second one',
        text: '--build-context gives another source a name. In the Dockerfile you copy from it with --from, as if it were a stage. The same Dockerfile then works with different settings.',
        code: sh('$ docker build --build-context config=./configs/prod -t site .\n\n# Dockerfile\nFROM nginx:alpine\nCOPY . /usr/share/nginx/html\nCOPY --from=config nginx.conf /etc/nginx/nginx.conf', 1, 6),
        run: (s) => s.tag('app', '').show('conf', { from: 'rise' }).tag('conf', 'config', 'info').then().send(['conf', 'l3'], { shape: 'sheet', color: 'yellow', dur: 1 }).then(-0.1).show('l3', { from: 'pop' }),
      },
      {
        title: 'It doesn\'t have to be a folder',
        text: 'A named context can also be a Git repository, a web address of an archive or an image. BuildKit fetches it when a step needs it.',
        code: sh('$ docker build \\\n    --build-context scripts=https://github.com/user/deployment-scripts.git .', 2),
        run: (s) => s.tag('conf', '').show('git', { from: 'drop' }).then().tag('git', 'scripts', 'info').send(['git', 'b'], { shape: 'box', color: 'sky', dur: 1 }),
      },
      {
        title: 'Swap a base image',
        text: 'If the name matches an image in a FROM line, your source replaces it. That way you try another base without touching the Dockerfile.',
        code: sh('$ docker buildx build \\\n    --build-context nginx:alpine=docker-image://my-nginx:test .', 2),
        run: (s) => s.tag('git', '').show('base', { from: 'rise' }).then().tag('base', 'In the Dockerfile', 'plain').show('alt', { from: 'rise' }).then().send(['alt', 'l1'], { shape: 'box', color: 'orange', dur: 0.8 }).set('base', { o: 0.3 }).then().set('l1', { color: 'orange', text: 'FROM my-nginx' }, { dur: 0.4 }).tag('alt', 'Used instead', 'good'),
      },
      {
        title: 'Choose where to stop',
        text: 'With several stages, --target picks the one you want as the result. Combined with named contexts, one Dockerfile covers development, tests and production.',
        code: file('Dockerfile', 'FROM node:24 AS base\nCOPY package.json .\n\nFROM base AS dev\nCMD ["npm", "run", "dev"]\n\nFROM base AS prod\nCMD ["node", "server.js"]', 4, 7),
        run: (s) => s.tag(['alt', 'base'], '').hide(['alt', 'base']).set('l3', { color: 'green' }, { dur: 0.4 }).tag('l3', '--target prod', 'good').then().pulse(['l1', 'l2', 'l3'], { stagger: 0.12 }),
      },
    ],
    keep: [['--build-context NAME=SOURCE', 'Folder, Git address, archive or docker-image://.'], ['COPY --from=NAME', 'Take files from it.'], ['--target STAGE', 'Which stage becomes the image.']],
    check: {
      q: 'Your Dockerfile needs a file from ../shared, outside the context. What is the clean way?',
      options: ['COPY ../shared/file .', '--build-context shared=../shared and COPY --from=shared', 'Use ADD instead of COPY'],
      answer: 1,
      why: 'COPY cannot leave the context, but you can add ../shared as a second, named one.',
    },
  },

  'multi-platform': {
    summary: 'One image name can hold a version for each processor type. Docker picks the right one for the machine.',
    view: { az: 12, el: 31 },
    scene: (k) => {
      k.host('b', 'Builder (amd64)', { at: [-4.2, 0, 0], w: 4.8, d: 4.6 });
      k.doc('df', 'Dockerfile', 'FROM golang\nRUN go build', { at: [-4.2, 0, -1.4], w: 2.4, h: 1.5, size: 0.24, paint: 'plum' });
      k.block('ix', 'shop:1.5  (index)', { at: [1, 1.3, 0], w: 3.8, h: 0.6, d: 1.2, paint: 'yellow', hidden: true });
      k.block('am', 'linux/amd64', { at: [-0.1, 0, 0], w: 1.8, h: 0.9, d: 1.2, paint: 'blue', hidden: true });
      k.block('ar', 'linux/arm64', { at: [2.1, 0, 0], w: 1.8, h: 0.9, d: 1.2, paint: 'orange', hidden: true });
      k.host('pc', 'Laptop, amd64', { at: [5.8, 0, -2.1], w: 3.4, d: 2.2, hidden: true });
      k.host('pi', 'Raspberry Pi, arm64', { at: [6.1, 0, 1.6], w: 3.4, d: 2.2, hidden: true });
      k.chip('c1', 'amd64', { at: [5.8, 0, -2.1], w: 1.1, paint: 'blue', hidden: true });
      k.chip('c2', 'arm64', { at: [6.1, 0, 1.6], w: 1.1, paint: 'orange', hidden: true });
      k.process('p1', 'go build', { at: [-5.3, 0, 0.9], w: 1.6, h: 0.65, hidden: true });
      k.process('p2', 'go build', { at: [-3.2, 0, 0.9], w: 1.6, h: 0.65, paint: 'orange', hidden: true });
    },
    steps: [
      {
        title: 'Programs are built for a processor',
        text: 'A program compiled for an Intel or AMD chip (amd64) does not run on an ARM chip (arm64). Containers share the host\'s kernel and processor, so an image has to fit the machine.',
        code: sh('$ docker run shop\nexec /server: exec format error', 2),
        run: (s) => s.show(['pc', 'pi'], { from: 'rise' }).show(['c1', 'c2'], { from: 'drop', at: 0.4 }).then().show('am', { from: 'rise' }).then().send(['am', 'c1'], { shape: 'box', color: 'blue', dur: 0.9 }).send(['am', 'c2'], { shape: 'box', color: 'blue', dur: 0.9, blocked: true }).then().tag('c2', 'exec format error', 'bad').tag('c1', 'Runs', 'good'),
      },
      {
        title: 'Build for several platforms',
        text: 'Give --platform a list. BuildKit runs the Dockerfile once per platform and puts the results under one name. Engine 29 and Docker Desktop can store such images directly.',
        code: sh('$ docker buildx build --platform linux/amd64,linux/arm64 -t shop:1.5 .', 1),
        run: (s) => s.tag(['c1', 'c2'], '').show(['p1', 'p2'], { from: 'drop' }).then().set(['p1', 'p2'], { spin: 1 }).tag('p1', 'amd64', 'plain').tag('p2', 'arm64', 'plain').send(['p1', 'am'], { shape: 'box', color: 'blue', dur: 0.8 }).send(['p2', 'ar'], { shape: 'box', color: 'orange', dur: 0.8 }).then(-0.1).show('ar', { from: 'pop' }),
      },
      {
        title: 'An index on top',
        text: 'The name points to an index, a short list that says which version belongs to which platform. The registry stores the index and both versions.',
        code: sh('$ docker buildx imagetools inspect shop:1.5\nName:      docker.io/library/shop:1.5\nManifests:\n  Platform:  linux/amd64\n  Platform:  linux/arm64', 4, 5),
        run: (s) => s.tag(['p1', 'p2'], '').show('ix', { from: 'drop' }).then().tag('ix', 'One name, two versions', 'info'),
      },
      {
        title: 'Each machine gets its own',
        text: 'Everyone types the same name. Docker reads the index and downloads only the version that fits.',
        code: sh('$ docker run shop:1.5', 1),
        run: (s) => s.tag('ix', '').send(['ix', 'c1'], { shape: 'box', color: 'blue', dur: 1 }).send(['ix', 'c2'], { shape: 'box', color: 'orange', dur: 1 }).then().tag('c1', 'Runs', 'good').tag('c2', 'Runs', 'good'),
      },
      {
        title: 'Three ways to get there',
        text: 'Emulation with QEMU needs no changes but is slow. A builder with one machine per platform is fast. Or cross-compile: the compiler runs on your processor and produces code for the other one.',
        code: file('Dockerfile', 'FROM --platform=$BUILDPLATFORM golang:1.26 AS build\nARG TARGETOS TARGETARCH\nWORKDIR /src\nCOPY . .\nRUN GOOS=$TARGETOS GOARCH=$TARGETARCH go build -o /server\n\nFROM alpine\nCOPY --from=build /server /server', 1, 2, 5),
        run: (s) => s.tag(['c1', 'c2'], '').set('df', { text: 'FROM --platform=\n  $BUILDPLATFORM\nRUN GOARCH=...', hl: 1 }).tag('p2', 'Runs on amd64, builds for arm64', 'good').pulse('p2'),
      },
    ],
    keep: [['--platform linux/amd64,linux/arm64', 'Build for both.'], ['docker buildx imagetools inspect NAME', 'Show the platforms of an image in a registry.'], ['$BUILDPLATFORM, $TARGETARCH', 'Filled in by BuildKit for cross-compiling.']],
    check: {
      q: 'You build on an ARM Mac and your amd64 server says "exec format error". What helps?',
      options: ['Build with --platform linux/amd64', 'Rename the image', 'Give the container more memory'],
      answer: 0,
      why: 'The image holds only an arm64 version. Build for the server\'s platform, or for both.',
    },
  },

  'cache-backends': {
    summary: 'A fresh build machine has an empty cache. Store the cache in a registry and every machine can start where the last one stopped.',
    view: { az: 12, el: 23 },
    scene: (k) => {
      k.host('a', 'CI machine, Monday', { at: [-4.6, 0, 0], w: 4.4, d: 3.8 });
      k.host('b', 'CI machine, Tuesday', { at: [4.6, 0, 0], w: 4.4, d: 3.8 });
      k.registry('r', 'Registry', { at: [0, 0, -0.6], w: 2.9 });
      k.image('m', ['base', 'packages', 'compile', 'app'], { at: [-4.6, 0, 0], w: 3, d: 1.7, hidden: true });
      k.image('t', ['base', 'packages', 'compile', 'app'], { at: [4.6, 0, 0], w: 3, d: 1.7, hidden: true });
      k.bar('b1', '6 min', { at: [-4.6, 0, 3.7], w: 3.4 });
      k.bar('b2', '', { at: [4.6, 0, 3.7], w: 3.4 });
      k.block('ch', 'cache', { at: [0, 0, 1.7], w: 1.7, h: 0.6, d: 0.8, paint: 'yellow', hidden: true });
    },
    steps: [
      {
        title: 'Starting from nothing',
        text: 'Your own computer keeps its build cache. A machine in a pipeline is often thrown away after each run, so the next one repeats all the work.',
        run: (s) => s.show(['m1', 'm2', 'm3', 'm4'], { from: 'drop', stagger: 0.3 }).set('b1', { v: 0.95 }, { dur: 1.4, at: 0 }).then().tag('b', 'Empty cache', 'warn'),
      },
      {
        title: 'Export the cache',
        text: '--cache-to stores the build cache outside the builder. With type=registry it is kept as a separate image next to your real one.',
        code: sh('$ docker buildx build --push -t me/shop \\\n    --cache-to type=registry,ref=me/shop:cache,mode=max .', 2),
        run: (s) => s.tag('b', '').send(['m4', 'r'], { shape: 'box', color: 'blue', label: 'image', dur: 1 }).send(['m2', 'ch'], { shape: 'box', color: 'yellow', dur: 1, at: 0.4 }).then(-0.1).show('ch', { from: 'pop' }).tag('ch', 'me/shop:cache', 'info'),
      },
      {
        title: 'Import it on the next machine',
        text: '--cache-from tells the new machine where to look. Steps with the same inputs are not run. Only what changed is built.',
        code: sh('$ docker buildx build --push -t me/shop \\\n    --cache-from type=registry,ref=me/shop:cache \\\n    --cache-to type=registry,ref=me/shop:cache,mode=max .', 2),
        run: (s) => s.tag('ch', '').send(['ch', 'b'], { shape: 'box', color: 'yellow', dur: 0.9 }).then().show(['t1', 't2', 't3'], { from: 'pop', stagger: 0.08 }).tag('t2', 'From the cache', 'good').then().show('t4', { from: 'drop' }).set('b2', { v: 0.2, text: '1 min' }, { dur: 0.7 }),
      },
      {
        title: 'min or max',
        text: 'mode=min stores only layers of the final image. mode=max also stores the steps of earlier stages, such as compiling. That takes more space, but multi-stage builds profit a lot.',
        run: (s) => s.tag('t2', '').set(['m1', 'm4'], { color: 'green' }, { dur: 0.4 }).then(0.3).set(['m2', 'm3'], { color: 'yellow' }, { dur: 0.4 }).tag('m4', 'Green: min. Yellow: only with max', 'info'),
      },
      {
        title: 'Other places for the cache',
        text: 'inline puts the cache into the image itself. local writes to a folder. gha uses the cache of GitHub Actions. s3 and azblob use cloud storage and are still experimental.',
        code: sh('$ docker buildx build --cache-to type=gha,mode=max --cache-from type=gha .\n$ docker buildx build --cache-to type=local,dest=./cache .', 1, 2),
        run: (s) => s.tag(['m2', 'm4'], '').set('r', { text: 'GitHub cache' }, { dur: 0 }).pulse('r').pulse('ch', { at: 0.3 }).stream(['m4', 'ch'], { shape: 'box', color: 'yellow', count: 1, dur: 2 }).stream(['ch', 'b'], { shape: 'box', color: 'yellow', count: 1, dur: 2 }),
      },
    ],
    keep: [['--cache-to type=registry,ref=...', 'Save the cache.'], ['--cache-from type=registry,ref=...', 'Use it.'], ['mode=max', 'Include the steps of all stages.']],
    check: {
      q: 'Your multi-stage build exports its cache, but the compile step still runs every time. What is likely?',
      options: ['The cache was saved with mode=min', 'The registry is too slow', 'Caches do not work with stages'],
      answer: 0,
      why: 'The compile step is in an earlier stage. Only mode=max stores it.',
    },
  },

  'exporters': {
    summary: 'A build doesn\'t have to end as an image. The --output option sends the result where you need it.',
    view: { az: 12, el: 24 },
    scene: (k) => {
      k.host('b', 'Builder', { at: [-4, 0, 0], w: 4.4, d: 4 });
      k.image('l', ['alpine', 'packages', '/server'], { at: [-4, 0, 0], w: 3, d: 1.8 });
      k.host('st', 'Local image store', { at: [1.6, 0, -1.7], w: 3.4, d: 2.2 });
      k.block('im', 'shop:latest', { at: [1.6, 0, -1.6], w: 2.1, h: 0.6, d: 1, paint: 'blue', hidden: true });
      k.registry('r', 'Registry', { at: [6, 0, -1.6], w: 2.6 });
      k.folder('out', './bin', { at: [0.7, 0, 2.3], w: 1.8, hidden: true });
      k.file('srv', 'server', { at: [1.2, 0.35, 2.9], w: 1, h: 0.9, paint: 'green', hidden: true });
      k.file('tar', 'image.tar', { at: [4, 0, 1.7], w: 1.6, h: 1.4, paint: 'sand', hidden: true });
      k.icon('chk', 'check', { at: [6.6, 0.1, 1.7], paint: 'green', hidden: true });
    },
    steps: [
      {
        title: 'To the local store',
        text: 'The usual case. The image is put into Docker\'s store and you can run it. --load is the short form of --output type=docker.',
        code: sh('$ docker buildx build -t shop --load .', 1),
        run: (s) => s.send(['l3', 'st'], { shape: 'box', color: 'blue', dur: 1 }).then(-0.1).show('im', { from: 'pop' }).tag('im', 'Ready to run', 'good'),
      },
      {
        title: 'Straight to a registry',
        text: '--push uploads the image as soon as it is built. It does not have to pass through your local store. This is what pipelines use.',
        code: sh('$ docker buildx build -t me/shop:1.5 --push .', 1),
        run: (s) => s.tag('im', '').send(['l3', 'r'], { shape: 'box', color: 'blue', label: 'me/shop:1.5', dur: 1.3 }).then().pulse('r').tag('r', 'Pushed', 'good'),
      },
      {
        title: 'As plain files',
        text: 'type=local copies the file system of the result into a folder. Use it to compile a program in a container and get only the program, with no tools installed on your computer.',
        code: file('Dockerfile', 'FROM golang:1.26 AS build\nWORKDIR /src\nCOPY . .\nRUN CGO_ENABLED=0 go build -o /server\n\nFROM scratch\nCOPY --from=build /server /\n\n# docker build --output type=local,dest=./bin .', 6, 7, 9),
        run: (s) => s.tag('r', '').show('out', { from: 'rise' }).then().send(['l3', 'srv'], { shape: 'sheet', color: 'green', dur: 1 }).then(-0.1).show('srv', { from: 'pop' }).tag('srv', 'Just the program', 'good'),
      },
      {
        title: 'As one archive',
        text: 'type=oci writes a tar file in the standard OCI image layout, and type=docker one in Docker\'s own format. Useful for moving images by disk, or for tools that work on files.',
        code: sh('$ docker buildx build --output type=oci,dest=image.tar .\n$ docker buildx build --output type=docker,dest=image.tar .', 1),
        run: (s) => s.tag('srv', '').send(['l2', 'tar'], { shape: 'box', color: 'sand', dur: 1.1 }).then(-0.1).show('tar', { from: 'pop' }).tag('tar', 'One file', 'info'),
      },
      {
        title: 'Nowhere, or several at once',
        text: 'type=cacheonly runs the build and keeps only the cache, handy for a test stage. You can also repeat --output to get several results from one build.',
        code: sh('$ docker buildx build --output type=cacheonly --target test .\n$ docker buildx build --output type=registry,name=me/shop --output type=local,dest=./bin .', 1, 2),
        run: (s) => s.tag('tar', '').show('chk', { from: 'drop' }).tag('chk', 'cacheonly', 'plain').stream(['l3', 'r'], { shape: 'box', color: 'blue', count: 1, dur: 2.2 }).stream(['l3', 'out'], { shape: 'sheet', color: 'green', count: 1, dur: 2.2 }),
      },
    ],
    keep: [['--load', 'Into your local image store.'], ['--push', 'Into a registry.'], ['--output type=local,dest=DIR', 'Files into a folder.'], ['--output type=oci,dest=FILE', 'An archive in OCI layout.']],
    check: {
      q: 'You want a compiled program on your disk, not an image. What do you use?',
      options: ['--push', '--output type=local,dest=./bin', '--load'],
      answer: 1,
      why: 'The local exporter writes the files of the final stage into a folder.',
    },
  },

  'bake': {
    summary: 'Bake reads a file that describes all your builds, and runs them together with one command.',
    view: { az: 12, el: 24 },
    scene: (k) => {
      k.doc('f', 'docker-bake.hcl', 'group "default" {\n  targets = ["web","api"]\n}\ntarget "web" { ... }\ntarget "api" { ... }', { at: [-5, 0, 0], w: 3.6, h: 2.5, size: 0.23, paint: 'orange' });
      k.host('b', 'Builder', { at: [2, 0, 0], w: 8.6, d: 5 });
      k.process('pw', 'web', { at: [-0.4, 0, -1.3], w: 1.7, h: 0.7, hidden: true });
      k.process('pa', 'api', { at: [-0.4, 0, 0.9], w: 1.7, h: 0.7, hidden: true });
      k.block('iw', 'me/web:1.5', { at: [3.1, 0, -1.3], w: 2.2, h: 0.7, d: 1, paint: 'red', hidden: true });
      k.block('ia', 'me/api:1.5', { at: [3.1, 0, 0.9], w: 2.2, h: 0.7, d: 1, paint: 'blue', hidden: true });
      k.block('i1', 'api, release', { at: [2.4, 0, 0.9], w: 2, h: 0.7, d: 1, paint: 'teal', hidden: true });
      k.block('i2', 'api, debug', { at: [4.8, 0, 0.9], w: 2, h: 0.7, d: 1, paint: 'plum', hidden: true });
    },
    steps: [
      {
        title: 'Build commands grow',
        text: 'Several images, two platforms, tags, arguments and caches: the commands get so long that everyone copies them from a wiki.',
        code: sh('$ docker buildx build -f web.Dockerfile -t me/web:1.5 \\\n    --platform linux/amd64,linux/arm64 --build-arg NODE=24 --push .\n$ docker buildx build -f api.Dockerfile -t me/api:1.5 \\\n    --platform linux/amd64,linux/arm64 --push .'),
        run: (s) => s.tag('f', 'One file instead', 'info', { at: 0.4 }).pulse('f', { at: 0.4 }),
      },
      {
        title: 'Describe each build once',
        text: 'Every target holds what you would pass as options. A variable at the top can be changed from outside, for example with the version number.',
        code: file('docker-bake.hcl', 'variable "TAG" { default = "dev" }\n\ntarget "web" {\n  dockerfile = "web.Dockerfile"\n  tags       = ["me/web:${TAG}"]\n  platforms  = ["linux/amd64", "linux/arm64"]\n}\ntarget "api" {\n  dockerfile = "api.Dockerfile"\n  tags       = ["me/api:${TAG}"]\n}', 1, 3, 8),
        run: (s) => s.tag('f', '').set('f', { hl: 3 }, { dur: 0.1 }).then(0.4).set('f', { hl: 4 }, { dur: 0.4 }),
      },
      {
        title: 'Build them together',
        text: 'A group names several targets. The group or target called default runs when you give no name. Bake builds them at the same time and shares common steps.',
        code: sh('$ TAG=1.5 docker buildx bake\n$ docker buildx bake web          # only one of them', 1),
        run: (s) => s.set('f', { hl: 1 }, { dur: 0.1 }).show(['pw', 'pa'], { from: 'drop' }).send(['f', 'pw'], { shape: 'sheet', dur: 0.7 }).send(['f', 'pa'], { shape: 'sheet', dur: 0.7 }).then().set(['pw', 'pa'], { spin: 1 }).then(0.4).send(['pw', 'iw'], { shape: 'box', dur: 0.6 }).send(['pa', 'ia'], { shape: 'box', dur: 0.6 }).then(-0.1).show(['iw', 'ia'], { from: 'pop' }),
      },
      {
        title: 'Variants with a matrix',
        text: 'A matrix makes several targets out of one. Here api is built twice, once for release and once for debugging.',
        code: file('docker-bake.hcl', 'target "api" {\n  name   = "api-${mode}"\n  matrix = { mode = ["release", "debug"] }\n  args   = { BUILD_MODE = mode }\n  tags   = ["me/api:${mode}"]\n}', 2, 3),
        run: (s) => s.set('f', { hl: 4 }, { dur: 0.1 }).hide('ia').then().send(['pa', 'i1'], { shape: 'box', color: 'teal', dur: 0.8 }).send(['pa', 'i2'], { shape: 'box', color: 'plum', dur: 0.8 }).then(-0.1).show(['i1', 'i2'], { from: 'pop' }).tag('i1', 'From one target', 'info'),
      },
      {
        title: 'Look before you build',
        text: '--print shows the final definition without building. Bake also reads your compose.yaml, where each service with a build section becomes a target.',
        code: sh('$ docker buildx bake --print\n$ docker buildx bake -f compose.yaml', 1, 2),
        run: (s) => s.tag('i1', '').set(['pw', 'pa'], { spin: 0 }).set('f', { hl: -1 }, { dur: 0.1 }).tag('f', 'Kept in Git', 'good'),
      },
    ],
    keep: [['docker buildx bake', 'Build the default group or target.'], ['docker buildx bake TARGET', 'Build one.'], ['docker buildx bake --print', 'Show what would be built.']],
    check: {
      q: 'What does "docker buildx bake" build when you give no name?',
      options: ['Every target in the file', 'The target or group called default', 'The first target'],
      answer: 1,
      why: 'Name a group default and list the targets you usually want.',
    },
  },

  'build-checks': {
    summary: 'Docker can check a Dockerfile for mistakes before it builds, and policies can refuse inputs you don\'t trust.',
    view: { az: 12, el: 22 },
    scene: (k) => {
      k.doc('df', 'Dockerfile', 'FROM alpine as base\nENV API_KEY=abc\nADD https://evil.example/x\nCMD npm start', { at: [-4.8, 0, 0], w: 3.8, h: 2.2, size: 0.26, paint: 'plum' });
      k.wall('g1', 'Build checks', { at: [-0.7, 0, 0], ry: Math.PI / 2, w: 3.6, h: 2.2, paint: 'yellow' });
      k.wall('g2', 'Policy', { at: [1.7, 0, 0], ry: Math.PI / 2, w: 3.6, h: 2.2, paint: 'plum', hidden: true });
      k.host('b', 'Builder', { at: [5, 0, 0], w: 4.4, d: 4 });
      k.process('p', 'build', { at: [5, 0, 0], w: 2, h: 0.8 });
      k.icon('ok', 'check', { at: [5, 1.2, 0], paint: 'green', hidden: true });
    },
    steps: [
      {
        title: 'Mistakes that still build',
        text: 'This Dockerfile builds without an error. Yet it stores a key in the image, and its start command won\'t receive the stop signal properly.',
        code: file('Dockerfile', 'FROM alpine as base\nENV API_KEY=abc\nADD https://evil.example/x /x\nCMD npm start', 2, 4),
        run: (s) => s.set('df', { hl: 1 }, { dur: 0.1 }).then(0.5).set('df', { hl: 3 }, { dur: 0.4 }).tag('df', 'Looks fine, but is not', 'warn'),
      },
      {
        title: 'Check without building',
        text: '--check runs a set of rules over the Dockerfile and stops there. A normal build runs them as well and lists the warnings at the end.',
        code: sh('$ docker build --check .\nWARNING: SecretsUsedInArgOrEnv\n  Do not use ARG or ENV instructions for sensitive data (ENV "API_KEY")\nWARNING: JSONArgsRecommended\n  JSON arguments recommended for CMD to prevent unintended behavior\n  related to OS signals', 1),
        run: (s) => s.tag('df', '').send(['df', 'g1'], { shape: 'sheet', dur: 0.8, blocked: true }).then().tag('g1', '3 warnings', 'warn').set('df', { hl: 1 }, { dur: 0.3 }),
      },
      {
        title: 'Turn warnings into errors',
        text: 'A line at the top of the Dockerfile sets the rules. error=true makes the build fail on a warning, which is what you want in a pipeline. skip leaves a rule out.',
        code: file('Dockerfile', '# syntax=docker/dockerfile:1\n# check=skip=StageNameCasing;error=true\nFROM alpine AS base', 2),
        run: (s) => s.tag('g1', '').set('df', { text: '# check=error=true\nFROM alpine AS base\nADD https://evil.example/x\nCMD ["npm", "start"]', hl: 0 }).then(0.3).send(['df', 'g1', 'p'], { shape: 'sheet', dur: 1.2 }).then().tag('g1', 'All rules passed', 'good'),
      },
      {
        title: 'Policies: what may come in',
        text: 'A policy looks at what the build pulls in: base images, downloads and Git repositories. Put a file with the ending .rego next to the Dockerfile, and it is applied by itself.',
        code: file('Dockerfile.rego', 'package docker\n\ndefault allow := false\n\nallow if input.local\nallow if input.image\nallow if input.http.host == "example.com"\n\ndecision := {"allow": allow}', 3, 7),
        run: (s) => s.tag('g1', '').show('g2', { from: 'rise' }).set('df', { hl: 2 }, { dur: 0.3 }).then().send(['df', 'g1', 'g2'], { shape: 'sheet', color: 'red', dur: 1.1, blocked: true }).then().tag('g2', 'evil.example is not allowed', 'bad'),
      },
      {
        title: 'Then the build starts',
        text: 'Policies are evaluated before the first step runs, so a forbidden source never gets into your build. Fix the line and the build goes through.',
        code: sh('$ docker buildx build --progress=plain .     # shows each decision', 1),
        run: (s) => s.tag('g2', '').set('df', { text: '# check=error=true\nFROM alpine AS base\nADD https://example.com/x\nCMD ["npm", "start"]', hl: 2 }).then(0.3).send(['df', 'g1', 'g2', 'p'], { shape: 'sheet', color: 'green', dur: 1.5 }).then().set('p', { spin: 1 }).show('ok', { from: 'drop' }),
      },
    ],
    keep: [['docker build --check .', 'Check only, do not build.'], ['# check=error=true', 'Fail on warnings.'], ['Dockerfile.rego', 'Policy for images, downloads and Git sources.']],
    check: {
      q: 'What is the difference between a build check and a build policy?',
      options: ['None', 'Checks look at how the Dockerfile is written, policies at what the build pulls in', 'Policies only work in the cloud'],
      answer: 1,
      why: 'Use both: checks find mistakes, policies keep out sources you don\'t trust.',
    },
  },

  'attestations': {
    summary: 'An image can carry a list of what is inside it (SBOM) and a record of how it was built (provenance).',
    view: { az: 13, el: 23 },
    scene: (k) => {
      k.host('b', 'Builder', { at: [-5.6, 0, 0], w: 3.6, d: 3.4 });
      k.process('p', 'build', { at: [-5.6, 0, 0], w: 1.9, h: 0.8 });
      k.image('l', ['alpine 3.23', 'openssl, zlib', 'app'], { at: [-0.9, 0, 0], w: 3.6, d: 2.1 });
      k.doc('sb', 'SBOM', 'alpine    3.23\nopenssl   3.5.4\nzlib      1.3.1\nexpress   5.1.0', { at: [2.9, 0, -0.3], w: 2.7, h: 2, size: 0.24, paint: 'green', hidden: true });
      k.doc('pr', 'Provenance', 'Dockerfile, commit 4f2a\nbase alpine@sha256:..\nbuilt Dec 29, 10:12', { at: [6.2, 0, -0.3], w: 3, h: 2, size: 0.22, paint: 'orange', hidden: true });
      k.wire('w1', ['l2', 'right'], ['sb', 'left'], { r: 0.05, paint: 'green', arc: 0.05, v: 0, hidden: true });
      k.wire('w2', ['l1', 'front'], ['pr', 'base'], { r: 0.05, paint: 'orange', arc: 0, v: 0, hidden: true });
      k.icon('bug', 'bug', { at: [-1.6, 0, 2.6], paint: 'red', s: 0.8, hidden: true });
    },
    steps: [
      {
        title: 'What is in this image?',
        text: 'A finished image is a closed box. When a security hole in a library is announced, you want to know at once which of your images contain it.',
        run: (s) => s.set('p', { spin: 1 }).send(['p', 'l1'], { shape: 'box', dur: 0.8 }).then().tag('l2', 'Which versions?', 'warn'),
      },
      {
        title: 'SBOM: the list of contents',
        text: 'SBOM means software bill of materials. BuildKit scans the result and attaches a list of all packages and their versions.',
        code: sh('$ docker buildx build --sbom=true --push -t me/shop:1.5 .', 1),
        run: (s) => s.tag('l2', '').show('sb', { from: 'rise' }).set('w1', { s: 1 }, { dur: 0.01 }).set('w1', { v: 1 }, { dur: 0.6 }).then().tag('sb', 'What is inside', 'good'),
      },
      {
        title: 'Provenance: how it was made',
        text: 'Provenance records the source, the base image and the time of the build. A short version is added to every build. mode=max adds details such as build arguments, so never pass secrets that way.',
        code: sh('$ docker buildx build --provenance=mode=max --push -t me/shop:1.5 .', 1),
        run: (s) => s.tag('sb', '').show('pr', { from: 'rise' }).set('w2', { s: 1 }, { dur: 0.01 }).set('w2', { v: 1 }, { dur: 0.6 }).then().tag('pr', 'Where it comes from', 'good'),
      },
      {
        title: 'Read them later',
        text: 'Both travel with the image in the registry. Anyone who may read the image can look at them, without starting or even downloading it.',
        code: sh('$ docker buildx imagetools inspect me/shop:1.5 --format "{{ json .SBOM }}"\n$ docker buildx imagetools inspect me/shop:1.5 --format "{{ json .Provenance }}"', 1, 2),
        run: (s) => s.tag('pr', '').set('sb', { hl: 1 }, { dur: 0.4 }).then(0.2).set('pr', { hl: 1 }, { dur: 0.4 }).pulse('pr'),
      },
      {
        title: 'Why it pays off',
        text: 'Tools such as Docker Scout compare the list with known vulnerabilities. A new hole in openssl is then a quick search, not a day of guessing. Policies can also demand that an image has both.',
        run: (s) => s.show('bug', { from: 'pop' }).tag('bug', 'New hole in openssl 3.5.4', 'bad').then().send(['bug', 'sb'], { color: 'red', dur: 0.9 }).then().set('sb', { hl: 1 }, { dur: 0.1 }).tag('sb', 'Found: this image is affected', 'warn'),
      },
    ],
    keep: [['--sbom=true', 'Attach the list of packages.'], ['--provenance=mode=max', 'Attach a detailed build record.'], ['docker buildx imagetools inspect', 'Read both from the registry.']],
    check: {
      q: 'A library with a security hole is in the news. Which attachment tells you if you are affected?',
      options: ['The provenance', 'The SBOM', 'The image tag'],
      answer: 1,
      why: 'The SBOM lists every package with its version. Provenance tells you how the image was built.',
    },
  },

  'reproducible-builds': {
    summary: 'The same source should give the same image, byte for byte. Two things get in the way: moving versions and clocks.',
    view: { az: 13, el: 22 },
    scene: (k) => {
      k.host('a', 'Build on Monday', { at: [-3.6, 0, 0], w: 5, d: 4 });
      k.host('b', 'Build on Friday', { at: [3.6, 0, 0], w: 5, d: 4 });
      k.image('x', ['node:24', 'packages', 'app, 10:12'], { at: [-3.6, 0, 0], w: 3.4, d: 1.9 });
      k.image('y', ['node:24', 'packages', 'app, 16:40'], { at: [3.6, 0, 0], w: 3.4, d: 1.9 });
      k.block('h1', 'sha256:4f2a', { at: [-3.6, 1.65, 0], w: 2.4, h: 0.5, d: 0.8, paint: 'green' });
      k.block('h2', 'sha256:91c0', { at: [3.6, 1.65, 0], w: 2.4, h: 0.5, d: 0.8, paint: 'red' });
      k.icon('ck', 'clock', { at: [0, 0.1, 0.4], paint: 'yellow', s: 0.9 });
    },
    steps: [
      {
        title: 'Same source, other image',
        text: 'You build the same commit twice and get two different checksums. Then nobody can prove that a published image really comes from this source.',
        run: (s) => s.pulse('h1').pulse('h2', { at: 0.3 }).tag('h2', 'Not the same', 'bad', { at: 0.5 }),
      },
      {
        title: 'Pin what you pull in',
        text: 'A tag like node:24 moves to new content over time. Add the digest and you always get the same base. Lock files such as package-lock.json do this for your packages.',
        code: file('Dockerfile', 'FROM node:24@sha256:d4f1...8a90\nWORKDIR /app\nCOPY package.json package-lock.json ./\nRUN npm ci', 1, 4),
        run: (s) => s.tag('h2', '').set(['x1', 'y1'], { text: 'node@sha256:d4f1', color: 'green' }, { dur: 0.4 }).then(0.2).set(['x2', 'y2'], { text: 'npm ci, locked', color: 'green' }, { dur: 0.4 }).then().tag('y1', 'Fixed content', 'good'),
      },
      {
        title: 'Stop the clock',
        text: 'Files and image details carry the time of the build. SOURCE_DATE_EPOCH replaces it with a time you choose, given in seconds since 1970. The time of the commit is a good choice.',
        code: sh('$ docker buildx build \\\n    --build-arg SOURCE_DATE_EPOCH=$(git log -1 --pretty=%ct) \\\n    --output type=image,name=me/shop,push=true,rewrite-timestamp=true .', 2, 3),
        run: (s) => s.tag('y1', '').set('ck', { spin: 0 }).pulse('ck').tag('ck', 'Time of the commit', 'info').set(['x3', 'y3'], { text: 'app, commit time', color: 'green' }, { dur: 0.5, at: 0.6 }),
      },
      {
        title: 'Now they match',
        text: 'rewrite-timestamp also sets the times of files inside the layers. With fixed inputs and a fixed time, both builds give the same digest.',
        run: (s) => s.tag('ck', '').set('h2', { text: 'sha256:4f2a', color: 'green' }, { dur: 0.6 }).then().tag('h2', 'Identical', 'good').tag('h1', 'Identical', 'good'),
      },
      {
        title: 'What remains',
        text: 'Your own commands must play along. A step like apt-get update brings different packages every week, and some compilers write the date into the program. Check by building twice without cache.',
        code: sh('$ docker buildx build --no-cache --metadata-file a.json .\n$ docker buildx build --no-cache --metadata-file b.json .\n# compare "containerimage.digest" in both files', 1, 2),
        run: (s) => s.tag(['h1', 'h2'], '').pulse(['x2', 'y2']).tag('y2', 'Watch your own commands', 'warn'),
      },
    ],
    keep: [['FROM image@sha256:...', 'Always the same base.'], ['SOURCE_DATE_EPOCH', 'Fixed time for the build.'], ['rewrite-timestamp=true', 'Apply it to files in the layers.']],
    check: {
      q: 'Why is "FROM node:24" not reproducible on its own?',
      options: ['Node is too large', 'The tag points to new images over time', 'Tags are not allowed in FROM'],
      answer: 1,
      why: 'A tag can move. A digest names exactly one content.',
    },
  },

  'ci-pipeline': {
    summary: 'A pipeline builds, tests and publishes your image after every push, the same way each time.',
    view: { az: 11, el: 24 },
    scene: (k) => {
      k.host('gh', 'GitHub Actions', { at: [0.2, 0, 0], w: 9.4, d: 4 });
      k.folder('src', 'git push', { at: [-6.2, 0, 0.3], w: 1.9 });
      const st = (id: string, t: string, x: number, p: string) => k.block(id, t, { at: [x, 0, 0], w: 1.9, h: 0.9, d: 1.3, paint: p });
      st('s1', 'build', -3.2, 'slate'); st('s2', 'test', -0.9, 'slate'); st('s3', 'scan', 1.4, 'slate'); st('s4', 'push', 3.7, 'slate');
      k.wire('w1', ['s1', 'right'], ['s2', 'left'], { r: 0.05, arrow: true }); k.wire('w2', ['s2', 'right'], ['s3', 'left'], { r: 0.05, arrow: true }); k.wire('w3', ['s3', 'right'], ['s4', 'left'], { r: 0.05, arrow: true });
      k.registry('r', 'Docker Hub', { at: [6.9, 0, -0.4], w: 2.5 });
      k.icon('key', 'key', { at: [3.7, 1.1, 0], s: 0.7, hidden: true });
      k.block('ca', 'cache', { at: [-3.2, 0, 1.5], w: 1.5, h: 0.4, d: 0.6, paint: 'yellow', hidden: true });
    },
    steps: [
      {
        title: 'A push starts it',
        text: 'You no longer build on your laptop. The pipeline takes the commit and works through the same steps every time. If one fails, nothing is published.',
        run: (s) => s.send(['src', 's1'], { shape: 'sheet', dur: 0.9 }).then().set('s1', { color: 'green' }).send(['s1', 's2'], { dur: 0.4 }).then().set('s2', { color: 'green' }).send(['s2', 's3'], { dur: 0.4 }).then().set('s3', { color: 'green' }).send(['s3', 's4'], { dur: 0.4 }).then().set('s4', { color: 'green' }).send(['s4', 'r'], { shape: 'box', color: 'blue', dur: 0.8 }),
      },
      {
        title: 'The shortest way',
        text: 'Docker maintains a ready-made workflow called GitHub Builder. It sets up the builder, handles several platforms, creates tags and signs the result.',
        code: file('.github/workflows/docker-ci.yml', 'name: ci\non:\n  push:\n    branches: [main]\n  pull_request:\njobs:\n  build:\n    uses: docker/github-builder/.github/workflows/build.yml@v1\n    permissions:\n      contents: read\n      id-token: write\n    with:\n      output: image\n      push: ${{ github.event_name != \'pull_request\' }}\n      meta-images: ${{ vars.DOCKERHUB_USERNAME }}/shop\n    secrets:\n      registry-auths: |\n        - registry: docker.io\n          username: ${{ vars.DOCKERHUB_USERNAME }}\n          password: ${{ secrets.DOCKERHUB_TOKEN }}', 8, 14),
        run: (s) => s.set(['s1', 's2', 's3', 's4'], { color: 'slate' }, { dur: 0.2 }).then().set(['s1', 's4'], { color: 'sky' }).tag('gh', '', 'plain').tag('s1', 'Done by Docker\'s workflow', 'info'),
      },
      {
        title: 'Or step by step',
        text: 'With separate actions you control every step. Set up Buildx, sign in, then build and push. The access token is stored as a secret in the repository, never in the file.',
        code: file('.github/workflows/docker-ci.yml', 'steps:\n  - uses: docker/setup-buildx-action@v4\n  - uses: docker/login-action@v4\n    with:\n      username: ${{ vars.DOCKERHUB_USERNAME }}\n      password: ${{ secrets.DOCKERHUB_TOKEN }}\n  - uses: docker/build-push-action@v7\n    with:\n      push: true\n      tags: me/shop:latest', 2, 3, 7),
        run: (s) => s.tag('s1', '').show('key', { from: 'drop' }).tag('key', 'Token from the secrets', 'info').then().stream(['s4', 'r'], { shape: 'box', color: 'blue', count: 1, dur: 2 }),
      },
      {
        title: 'Test before you push',
        text: 'Build the image and load it, run your tests against it, and push only if they pass. The second build is quick, because all steps are in the cache.',
        code: file('.github/workflows/docker-ci.yml', '  - uses: docker/build-push-action@v7\n    with:\n      load: true\n      tags: me/shop:test\n  - run: docker run --rm me/shop:test npm test\n  - uses: docker/build-push-action@v7\n    with:\n      push: true\n      tags: me/shop:latest', 3, 5, 8),
        run: (s) => s.tag('key', '').set(['s1', 's4'], { color: 'slate' }, { dur: 0.1 }).then().set('s1', { color: 'green' }).send(['s1', 's2'], { shape: 'box', color: 'blue', dur: 0.5 }).then().set('s2', { color: 'red' }).tag('s2', 'A test fails', 'bad').set(['s3', 's4', 'w3', 'w2'], { o: 0.35 }).then().tag('r', 'Nothing published', 'good'),
      },
      {
        title: 'Keep it fast',
        text: 'Store the build cache between runs, here in GitHub\'s own cache. Then a small change takes a minute instead of the whole build.',
        code: file('.github/workflows/docker-ci.yml', '      cache-from: type=gha\n      cache-to: type=gha,mode=max', 1, 2),
        run: (s) => s.tag(['s2', 'r'], '').set(['s3', 's4', 'w3', 'w2'], { o: 1 }).show('ca', { from: 'rise' }).then().send(['ca', 's1'], { shape: 'box', color: 'yellow', dur: 0.5 }).then().set(['s1', 's2', 's3', 's4'], { color: 'green' }, { dur: 0.3, stagger: 0.15 }).then().send(['s4', 'r'], { shape: 'box', color: 'blue', dur: 0.7 }).tag('ca', 'From the last run', 'info'),
      },
    ],
    keep: [['docker/github-builder', 'Ready-made workflow by Docker.'], ['docker/build-push-action', 'The same as a single step.'], ['secrets.DOCKERHUB_TOKEN', 'Access token, stored in the repository settings.']],
    check: {
      q: 'Where does the Docker Hub token belong?',
      options: ['In the workflow file', 'In the Dockerfile', 'In the secrets of the repository'],
      answer: 2,
      why: 'Workflow files and Dockerfiles are readable for everyone with access to the code.',
    },
  },
};
