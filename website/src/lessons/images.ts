import { file, sh, type LessonDef } from '../engine/script';

const DOCKERFILE = `FROM node:24-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]`;

export const lessons: Record<string, LessonDef> = {
  'image-layers': {
    summary: 'An image is a stack of read-only layers. A container adds one writable layer and copies a file up only when it changes it.',
    view: { az: 18, el: 20 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [0.3, 0, 0], w: 9.6, d: 3.6 });
      k.image('l', ['base system', 'node runtime', 'npm packages', 'your code'], { at: [-2, 0, 0], w: 4, d: 2, h: 0.42, gap: 0.05 });
      k.layer('rw', 'writable layer', { at: [-2, 2.1, 0], w: 4, d: 2, h: 0.42, paint: 'yellow', hidden: true });
      k.cube('conf', { at: [-3.2, 1.0, 1.1], w: 0.42, paint: 'white', hidden: true, s: 1 });
      k.cube('conf2', { at: [-3.2, 1.0, 1.1], w: 0.42, paint: 'orange', hidden: true });
      k.process('app', 'node', { at: [-1.2, 2.52, -0.1], w: 1.5, hidden: true });
      k.image('m', ['base system', 'node runtime', 'other packages', 'other app'], { at: [3.2, 0, 0], w: 3.4, d: 2, h: 0.42, gap: 0.05, paint: 'teal', hidden: true });
    },
    steps: [
      {
        title: 'A stack of changes',
        text: 'Each step of a build that touches files adds one layer. A layer holds only what changed compared with the one below. Together they look like one normal file system.',
        code: sh('$ docker image history todo-app\nCREATED BY                       SIZE\nCOPY . .                         332kB\nRUN npm ci                       202MB\n(node runtime)                   ...\n(base system)                    ...', 1),
        run: (s) => s.move('l2', { y: 0.75 }, { dur: 0.6 }).move('l3', { y: 1.5 }, { dur: 0.6 }).move('l4', { y: 2.25 }, { dur: 0.6 }).then(0.7).move('l2', { y: 0.47 }, { dur: 0.6 }).move('l3', { y: 0.94 }, { dur: 0.6 }).move('l4', { y: 1.41 }, { dur: 0.6 }),
      },
      {
        title: 'Layers never change',
        text: 'Once built, a layer is fixed and identified by a hash of its contents. That is what makes it safe to share. A second image with the same base uses the very same layers on disk.',
        code: sh('$ docker image inspect --format "{{range .RootFS.Layers}}{{println .}}{{end}}" todo-app'),
        run: (s) => s.show(['m1', 'm2', 'm3', 'm4'], { from: 'drop', stagger: 0.15 }).then().set(['m1', 'm2'], { color: 'blue', glow: 0.35 }).set(['l1', 'l2'], { glow: 0.35 }).tag('m2', 'Stored once, used twice', 'good'),
      },
      {
        title: 'A container adds a writable layer',
        text: 'Starting a container puts a thin writable layer on top. Everything the app creates or changes goes there. The layers below stay read-only.',
        code: sh('$ docker run -d --name todo todo-app'),
        run: (s) => s.tag('m2', '').set(['l1', 'l2', 'm1', 'm2'], { glow: 0 }).hide(['m4', 'm3', 'm2', 'm1'], { stagger: 0.08 }).then().move('rw', { y: 1.88 }, { dur: 0.01 }).show('rw', { from: 'drop' }).then().move('app', { y: 2.3 }, { dur: 0.01 }).show('app', { from: 'drop' }).set('app', { spin: 1 }).tag('rw', 'Only this container', 'warn'),
      },
      {
        title: 'Copy-on-write',
        text: 'Reading a file finds it in whichever layer holds it. Changing it first copies the file up into the writable layer, then edits the copy. The original below is untouched.',
        code: sh('$ docker exec todo sh -c "echo debug >> /app/config.ini"\n$ docker diff todo\nC /app\nC /app/config.ini', 1),
        run: (s) => s.tag('rw', '').move(['conf', 'conf2'], { y: 1.46 }, { dur: 0.01 }).show('conf').then().tag('conf', 'config.ini', 'plain').then(0.3).show('conf2', { dur: 0.2 }).move('conf2', { y: 2.3 }, { dur: 0.9 }).then().tag('conf2', 'Changed copy', 'warn'),
      },
      {
        title: 'Remove the container',
        text: 'The writable layer goes, and with it the changed copy. The image is exactly as before. This is also why deleting a file in a later layer does not make an image smaller: the layer below still holds it.',
        code: sh('$ docker rm -f todo'),
        run: (s) => s.tag(['conf', 'conf2'], '').set('app', { spin: 0 }).hide(['conf2', 'app', 'rw'], { stagger: 0.15 }).then().pulse(['l1', 'l2', 'l3', 'l4'], { stagger: 0.1 }).tag('l4', 'Unchanged', 'good').hide('conf', { at: 0.3 }),
      },
    ],
    keep: [['docker image history IMAGE', 'The layers of an image, newest first.'], ['docker diff NAME', 'Files a container added (A), changed (C) or deleted (D).'], ['docker ps -s', 'How much each container has written.']],
    check: {
      q: 'A Dockerfile copies a 500 MB archive in one step and deletes it with RUN rm in the next. How big is the image because of it?',
      options: ['No bigger, the file is gone', 'About 500 MB bigger', 'It depends on the base image'],
      answer: 1,
      why: 'The layer that added the archive still exists. The next layer only marks the file as deleted.',
    },
  },

  'tags-and-digests': {
    summary: 'A tag is a label that can be moved to another image. A digest is a fingerprint that always means the same one.',
    view: { az: 12, el: 22 },
    scene: (k) => {
      const parts: [string, string, string, number][] = [['reg', 'docker.io', 'registry', 2.1], ['ns', 'library', 'namespace', 1.8], ['repo', 'node', 'repository', 1.5], ['tg', '24-slim', 'tag', 1.7]];
      let x = -4;
      parts.forEach(([id, t, sub, w], i) => { k.block(id, t, { at: [x + w / 2, 3, 0], w, h: 0.85, d: 0.5, sub, paint: ['slate', 'plum', 'blue', 'yellow'][i] }); x += w + 0.16; });
      k.image('a', ['base', 'node 24.1'], { at: [-2.6, 0, 0], w: 2.4, d: 1.5, h: 0.4 });
      k.image('b', ['base', 'node 24.2'], { at: [2.6, 0, 0], w: 2.4, d: 1.5, h: 0.4, paint: 'teal', hidden: true });
      k.block('t', '24-slim', { at: [-2.6, 1.05, 0.5], w: 1.5, h: 0.5, d: 0.16, paint: 'yellow', hidden: true });
      k.block('da', 'sha256:57701ab7...', { at: [-2.6, 0, 1.4], w: 2.6, h: 0.45, d: 0.2, paint: 'ink', hidden: true });
      k.block('db', 'sha256:9ed53fd3...', { at: [2.6, 0, 1.4], w: 2.6, h: 0.45, d: 0.2, paint: 'ink', hidden: true });
    },
    steps: [
      {
        title: 'The full name of an image',
        text: 'A name has up to four parts: registry, namespace, repository and tag. You can leave out most of them. "node" alone means docker.io/library/node:latest.',
        code: sh('$ docker pull node:24-slim\n# the same as\n$ docker pull docker.io/library/node:24-slim', 1, 3),
        run: (s) => s.pulse(['reg', 'ns', 'repo', 'tg'], { stagger: 0.35 }),
      },
      {
        title: 'A tag points at an image',
        text: 'A tag is a readable label for one version or variant. One image can carry several tags. Adding a tag copies nothing, it only adds another name.',
        code: sh('$ docker tag todo-app myname/todo-app:1.0'),
        view: { frame: ['a1', 'a2', 't', 'b1', 'b2'] },
        run: (s) => s.hide(['reg', 'ns', 'repo', 'tg'], { stagger: 0.06 }).then().show('t', { from: 'drop' }).then().tag('t', 'A label', 'info'),
      },
      {
        title: 'Tags move',
        text: 'When a new version is published, the maintainer moves the tag to it. The same command can give you a different image next month. latest is an ordinary tag too, not a promise of the newest version.',
        code: sh('$ docker pull node:24-slim     # in March\n$ docker pull node:24-slim     # in May: another image'),
        view: { frame: ['a1', 'a2', 't', 'b1', 'b2'] },
        run: (s) => s.tag('t', '').show(['b1', 'b2'], { from: 'drop', stagger: 0.15 }).then().move('t', { x: 2.6 }, { dur: 1.1, hop: 0.9 }).then().tag('t', 'Now points here', 'warn'),
      },
      {
        title: 'A digest never moves',
        text: 'Every image also has a digest, a hash calculated from its contents. Change one byte and the digest is different. Asking by digest always gives you exactly that image.',
        code: file('Dockerfile', 'FROM node:24-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202', 1),
        view: { frame: ['a1', 'a2', 't', 'b1', 'b2', 'da', 'db'] },
        run: (s) => s.tag('t', '').show(['da', 'db'], { from: 'rise', stagger: 0.2 }).then().pulse('da').tag('a2', 'Pinned for good', 'good'),
      },
      {
        title: 'Which one to use',
        text: 'Use a specific tag such as 24-slim while you work. Pin the digest where the result must be repeatable, such as production builds. A pinned image gets no fixes by itself, so let a tool such as Dependabot propose the updates.',
        code: file('Dockerfile', '# easy to read, may change\nFROM node:24-slim\n\n# always the same image\nFROM node:24-slim@sha256:57701ab7...', 2, 5),
        view: { frame: ['a1', 'a2', 't', 'b1', 'b2', 'da', 'db'] },
        run: (s) => s.tag('a2', 'Repeatable, you update it', 'good').tag('t', 'Convenient, updates itself', 'info'),
      },
    ],
    keep: [['docker tag SOURCE NAME:TAG', 'Give an image another name.'], ['NAME@sha256:...', 'Refer to one exact image.'], ['docker image ls --digests', 'Show the digest next to each tag.']],
    check: {
      q: 'Two servers both ran "docker pull shop:latest", a week apart. Do they have the same image?',
      options: ['Yes, the name is identical', 'Not necessarily, the tag may have moved', 'No, every pull creates a new image'],
      answer: 1,
      why: 'Compare the digests to be sure. Equal digests mean equal images.',
    },
  },

  registries: {
    summary: 'A registry stores images. You push layers to it and others pull them, and layers that are already there are never sent twice.',
    view: { az: 13, el: 22 },
    scene: (k) => {
      k.host('pc', 'Your computer', { at: [-4.6, 0, 0], w: 4.6, d: 3.6 });
      k.host('srv', 'A server', { at: [5.4, 0, 0], w: 4.6, d: 3.6 });
      k.registry('hub', 'Registry', { at: [0.3, 0, -0.4], w: 3.4, stock: false });
      k.image('i', ['node base', 'packages', 'your code'], { at: [-4.6, 0, 0], w: 2.6, d: 1.5, h: 0.4 });
      k.image('r', ['node base', 'packages', 'your code'], { at: [-0.45, 0.13, -0.3], w: 1.4, d: 1, h: 0.24, hidden: true });
      k.image('s', ['node base', 'packages', 'your code'], { at: [5.4, 0, 0], w: 2.6, d: 1.5, h: 0.4, hidden: true });
      k.icon('key', 'key', { at: [-2.9, 0, 1.1], s: 0.8, hidden: true });
      k.app('run', { at: [5.4, 0, 0], w: 3, text: 'todo', proc: 'node', hidden: true });
    },
    steps: [
      {
        title: 'Name it for its destination',
        text: 'The name decides where an image goes. Tag it with your Docker Hub user name, or with the address of another registry in front.',
        code: sh('$ docker tag todo-app myname/todo-app:1.0\n$ docker tag todo-app ghcr.io/myname/todo-app:1.0   # another registry', 1),
        run: (s) => s.tag('i3', 'myname/todo-app:1.0', 'info', { at: 0.4 }).pulse('i3', { at: 0.4 }),
      },
      {
        title: 'Sign in',
        text: 'Anyone can pull a public image without an account. To push, the registry has to know that the name belongs to you. For scripts, use an access token and not your password.',
        code: sh('$ docker login'),
        run: (s) => s.tag('i3', '').show('key', { from: 'rise' }).then().move('key', { x: -1.9, z: 0.6 }, { dur: 0.8 }).then().tag('hub', 'Signed in as myname', 'good'),
      },
      {
        title: 'Push, layer by layer',
        text: 'Docker sends each layer separately. If the registry already has one, for example a common Node base, it is not uploaded again.',
        code: sh('$ docker push myname/todo-app:1.0\n5f70bf18a086: Mounted from library/node\na3ed95caeb02: Pushed\n8b8f3a5c0e2d: Pushed\n1.0: digest: sha256:4f53cda18c2b...', 1),
        run: (s) => { s.tag('hub', '').hide('key'); s.at(0.3).show('r1').tag('r1', 'Already there', 'good', { at: 0.4 }); s.at(1.1).send(['i2', 'hub'], { shape: 'box', color: 'blue', dur: 0.9 }).show('r2', { at: 1.9 }); s.at(2.1).send(['i3', 'hub'], { shape: 'box', color: 'blue', dur: 0.9 }).show('r3', { at: 2.9 }).tag('r1', '', 'plain', { at: 2 }); },
      },
      {
        title: 'Pull it anywhere',
        text: 'Any machine that can reach the registry can now pull the image by name and run it. A private repository asks that machine to sign in first.',
        code: sh('$ docker run -d -p 3000:3000 myname/todo-app:1.0', 1),
        run: (s) => { for (const i of [1, 2, 3]) s.at((i - 1) * 0.5).send(['hub', 'srv'], { shape: 'box', color: 'blue', dur: 0.9, arc: 1.2 }).show(`s${i}`, { from: 'drop', at: (i - 1) * 0.5 + 0.8 }); s.then().hide(['s1', 's2', 's3'], { dur: 0.3 }).show('run', { from: 'rise' }).then().start('run'); },
      },
      {
        title: 'Next version, small upload',
        text: 'Change a line of code and only the top layer is new. The push sends a few kilobytes, and the server pulls only that. This is the daily benefit of layers.',
        code: sh('$ docker build -t myname/todo-app:1.1 .\n$ docker push myname/todo-app:1.1\n5f70bf18a086: Layer already exists\na3ed95caeb02: Layer already exists\nc19d3e7b7a55: Pushed', 5),
        run: (s) => s.set('i3', { color: 'orange' }, { dur: 0.4 }).then().send(['i3', 'hub'], { shape: 'box', color: 'orange', dur: 1 }).then(-0.1).set('r3', { color: 'orange' }, { dur: 0.3 }).tag('r3', 'One small layer', 'good').then().send(['hub', 'run'], { shape: 'box', color: 'orange', dur: 1 }),
      },
    ],
    keep: [['docker login', 'Sign in to Docker Hub. Add an address for another registry.'], ['docker push NAME:TAG', 'Upload the layers the registry is missing.'], ['docker pull NAME:TAG', 'Download the layers this machine is missing.']],
    check: {
      q: 'You run "docker push todo-app" and it is denied. Why?',
      options: ['The image is too big', 'Without a user name it means docker.io/library/todo-app, which is not yours', 'You must stop the container first'],
      answer: 1,
      why: 'The library namespace is reserved for Docker Official Images. Put your own user name in front.',
    },
  },

  'dockerfile-basics': {
    summary: 'A Dockerfile is a recipe. The builder reads it from top to bottom and turns the steps into an image.',
    view: { az: 13, el: 19 },
    scene: (k) => {
      k.doc('df', 'Dockerfile', DOCKERFILE, { at: [-3.4, 0, 0], w: 4.2, h: 3, size: 0.24 });
      k.host('pc', 'The image being built', { at: [2.6, 0, 0], w: 5.6, d: 3.4 });
      k.layer('b', 'node:24-slim', { at: [2.6, 0, 0], w: 3.8, d: 1.9, h: 0.5, paint: 'green', hidden: true });
      k.layer('p', 'package.json', { at: [2.6, 0.54, 0], w: 3.8, d: 1.9, h: 0.28, hidden: true });
      k.layer('n', 'npm packages', { at: [2.6, 0.86, 0], w: 3.8, d: 1.9, h: 0.5, hidden: true });
      k.layer('c', 'your code', { at: [2.6, 1.4, 0], w: 3.8, d: 1.9, h: 0.28, hidden: true });
      k.block('meta', 'start: node server.js   port: 3000', { at: [2.6, 1.78, 0.6], w: 3.6, h: 0.42, d: 0.16, paint: 'yellow', hidden: true });
    },
    steps: [
      {
        title: 'Start from a base',
        text: 'FROM picks the image you build on. Here it is a small Debian with Node 24 already installed. Almost every Dockerfile begins this way.',
        code: file('Dockerfile', DOCKERFILE, 1),
        run: (s) => s.set('df', { hl: 0 }, { dur: 0 }).send(['df', 'b'], { shape: 'box', color: 'green', dur: 0.9 }).then(-0.1).show('b', { from: 'drop' }),
      },
      {
        title: 'Install what the app needs',
        text: 'WORKDIR sets the folder for the following steps. COPY brings the package lists in, and RUN executes a command during the build. Its result is saved as a new layer.',
        code: file('Dockerfile', DOCKERFILE, 2, 3, 4),
        run: (s) => s.set('df', { hl: 1 }, { dur: 0.3 }).then(0.2).set('df', { hl: 2 }, { dur: 0.3 }).then().send(['df', 'p'], { shape: 'sheet', color: 'white', dur: 0.7 }).then(-0.1).show('p', { from: 'drop' }).set('df', { hl: 3 }, { dur: 0.3 }).then().show('n', { from: 'drop' }).then().tag('n', 'npm ci ran here', 'info'),
      },
      {
        title: 'Add your code',
        text: 'COPY . . takes the rest of your project into the image. The first dot is your folder on disk, the second is the working folder in the image.',
        code: file('Dockerfile', DOCKERFILE, 5),
        run: (s) => s.tag('n', '').set('df', { hl: 4 }, { dur: 0.3 }).then().send(['df', 'c'], { shape: 'sheet', color: 'white', dur: 0.7 }).then(-0.1).show('c', { from: 'drop' }),
      },
      {
        title: 'Say how it runs',
        text: 'EXPOSE notes which port the app listens on. It is information only and opens nothing. CMD is the command a container starts with. These two add settings, not files.',
        code: file('Dockerfile', DOCKERFILE, 6, 7),
        run: (s) => s.set('df', { hl: 5 }, { dur: 0.3 }).then(0.3).set('df', { hl: 6 }, { dur: 0.3 }).then().show('meta', { from: 'drop' }).tag('meta', 'Settings, no new files', 'warn'),
      },
      {
        title: 'Build and run',
        text: '-t names the result. The dot at the end is the folder the build may read from. After that, docker run starts your own image like any other.',
        code: sh('$ docker build -t todo-app .\n$ docker run -d -p 3000:3000 todo-app', 1, 2),
        run: (s) => s.tag('meta', '').set('df', { hl: -1 }, { dur: 0 }).pulse(['b', 'p', 'n', 'c', 'meta'], { stagger: 0.12 }).then(0).tag('meta', 'todo-app:latest', 'good'),
      },
    ],
    keep: [['FROM', 'The base image.'], ['RUN', 'Execute a command while building.'], ['CMD', 'The default command when a container starts.'], ['docker build -t NAME .', 'Build the Dockerfile in this folder.']],
    check: {
      q: 'What is the difference between RUN npm ci and CMD ["node", "server.js"]?',
      options: ['RUN happens at build time, CMD when a container starts', 'RUN is for Linux, CMD for Windows', 'There is none, both run at start'],
      answer: 0,
      why: 'The result of RUN is stored in the image once. CMD is only noted down and runs in every container.',
    },
  },

  'build-context': {
    summary: 'The builder sees only the folder you hand it. .dockerignore keeps the rest out.',
    view: { az: 16, el: 22 },
    scene: (k) => {
      k.zone('ctx', 'my-app/  (the build context)', { at: [-3.4, 0, 0.3], w: 6.4, d: 4.4, paint: 'yellow' });
      k.file('df', 'Dockerfile', { at: [-5.7, 0.06, 0.2], paint: 'sky' });
      k.folder('src', 'src', { at: [-4.1, 0.06, 0.2], w: 1.4 });
      k.folder('nm', 'node_modules', { at: [-2.3, 0.06, 0.2], w: 1.6, h: 1.5, paint: 'slate' });
      k.file('env', '.env', { at: [-0.8, 0.06, 0.2], w: 0.95, paint: 'red' });
      k.file('ig', '.dockerignore', { at: [-3.2, 0.06, 1.5], w: 1.3, h: 1, paint: 'yellow', hidden: true });
      k.file('out', '../secrets', { at: [-3.4, 0, -3.1], w: 1.2, paint: 'red' });
      k.block('bk', 'Builder', { at: [3.8, 0, 0.2], w: 3.2, h: 1.3, d: 2, paint: 'ink', sub: 'BuildKit' });
      k.gauge('g', 'Sent', { at: [6.4, 0, 0.3], paint: 'red', v: 0 });
    },
    steps: [
      {
        title: 'The dot is a folder',
        text: 'In docker build . the dot means this folder. It is the build context: the set of files the build is allowed to use. The builder runs in the daemon or elsewhere, so files have to be sent to it.',
        code: sh('$ docker build -t my-app .'),
        run: (s) => s.pulse('ctx').then().stream(['src', 'bk'], { shape: 'sheet', color: 'sand', count: 2, dur: 2 }).stream(['df', 'bk'], { shape: 'sheet', color: 'sky', count: 1, dur: 2 }).tag('bk', 'Sees only the yellow area', 'info'),
      },
      {
        title: 'Nothing outside it',
        text: 'COPY cannot reach files outside the context, not even with ../. If a build needs a file, it has to be inside the folder you pass in.',
        code: file('Dockerfile', 'COPY ../secrets /app/     # fails: outside the context', 1),
        run: (s) => s.tag('bk', '').send(['out', [0, 1.6, -1.6]], { blocked: true, shape: 'sheet', color: 'red', label: 'COPY ../secrets', dur: 1.1 }).then().tag('out', 'Out of reach', 'bad'),
      },
      {
        title: 'Everything inside it can be sent',
        text: 'COPY . . asks for the whole folder. That includes a huge node_modules from your own machine and the .env file with your passwords, which would then sit in the image.',
        code: sh('$ docker build -t my-app .\n => transferring context: 412.80MB', 2),
        run: (s) => s.tag('out', '').send(['nm', 'bk'], { shape: 'box', color: 'slate', size: 0.3, dur: 1.4 }).send(['env', 'bk'], { shape: 'sheet', color: 'red', label: '.env', at: 0.5, dur: 1.2 }).set('g', { v: 0.95 }, { dur: 1.6, ease: 'inout' }).then().tag('g', '413 MB', 'bad'),
      },
      {
        title: 'Leave things out',
        text: 'A .dockerignore file next to the Dockerfile lists what to keep away from the builder. It works much like .gitignore.',
        code: file('.dockerignore', 'node_modules\n.env\n.git\n*.log', 1, 2),
        run: (s) => s.tag('g', '').show('ig', { from: 'drop' }).then().set(['nm', 'env'], { o: 0.28 }, { dur: 0.7 }).then().tag('nm', 'Both ignored', 'plain'),
      },
      {
        title: 'Small, quick and safe',
        text: 'Now only the files you need travel. The build starts faster, secrets stay home, and a change in an ignored file no longer disturbs the cache.',
        code: sh('$ docker build -t my-app .\n => transferring context: 38.21kB', 2),
        run: (s) => s.tag(['nm', 'env'], '').set('g', { v: 0.05, color: 'green' }, { dur: 1 }).stream(['src', 'bk'], { shape: 'sheet', color: 'sand', count: 2, dur: 2 }).tag('g', '38 kB', 'good'),
      },
    ],
    keep: [['docker build .', 'Use this folder as the context.'], ['.dockerignore', 'Files the builder never receives.'], ['docker build https://github.com/user/repo.git', 'A Git repository can be the context too.']],
    check: {
      q: 'Your image contains node_modules built for Windows and the app crashes on Linux. What is the best fix?',
      options: ['Delete the folder in a later RUN step', 'Add node_modules to .dockerignore and run npm ci in the Dockerfile', 'Copy the folder twice'],
      answer: 1,
      why: 'The packages should be installed inside the image for its own system. Ignoring your local folder keeps it out.',
    },
  },

  'copy-and-workdir': {
    summary: 'WORKDIR chooses where you are, COPY brings files from your project, and ADD can also fetch and unpack.',
    view: { az: 15, el: 24 },
    scene: (k) => {
      k.zone('ctx', 'Build context', { at: [-4, 0, 0], w: 4.6, d: 4 });
      k.zone('img', 'Inside the image', { at: [3, 0, 0], w: 6.6, d: 4, paint: 'green' });
      k.file('pkg', 'package.json', { at: [-5.3, 0.06, 0.2], w: 1.35 });
      k.folder('src', 'src', { at: [-3.2, 0.06, 0.2], w: 1.5 });
      k.folder('root', '/', { at: [0.9, 0.06, -0.5], w: 1.2, paint: 'steel' });
      k.folder('app', '/app', { at: [2.8, 0.06, -0.5], w: 1.6, paint: 'yellow', hidden: true });
      k.folder('data', '/data', { at: [5, 0.06, -0.5], w: 1.6, paint: 'teal', hidden: true });
      k.file('pkg2', 'package.json', { at: [2.4, 0.06, 1], w: 1.25, h: 0.9, hidden: true });
      k.file('src2', 'src', { at: [3.6, 0.06, 1], w: 0.8, h: 0.9, paint: 'sand', hidden: true });
      k.server('web', 'web', { at: [-1.1, 0, -2.6], hidden: true, paint: 'plum' });
      k.icon('pin', 'star', { at: [0.9, 1.6, -0.5], s: 0.55, paint: 'red', text: '' });
    },
    steps: [
      {
        title: 'WORKDIR: where you stand',
        text: 'WORKDIR creates the folder if needed and makes it the current one for every following step, and for the running container. Use it in place of RUN cd, which has no effect on the next step.',
        code: file('Dockerfile', 'FROM node:24-slim\nWORKDIR /app', 2),
        run: (s) => s.show('app', { from: 'rise' }).then().move('pin', { x: 2.8 }, { dur: 0.8, hop: 0.4 }).then().tag('app', 'You are here', 'info'),
      },
      {
        title: 'COPY: from the context into the image',
        text: 'The last path is the destination, everything before it is copied. A relative destination such as ./ means the WORKDIR, so package.json lands in /app.',
        code: file('Dockerfile', 'WORKDIR /app\nCOPY package.json ./', 2),
        run: (s) => s.tag('app', '').send(['pkg', 'pkg2'], { shape: 'sheet', color: 'white', dur: 1 }).then(-0.1).show('pkg2').then().tag('pkg2', '/app/package.json', 'good'),
      },
      {
        title: 'Copying a folder copies its contents',
        text: 'COPY src ./ would spill the files straight into /app. To keep the folder, name it in the destination as well. You can set the owner in the same step.',
        code: file('Dockerfile', 'COPY src ./src\nCOPY --chown=node:node src ./src    # with an owner', 1),
        run: (s) => s.tag('pkg2', '').send(['src', 'src2'], { shape: 'sheet', color: 'sand', dur: 1 }).then(-0.1).show('src2').then().tag('src2', '/app/src', 'good'),
      },
      {
        title: 'ADD: fetch and unpack',
        text: 'ADD can do more: download a file from a web address or a Git repository, and unpack a local tar archive. --checksum makes sure you received the file you expected.',
        code: file('Dockerfile', 'ADD --checksum=sha256:270d731b... \\\n    https://example.com/data.tar.gz /data/', 1, 2),
        run: (s) => s.tag('src2', '').show('web').then().show('data', { from: 'rise' }).send(['web', 'data'], { shape: 'box', color: 'plum', label: 'data.tar.gz', dur: 1.2 }).then().tag('data', 'Checked', 'good'),
      },
      {
        title: 'Which one to use',
        text: 'Use COPY for your own files, because it does exactly one obvious thing. Use ADD when you need a remote file, a repository or an archive unpacked.',
        code: file('Dockerfile', 'WORKDIR /app\nCOPY package.json ./\nCOPY src ./src'),
        run: (s) => s.tag('data', '').tag('ctx', '', 'plain').pulse(['pkg', 'src']).tag('src', 'COPY', 'info').tag('web', 'ADD', 'info'),
      },
    ],
    keep: [['WORKDIR /app', 'Create and enter a folder.'], ['COPY src ./src', 'From the build context into the image.'], ['ADD URL DEST', 'Also accepts web addresses, Git repositories and archives.']],
    check: {
      q: 'After WORKDIR /app, where does COPY server.js ./ put the file?',
      options: ['/server.js', '/app/server.js', 'In the folder you run docker build from'],
      answer: 1,
      why: './ is relative to the current WORKDIR in the image.',
    },
  },

  'cmd-and-entrypoint': {
    summary: 'RUN works while building. ENTRYPOINT fixes the program a container runs, and CMD supplies arguments you can replace.',
    view: { az: 13, el: 21 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [1.8, 0, 0], w: 9, d: 4 });
      k.terminal('t', { at: [-5, 0, 0.5], w: 3.4, h: 2, text: '$ docker run ping-tool' });
      k.app('c', { at: [2, 0, -0.1], w: 5.2, d: 2.2, h: 1.9, text: 'ping-tool', image: 'image' });
      k.block('ep', 'ping', { in: 'c', at: [-1.2, 0.46, 0], w: 1.7, h: 0.75, d: 0.9, paint: 'ink', sub: 'ENTRYPOINT' });
      k.block('cmd', 'localhost', { in: 'c', at: [0.9, 0.46, 0], w: 2, h: 0.75, d: 0.9, paint: 'yellow', sub: 'CMD' });
      k.block('arg', 'docker.com', { at: [-5, 2.7, 0.3], w: 2, h: 0.7, d: 0.9, paint: 'orange', sub: 'your argument', hidden: true });
      k.block('sh', '/bin/sh', { in: 'c', at: [-1.2, 1.24, 0], w: 1.7, h: 0.6, d: 0.9, paint: 'plum', sub: 'ENTRYPOINT', hidden: true });
    },
    steps: [
      {
        title: 'Two halves of one command',
        text: 'When a container starts, Docker joins ENTRYPOINT and CMD into a single command line. The first is the program, the second its default arguments.',
        code: file('Dockerfile', 'FROM alpine:3.22\nENTRYPOINT ["ping", "-c", "3"]\nCMD ["localhost"]', 2, 3),
        run: (s) => s.pulse('ep', { at: 0.2 }).pulse('cmd', { at: 0.8 }).then().tag('c', 'Runs: ping -c 3 localhost', 'info').set('c', { lamp: 'green' }),
      },
      {
        title: 'Arguments replace CMD',
        text: 'Anything you write after the image name takes the place of CMD. The entrypoint stays, so the image behaves like a command with an argument.',
        code: sh('$ docker run ping-tool docker.com', 1),
        run: (s) => s.tag('c', '').set('t', { text: '$ docker run ping-tool \\\n  docker.com' }).show('arg').then().move('cmd', { y: 2.6, z: -1.4 }, { dur: 0.7 }).set('cmd', { o: 0.35 }, { dur: 0.7 }).move('arg', [2.9, 0.46, -0.1], { dur: 1.2, hop: 0.8, at: 0.9 }).then().tag('c', 'Runs: ping -c 3 docker.com', 'good'),
      },
      {
        title: 'Only CMD: easy to replace',
        text: 'Many images set just CMD, or an entrypoint that hands over to it. Then the words after the image name replace the whole command. That is how you open a shell in place of the app.',
        code: sh('$ docker run -it node:24-slim bash    # bash replaces node', 1),
        run: (s) => s.tag('c', '').set('t', { text: '$ docker run -it \\\n  node:24-slim bash' }).hide('ep').set('c', { text: 'node:24-slim' }, { dur: 0 }).set('cmd', { text: 'node', o: 1 }, { dur: 0.4 }).set('arg', { text: 'bash' }, { dur: 0 }).then().tag('c', 'Runs: bash', 'info'),
      },
      {
        title: 'Swap the program itself',
        text: '--entrypoint replaces the fixed part. It is handy for debugging an image that refuses to start.',
        code: sh('$ docker run -it --entrypoint sh ping-tool', 1),
        run: (s) => s.tag('c', '').set('t', { text: '$ docker run -it \\\n  --entrypoint sh \\\n  ping-tool' }).set('c', { text: 'ping-tool' }, { dur: 0 }).hide(['arg', 'cmd']).set('ep', { text: 'sh' }, { dur: 0 }).show('ep').then().tag('c', 'Runs: sh', 'info'),
      },
      {
        title: 'Write it as a list',
        text: 'The list form runs your program directly as PID 1. Written as plain text, it is wrapped in /bin/sh -c: variables are expanded, but signals such as docker stop may not reach your program.',
        code: file('Dockerfile', 'CMD ["node", "server.js"]    # list form: use this\nCMD node server.js           # text form: runs through a shell', 1),
        run: (s) => s.tag('c', '').set('ep', { text: 'node server.js', sub: 'PID 1' }, { dur: 0 }).set('c', { text: 'my-app' }, { dur: 0 }).then().tag('ep', 'Hears docker stop', 'good'),
      },
    ],
    keep: [['ENTRYPOINT ["prog"]', 'The fixed program.'], ['CMD ["arg"]', 'Default arguments, or the default command when there is no entrypoint.'], ['docker run --entrypoint sh IMAGE', 'Start something else for debugging.']],
    check: {
      q: 'An image has ENTRYPOINT ["curl"] and CMD ["--help"]. What does "docker run IMAGE https://example.com" run?',
      options: ['https://example.com', 'curl --help https://example.com', 'curl https://example.com'],
      answer: 2,
      why: 'Your argument replaces CMD, and the entrypoint stays in front.',
    },
  },

  'arg-and-env': {
    summary: 'ARG exists only while building. ENV stays in the image and reaches the running container.',
    view: { az: 13, el: 22 },
    scene: (k) => {
      k.zone('build', 'While building', { at: [-3.4, 0, 0], w: 6.4, d: 4.2, paint: 'yellow' });
      k.zone('run', 'While running', { at: [3.6, 0, 0], w: 6.4, d: 4.2, paint: 'green' });
      k.block('arg', 'NODE_VERSION=24', { at: [-5, 0.06, 0.7], w: 2.4, h: 0.6, d: 0.6, paint: 'orange', sub: 'ARG' });
      k.block('env', 'NODE_ENV=production', { at: [-5, 0.06, -0.8], w: 2.4, h: 0.6, d: 0.6, paint: 'blue', sub: 'ENV' });
      k.image('i', ['node:24-slim', 'your app'], { at: [-1.7, 0.06, -0.1], w: 2.3, d: 1.5, h: 0.45, hidden: true });
      k.app('c', { at: [3.6, 0.06, -0.1], w: 3.6, d: 2.1, text: 'api', proc: 'node', hidden: true });
      k.block('env2', 'NODE_ENV=production', { at: [3.6, 1.95, -0.1], w: 2.4, h: 0.5, d: 0.5, paint: 'blue', hidden: true });
    },
    steps: [
      {
        title: 'ARG: an input to the build',
        text: 'A build argument lets you change a value without editing the Dockerfile, such as which Node version to start from. It can have a default.',
        code: file('Dockerfile', 'ARG NODE_VERSION=24\nFROM node:${NODE_VERSION}-slim', 1, 2),
        run: (s) => s.send(['arg', 'i1'], { color: 'orange', dur: 0.8 }).then(-0.1).show('i1', { from: 'drop' }).then().tag('i1', 'Picks the base image', 'info'),
      },
      {
        title: 'Change it from outside',
        text: '--build-arg overrides the default for one build. Build the same file for two Node versions and you have two images to test.',
        code: sh('$ docker build --build-arg NODE_VERSION=22 -t my-api:node22 .', 1),
        run: (s) => s.tag('i1', '').set('arg', { text: 'NODE_VERSION=22' }, { dur: 0 }).pulse('arg').then().send(['arg', 'i1'], { color: 'orange', dur: 0.8 }).then().set('i1', { text: 'node:22-slim', color: 'teal' }, { dur: 0.4 }),
      },
      {
        title: 'ENV: stays in the image',
        text: 'ENV sets a variable for the later build steps and saves it in the image. Every container started from it receives the variable too.',
        code: file('Dockerfile', 'FROM node:22-slim\nENV NODE_ENV=production\nCOPY . .\nCMD ["node", "server.js"]', 2),
        run: (s) => s.show('i2', { from: 'drop' }).send(['env', 'i2'], { color: 'blue', dur: 0.8, at: 0.4 }).then().send(['i2', 'c'], { shape: 'box', color: 'blue', dur: 0.9 }).then(-0.1).show('c', { from: 'rise' }).then().start('c').show('env2', { from: 'drop' }),
      },
      {
        title: 'The argument did not come along',
        text: 'Ask the running container and only NODE_ENV is there. ARG values end with the build. If the app needs one at run time, copy it into an ENV.',
        code: sh('$ docker exec api printenv NODE_ENV\nproduction\n$ docker exec api printenv NODE_VERSION\n(nothing from your ARG)', 1, 3),
        run: (s) => s.set('arg', { o: 0.3 }, { dur: 0.6 }).tag('arg', 'Ends with the build', 'warn').tag('env2', 'Still here', 'good'),
      },
      {
        title: 'Neither is a place for secrets',
        text: 'Both can be read later from the image: ARG through its build history, ENV through docker inspect. Passwords and tokens belong in build secrets and runtime secrets, which later lessons cover.',
        code: sh('$ docker image history --no-trunc my-api:node22'),
        run: (s) => s.tag('env2', '').set('arg', { o: 1, text: 'API_TOKEN=...', color: 'bad' }, { dur: 0.3 }).tag('arg', '').then().send(['arg', 'i2'], { color: 'bad', dur: 0.9 }).then().tag('i2', 'Visible in the history', 'bad'),
      },
    ],
    keep: [['ARG NAME=default', 'A value for the build, set with --build-arg.'], ['ENV NAME=value', 'A variable saved in the image.'], ['docker run -e NAME=value', 'Overrides ENV for one container.']],
    check: {
      q: 'You want the same image to use a different database address in each environment. What do you use?',
      options: ['ARG at build time', 'An environment variable passed with docker run -e', 'A separate Dockerfile for each environment'],
      answer: 1,
      why: 'Values that change between environments belong to the container, so one image can be used everywhere.',
    },
  },

  'image-config': {
    summary: 'Besides files, an image carries a sheet of settings: ports, user, labels, health check, stop signal and more.',
    view: { az: 17, el: 20 },
    scene: (k) => {
      k.image('i', ['base', 'packages', 'your code'], { at: [-3.4, 0, 0], w: 3, d: 1.8, h: 0.5 });
      k.doc('cfg', 'Image settings', 'Cmd:\nUser:\nExposedPorts:\nLabels:\nVolumes:\nHealthcheck:\nStopSignal:', { at: [0.9, 0, -0.2], w: 4, h: 2.9, size: 0.25 });
      k.app('c', { at: [5.6, 0, 0], w: 3, text: 'web', proc: 'node', hidden: true });
      k.icon('u', 'shield', { at: [4.6, 2.3, 0], s: 0.6, paint: 'blue', hidden: true });
      k.icon('h', 'check', { at: [6.5, 2.3, 0], s: 0.6, paint: 'green', hidden: true });
      k.drum('v', '/data', { at: [5.6, 0, 1.9], w: 1.1, h: 0.8, hidden: true });
    },
    steps: [
      {
        title: 'Files and a settings sheet',
        text: 'Some instructions add no layer with files. They fill in the image\'s settings, which every container inherits and docker run can override.',
        code: sh('$ docker image inspect --format "{{json .Config}}" my-app', 1),
        run: (s) => s.pulse(['i1', 'i2', 'i3'], { stagger: 0.1 }).tag('i3', 'Files', 'info', { at: 0.5 }).tag('cfg', 'Settings', 'info', { at: 1 }),
      },
      {
        title: 'EXPOSE and LABEL: information',
        text: 'EXPOSE documents the port the app uses. It does not publish it. LABEL attaches facts such as the source repository or version, which you can filter by later.',
        code: file('Dockerfile', 'EXPOSE 3000\nLABEL org.opencontainers.image.source="https://github.com/me/app"', 1, 2),
        run: (s) => s.tag(['i3', 'cfg'], '').set('cfg', { text: 'Cmd: node server.js\nUser:\nExposedPorts: 3000/tcp\nLabels: source=github.com/me\nVolumes:\nHealthcheck:\nStopSignal:' }, { at: 0.2 }).set('cfg', { hl: 2 }, { dur: 0 }).then(0.8).set('cfg', { hl: 3 }, { dur: 0.3 }),
      },
      {
        title: 'USER: who runs it',
        text: 'USER sets the account for the following steps and for the container. Without it, processes run as root in the container.',
        code: file('Dockerfile', 'USER node', 1),
        run: (s) => s.set('cfg', { hl: 1 }, { dur: 0.3 }).set('cfg', { text: 'Cmd: node server.js\nUser: node\nExposedPorts: 3000/tcp\nLabels: source=github.com/me\nVolumes:\nHealthcheck:\nStopSignal:' }, { at: 0.3 }).then().show('c', { from: 'rise' }).then().start('c').show('u', { from: 'drop' }).tag('u', 'Not root', 'good'),
      },
      {
        title: 'VOLUME: data that lives outside',
        text: 'VOLUME marks a folder that should not live in the container. If you don\'t name a volume for it, Docker creates an anonymous one, which is easy to lose track of.',
        code: file('Dockerfile', 'VOLUME /data', 1),
        run: (s) => s.tag('u', '').set('cfg', { hl: 4 }, { dur: 0.3 }).set('cfg', { text: 'Cmd: node server.js\nUser: node\nExposedPorts: 3000/tcp\nLabels: source=github.com/me\nVolumes: /data\nHealthcheck:\nStopSignal:' }, { at: 0.3 }).then().show('v', { from: 'rise' }).then().tag('v', 'Anonymous volume', 'warn'),
      },
      {
        title: 'HEALTHCHECK and STOPSIGNAL',
        text: 'HEALTHCHECK gives Docker a command that tests whether the app works. STOPSIGNAL changes which signal docker stop sends. Both have lessons of their own.',
        code: file('Dockerfile', 'HEALTHCHECK CMD curl -f http://localhost:3000/ || exit 1\nSTOPSIGNAL SIGQUIT', 1, 2),
        run: (s) => s.tag('v', '').set('cfg', { hl: 5 }, { dur: 0.3 }).set('cfg', { text: 'Cmd: node server.js\nUser: node\nExposedPorts: 3000/tcp\nLabels: source=github.com/me\nVolumes: /data\nHealthcheck: curl -f ...\nStopSignal: SIGQUIT' }, { at: 0.3 }).then().show('h', { from: 'drop' }).tag('c', 'healthy', 'good'),
      },
    ],
    keep: [['docker image inspect IMAGE', 'All settings of an image.'], ['docker run --user, --health-cmd, --stop-signal', 'Override them for one container.'], ['docker image ls --filter label=KEY', 'Find images by label.']],
    check: {
      q: 'A Dockerfile has EXPOSE 3000. You start it with "docker run -d my-app". Can your browser open localhost:3000?',
      options: ['Yes, EXPOSE opens the port', 'No, you still need -p 3000:3000', 'Only on Linux'],
      answer: 1,
      why: 'EXPOSE is documentation. Publishing happens with -p when you create the container.',
    },
  },

  'build-cache': {
    summary: 'The builder reuses every step whose inputs have not changed. After the first change, all later steps run again.',
    view: { az: 14, el: 19 },
    scene: (k) => {
      k.doc('df', 'Dockerfile', 'FROM node:24-slim\nWORKDIR /app\nCOPY . .\nRUN npm ci\nCMD ["node", "server.js"]', { at: [-4, 0, 0], w: 4, h: 2.6, size: 0.24 });
      const rows: [string, string, number][] = [['a', 'FROM node:24-slim', 0], ['b', 'WORKDIR /app', 0.6], ['c', 'COPY . .', 1.2], ['d', 'RUN npm ci', 1.8]];
      for (const [id, t, y] of rows) k.layer(id, t, { at: [1.6, y, 0], w: 3.8, d: 1.7, h: 0.5, hidden: true });
      k.gauge('t', 'Time', { at: [5, 0, 0.2], h: 2.2, paint: 'orange' });
      k.file('f', 'server.js', { at: [-1.4, 0, 1.6], w: 1.2, h: 1, hidden: true });
    },
    steps: [
      {
        title: 'The first build does everything',
        text: 'Nothing is cached yet, so each step runs and its result is stored. Installing the packages takes most of the time.',
        code: sh('$ docker build -t my-app .\n[+] Building 41.2s (9/9) FINISHED', 1),
        run: (s) => { s.set('t', { v: 0.9 }, { dur: 2.6, ease: 'linear', at: 0.2 }); ['a', 'b', 'c', 'd'].forEach((id, i) => s.set('df', { hl: i }, { dur: 0.1, at: i * 0.45 }).show(id, { from: 'drop', at: i * 0.45 + 0.1 })); s.set('d', { color: 'orange' }, { at: 1.9 }).tag('t', '41 seconds', 'plain', { at: 2.8 }).set('d', { color: 'blue' }, { at: 2.8 }); },
      },
      {
        title: 'Build again: all cached',
        text: 'Same Dockerfile, same files. The builder finds a stored result for every step and is done almost at once.',
        code: sh('$ docker build -t my-app .\n => CACHED [2/4] WORKDIR /app\n => CACHED [3/4] COPY . .\n => CACHED [4/4] RUN npm ci\n[+] Building 0.6s (9/9) FINISHED', 2, 3, 4),
        run: (s) => s.tag('t', '').set('df', { hl: -1 }, { dur: 0 }).set('t', { v: 0 }, { dur: 0.3 }).then().set(['a', 'b', 'c', 'd'], { color: 'green' }, { stagger: 0.12, dur: 0.25 }).set('t', { v: 0.03 }).then().tag('d', 'CACHED', 'good').tag('t', '0.6 seconds', 'good'),
      },
      {
        title: 'Change one line of code',
        text: 'For COPY the builder compares the files themselves. server.js is different now, so that step no longer matches what is stored.',
        code: sh('$ nano server.js\n$ docker build -t my-app .', 2),
        run: (s) => s.tag(['t', 'd'], '').show('f', { from: 'rise' }).set('f', { color: 'orange' }, { at: 0.6 }).then().send(['f', 'c'], { shape: 'sheet', color: 'orange', dur: 0.9 }).then().set('c', { color: 'red' }, { dur: 0.3 }).tag('c', 'No match', 'bad'),
      },
      {
        title: 'Everything above it falls',
        text: 'Each layer builds on the one before, so once a step has to run again, every later step runs again too. npm ci repeats, although the packages did not change.',
        code: sh(' => CACHED [2/4] WORKDIR /app\n => [3/4] COPY . .                 0.1s\n => [4/4] RUN npm ci              38.4s', 3),
        run: (s) => s.tag('c', '').hide(['d', 'c'], { stagger: 0.12 }).then().show('c', { from: 'drop' }).set('c', { color: 'orange' }).then().set('d', { color: 'orange' }, { dur: 0.01 }).show('d', { from: 'drop' }).set('t', { v: 0.85 }, { dur: 1.6 }).then().tag('t', '39 s again', 'bad').tag('d', 'Runs again for nothing', 'warn'),
      },
      {
        title: 'What RUN looks at',
        text: 'For RUN only the text of the command counts. apt-get update from last month stays cached even if newer packages exist. Use --no-cache, or --pull for a fresh base, when you want everything new.',
        code: sh('$ docker build --no-cache --pull -t my-app .', 1),
        run: (s) => s.tag(['t', 'd'], '').hide('f').set('t', { v: 0 }, { dur: 0.4 }).set('df', { hl: 3 }, { dur: 0.2 }).tag('d', 'Same text, same cache', 'info').set('d', { color: 'green' }),
      },
    ],
    keep: [['CACHED', 'The step was not run, its stored result was used.'], ['docker build --no-cache', 'Ignore the cache for this build.'], ['docker buildx prune', 'Delete the build cache.']],
    check: {
      q: 'Only the CMD line at the end of the Dockerfile changed. Which steps run again?',
      options: ['All of them', 'Only the ones from CMD on', 'None'],
      answer: 1,
      why: 'Steps before the first change are taken from the cache.',
    },
  },

  'cache-optimization': {
    summary: 'Put what rarely changes at the top and what changes often at the bottom.',
    view: { az: 10, el: 20 },
    scene: (k) => {
      k.zone('l', 'Slow order', { at: [-3.4, 0, 0.2], w: 5.6, d: 3.4, paint: 'red' });
      k.zone('r', 'Fast order', { at: [3.4, 0, 0.2], w: 5.6, d: 3.4, paint: 'green' });
      const L: [string, string][] = [['a', 'FROM node:24-slim'], ['b', 'COPY . .'], ['c', 'RUN npm ci']];
      const R: [string, string][] = [['p', 'FROM node:24-slim'], ['q', 'COPY package*.json ./'], ['s', 'RUN npm ci'], ['t', 'COPY . .']];
      L.forEach(([id, t], i) => k.layer(id, t, { at: [-4.1, 0.06 + i * 0.6, 0], w: 3.6, d: 1.6, h: 0.52, paint: 'green' }));
      R.forEach(([id, t], i) => k.layer(id, t, { at: [2.7, 0.06 + i * 0.6, 0], w: 3.6, d: 1.6, h: 0.52, paint: 'green', hidden: true }));
      k.gauge('gl', 'Time', { at: [-1.5, 0.06, 0.2], paint: 'red', h: 1.9 });
      k.gauge('gr', 'Time', { at: [5.3, 0.06, 0.2], paint: 'green', h: 1.9, hidden: true });
    },
    steps: [
      {
        title: 'Your code changes most',
        text: 'Here all files are copied before the packages are installed. Every edit to any file breaks the cache at COPY, and npm ci runs again.',
        code: file('Dockerfile', 'FROM node:24-slim\nWORKDIR /app\nCOPY . .\nRUN npm ci', 3, 4),
        view: { frame: ['l', 'a', 'c', 'gl'] },
        run: (s) => s.set('b', { color: 'red' }, { at: 0.4 }).then().set('c', { color: 'orange' }).set('gl', { v: 0.92 }, { dur: 1.8 }).then().tag('gl', '39 s for each edit', 'bad'),
      },
      {
        title: 'Copy the package lists first',
        text: 'Split the copy in two. First only package.json and the lock file, then the install, then the rest of the code.',
        code: file('Dockerfile', 'FROM node:24-slim\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY . .', 3, 4, 5),
        run: (s) => s.show(['p', 'q', 's', 't'], { from: 'drop', stagger: 0.3 }).show('gr', { at: 1.2 }),
      },
      {
        title: 'Edit your code again',
        text: 'The package lists did not change, so the install stays cached. Only the last, quick copy runs. The wait drops from most of a minute to about a second.',
        code: sh(' => CACHED [3/5] COPY package*.json ./\n => CACHED [4/5] RUN npm ci\n => [5/5] COPY . .                 0.1s', 2),
        run: (s) => s.set('t', { color: 'orange' }, { at: 0.3 }).then().set('gr', { v: 0.05 }, { dur: 0.4 }).tag('s', 'CACHED', 'good').tag('gr', '1 s', 'good'),
      },
      {
        title: 'The same idea in any language',
        text: 'Python: copy requirements.txt, install, then copy the code. Go: copy go.mod and go.sum, download, then the source. Rarely changed first, often changed last.',
        code: file('Dockerfile', 'COPY requirements.txt .\nRUN pip install -r requirements.txt\nCOPY . .', 1, 2),
        run: (s) => s.tag(['s', 'gr'], '').set('q', { text: 'COPY requirements.txt .' }, { dur: 0, at: 0.3 }).set('s', { text: 'RUN pip install' }, { dur: 0, at: 0.6 }).pulse(['q', 's', 't'], { stagger: 0.25 }).tag('q', 'Changes rarely', 'info', { at: 0.9 }).tag('t', 'Changes often', 'info', { at: 1.2 }),
      },
      {
        title: 'Update and install together',
        text: 'With apt, keep update and install in one RUN. In separate steps the update stays cached while the install changes, and you get old package lists. Cleaning up in the same step keeps the layer small.',
        code: file('Dockerfile', 'RUN apt-get update && apt-get install -y --no-install-recommends \\\n    curl \\\n    git \\\n && rm -rf /var/lib/apt/lists/*', 1, 4),
        run: (s) => s.tag(['q', 't'], '').set('s', { text: 'apt-get update && install && clean' }, { dur: 0 }).pulse('s').tag('s', 'One step, one layer', 'good'),
      },
    ],
    keep: [['COPY package*.json ./ then RUN npm ci', 'Install before copying the code.'], ['.dockerignore', 'Files that don\'t matter should not break the cache.'], ['apt-get update && apt-get install', 'Always in the same RUN.']],
    check: {
      q: 'A Python image reinstalls all packages after each code edit. What do you change?',
      options: ['Use a bigger machine', 'Copy requirements.txt and install before copying the code', 'Remove the base image from the cache'],
      answer: 1,
      why: 'The install step then depends only on requirements.txt, which rarely changes.',
    },
  },

  'multi-stage-builds': {
    summary: 'Build in one image with all the tools, then copy only the result into a small one.',
    view: { az: 13, el: 20 },
    scene: (k) => {
      k.zone('s1', 'Stage "build"', { at: [-3.5, 0, 0], w: 6, d: 4, paint: 'orange' });
      k.zone('s2', 'Final stage', { at: [3.5, 0, 0], w: 6, d: 4, paint: 'green' });
      k.layer('go', 'golang: compiler and tools', { at: [-3.7, 0.06, 0], w: 4.2, d: 2, h: 0.85, paint: 'slate', hidden: true });
      k.layer('src', 'source code', { at: [-3.7, 0.95, 0], w: 4.2, d: 2, h: 0.35, paint: 'orange', hidden: true });
      k.layer('dep', 'downloaded modules', { at: [-3.7, 1.34, 0], w: 4.2, d: 2, h: 0.45, paint: 'orange', hidden: true });
      k.cube('bin', { at: [-3.7, 1.85, 0], w: 1.1, h: 0.6, d: 0.8, paint: 'yellow', text: 'server', hidden: true });
      k.layer('base', 'small base image', { at: [3.3, 0.06, 0], w: 3.4, d: 2, h: 0.35, paint: 'green', hidden: true });
      k.gauge('g1', 'Size', { at: [-0.9, 0.06, 0.3], paint: 'red', h: 1.9, hidden: true });
      k.gauge('g2', 'Size', { at: [5.8, 0.06, 0.3], paint: 'green', h: 1.9, hidden: true });
    },
    steps: [
      {
        title: 'Building needs a lot of tools',
        text: 'To compile a program you need a compiler, libraries and the source code. The finished program needs none of them.',
        code: file('Dockerfile', 'FROM golang:1.26 AS build\nWORKDIR /src\nCOPY . .\nRUN CGO_ENABLED=0 go build -o /bin/server .', 1, 4),
        view: { frame: ['s1', 'go', 'bin', 'g1'] },
        run: (s) => s.show(['go', 'src', 'dep'], { from: 'drop', stagger: 0.35 }).then().show('bin', { from: 'drop' }).show('g1').set('g1', { v: 0.92 }, { dur: 0.9 }).then().tag('g1', 'About 900 MB', 'bad'),
      },
      {
        title: 'Start again with FROM',
        text: 'A second FROM begins a new stage with a clean slate. Nothing from the first one comes along by itself.',
        code: file('Dockerfile', 'FROM golang:1.26 AS build\nWORKDIR /src\nCOPY . .\nRUN CGO_ENABLED=0 go build -o /bin/server .\n\nFROM alpine:3.22', 6),
        run: (s) => s.tag('g1', '').show('base', { from: 'drop' }).then().tag('base', 'New, empty start', 'info'),
      },
      {
        title: 'Copy only the result',
        text: 'COPY --from takes files out of another stage. Here that is one compiled program, and nothing else.',
        code: file('Dockerfile', 'FROM alpine:3.22\nCOPY --from=build /bin/server /bin/server\nCMD ["/bin/server"]', 2),
        run: (s) => s.tag('base', '').move('bin', [3.3, 0.45, 0], { dur: 1.4, hop: 0.9 }).then().tag('bin', 'The only thing that crosses', 'good'),
      },
      {
        title: 'Only the last stage is shipped',
        text: 'The compiler, the source and the modules stay behind. The image is a fraction of the size, downloads faster and gives an attacker much less to work with.',
        code: sh('$ docker build -t server .\n$ docker image ls server\nIMAGE           ID             DISK USAGE\nserver:latest   7f2c1a90d3be   21.4MB', 4),
        run: (s) => s.tag('bin', '').set(['go', 'src', 'dep'], { o: 0.22 }).show('g2').set('g2', { v: 0.05 }).then().tag('g2', 'About 20 MB', 'good').tag('dep', 'Left behind', 'plain'),
      },
      {
        title: 'Stop at any stage',
        text: 'Stages have names, so one Dockerfile can serve several needs: a test stage, a development stage with live reload, and the final one. --target picks where to stop.',
        code: sh('$ docker build --target build -t server:dev .', 1),
        run: (s) => s.tag(['g2', 'dep'], '').set(['go', 'src', 'dep'], { o: 1 }).set(['base', 'bin'], { o: 0.3 }).then().tag('dep', '--target build', 'info'),
      },
    ],
    keep: [['FROM image AS name', 'Start a named stage.'], ['COPY --from=name SRC DEST', 'Take files from another stage or image.'], ['docker build --target name', 'Build up to that stage.']],
    check: {
      q: 'The first stage contains a private key that was used to download code. Is it in the final image?',
      options: ['Yes, all stages are included', 'No, unless you copy it over', 'Only if the image is pushed'],
      answer: 1,
      why: 'Only the last stage becomes the image. Build secrets are still the better way to use a key, because the build cache keeps the first stage.',
    },
  },

  'base-images': {
    summary: 'The base decides size, tools and how many security updates you will chase. Smaller usually means less to worry about.',
    view: { az: 10, el: 17 },
    scene: (k) => {
      const rows: [string, string, number, string, string][] = [['full', 'node:24', 3, 'slate', '~1.1 GB'], ['slim', 'node:24-slim', 1.05, 'blue', '~240 MB'], ['alp', 'node:24-alpine', 0.78, 'teal', '~160 MB'], ['dhi', 'dhi.io/node', 0.66, 'green', 'minimal'], ['scr', 'scratch', 0.12, 'yellow', '0 bytes']];
      rows.forEach(([id, t, h, paint, sub], i) => {
        const x = -5.2 + i * 2.6;
        k.block(id, '', { at: [x, 0.42, 0], w: 2, h, d: 1.5, paint, hidden: i > 0 });
        k.block(id + 't', t, { at: [x, 0, 0], w: 2.3, h: 0.4, d: 1.8, paint: 'ink', hidden: i > 0, size: 0.24 });
        void sub;
      });
      k.icon('b1', 'bug', { at: [-5.7, 3.42, 0.2], s: 0.6, paint: 'red', hidden: true });
      k.icon('b2', 'bug', { at: [-4.7, 3.42, 0.2], s: 0.6, paint: 'red', hidden: true });
    },
    steps: [
      {
        title: 'The full image',
        text: 'node:24 contains a complete Debian with compilers and many tools. Handy while you develop, but large, and every tool in it is something that may need a security fix.',
        code: file('Dockerfile', 'FROM node:24', 1),
        run: (s) => s.show(['b1', 'b2'], { from: 'drop', stagger: 0.2, at: 0.3 }).then().tag('full', 'More tools, more to patch', 'warn'),
      },
      {
        title: 'slim: the usual choice',
        text: 'The slim variants keep the same Debian but leave out most extras. Most apps run on them without changes, at a fraction of the size.',
        code: file('Dockerfile', 'FROM node:24-slim', 1),
        run: (s) => s.tag('full', '').show(['slimt', 'slim'], { from: 'drop', stagger: 0.15 }).then().tag('slim', 'A good default', 'good'),
      },
      {
        title: 'alpine: very small, a little different',
        text: 'Alpine is a tiny distribution with its own C library, musl. Some programs that ship ready-made binaries expect glibc and need extra care there.',
        code: file('Dockerfile', 'FROM node:24-alpine', 1),
        run: (s) => s.tag('slim', '').show(['alpt', 'alp'], { from: 'drop', stagger: 0.15 }).then().tag('alp', 'Uses musl, test your app', 'info'),
      },
      {
        title: 'Hardened images: only what runs',
        text: 'Docker Hardened Images contain little beyond the runtime, often not even a shell, and are kept patched. You need a free Docker account to pull them.',
        code: sh('$ docker login dhi.io'),
        run: (s) => s.tag('alp', '').show(['dhit', 'dhi'], { from: 'drop', stagger: 0.15 }).then().tag('dhi', 'Small and kept patched', 'good'),
      },
      {
        title: 'scratch: nothing at all',
        text: 'scratch is an empty start for programs that need no other files, such as a static Go binary. Whichever base you choose, take it from a source you trust and rebuild regularly to pick up fixes.',
        code: file('Dockerfile', 'FROM scratch\nCOPY --from=build /bin/server /server\nENTRYPOINT ["/server"]', 1),
        run: (s) => s.tag('dhi', '').show(['scrt', 'scr'], { from: 'drop', stagger: 0.15 }).then().tag('scr', 'Only your program', 'info'),
      },
    ],
    keep: [['node:24-slim', 'The same Debian without the extras.'], ['docker build --pull', 'Check for a newer base image before building.'], ['docker scout recommendations IMAGE', 'Suggests a better or newer base.']],
    check: {
      q: 'Your Python app runs on python:3.14 but the image is huge. What do you try first?',
      options: ['python:3.14-slim', 'scratch', 'Compressing the image with zip'],
      answer: 0,
      why: 'slim keeps the same system and libraries, so most apps work unchanged. scratch has no Python at all.',
    },
  },
};
