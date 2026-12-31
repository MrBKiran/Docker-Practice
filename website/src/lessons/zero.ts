// Start from zero: every word the rest of the course uses, explained before it is needed.

import { file, sh, type LessonDef } from '../engine/script';

const DOCKERFILE = 'FROM node:24-slim\nWORKDIR /app\nCOPY . .\nRUN npm install\nCMD ["node", "server.js"]';
const STACK = ['Linux files', 'Node.js', 'libraries', 'your app'];

export const lessons: Record<string, LessonDef> = {
  'what-a-program-needs': {
    summary: 'Before Docker makes sense, look at what one small program needs before it can run.',
    view: { az: 14, el: 24 },
    scene: (k) => {
      k.host('pc', 'Your computer', { at: [-3.2, 0, 0], w: 8.2, d: 4.2 });
      k.file('code', 'server.js', { at: [-5.9, 0, 0.6], w: 1.5, h: 1.6, paint: 'yellow' });
      k.block('node', 'Node.js', { at: [-2.6, 0, 0], w: 3.6, h: 0.55, d: 1.7, paint: 'green', hidden: true });
      k.block('lib', 'Express', { at: [-3.55, 0.58, 0], w: 1.6, h: 0.5, d: 1.5, paint: 'plum', hidden: true });
      k.block('set', 'PORT=3000', { at: [-1.7, 0.58, 0], w: 1.7, h: 0.5, d: 1.5, paint: 'sky', hidden: true });
      k.process('run', 'server.js', { at: [-2.6, 1.12, 0], w: 1.9, h: 0.75, hidden: true });
      k.host('other', 'Another computer', { at: [5.6, 0, 0], w: 6.4, d: 4.2, hidden: true });
      k.file('copy', 'server.js', { at: [5.6, 0, 0.6], w: 1.5, h: 1.6, paint: 'yellow', hidden: true });
    },
    steps: [
      {
        title: 'A program starts as a file',
        text: 'A program is a file with instructions. This one is called server.js, and its job is to answer people who visit a small website. While it lies on the disk, it does nothing.',
        code: file('server.js', "const express = require('express');\nconst app = express();\n\napp.get('/', (req, res) => res.send('Hello!'));\napp.listen(process.env.PORT);"),
        run: (s) => s.tag('code', 'Instructions in a file', 'info', { at: 0.3 }),
      },
      {
        title: 'Something has to read it',
        text: 'The file is written in JavaScript, which a computer can’t follow by itself. Node.js can: it reads the file and does what it says. A program that runs other programs like this is called a runtime.',
        code: sh('$ node --version\nv24.0.0'),
        run: (s) => s.tag('code', '').show('node', { from: 'drop' }).then().tag('node', 'The runtime', 'info'),
      },
      {
        title: 'It uses code from other people',
        text: 'Nobody writes everything alone. This program uses Express, a package that knows how to run a website. Such packages are called libraries, or dependencies, because the program depends on them. If one is missing, the program stops at once.',
        code: sh("$ node server.js\nError: Cannot find module 'express'\n$ npm install express", 2),
        run: (s) => s.tag('node', '').show('lib', { from: 'drop' }).then().tag('lib', 'A dependency', 'info'),
      },
      {
        title: 'It needs settings',
        text: 'Some things differ from place to place, such as where the database is. Programs often read them from environment variables: small named values, like PORT with the value 3000.',
        code: sh('$ export PORT=3000'),
        run: (s) => s.tag('lib', '').show('set', { from: 'drop' }).then().tag('set', 'An environment variable', 'info'),
      },
      {
        title: 'Running, it is called a process',
        text: 'Now everything is in place and you start it. The computer loads the program into memory and gives it a number. From then on it is a process, which simply means a program that is running.',
        code: sh('$ node server.js'),
        run: (s) => s.tag('set', '').show('run', { from: 'pop' }).then().set('run', { spin: 1, glow: 0.35 }).tag('run', 'A process', 'good'),
      },
      {
        title: 'The next computer has none of it',
        text: 'Copy only the file to another computer and it fails there. The runtime, the libraries and the settings have to be there too, in versions that fit together. Doing that by hand on every computer goes wrong easily, and this is what Docker takes care of.',
        code: sh('$ node server.js\nbash: node: command not found', 2),
        run: (s) => s.tag('run', '').show('other', { dur: 0.4 }).show('copy', { at: 0.3, dur: 0.3 }).then().set('copy', { color: 'bad' }).tag('copy', 'Nothing here can run it', 'bad'),
      },
    ],
    keep: [['Runtime', 'The program that runs your code, such as Node.js or Python.'], ['Dependency', 'Code from others that your program needs. Also called a library.'], ['Environment variable', 'A setting with a name and a value that a program reads when it starts.'], ['Process', 'A program that is running.']],
    check: {
      q: 'What is a process?',
      options: ['A file with instructions', 'A program that is running', 'A library that a program uses'],
      answer: 1,
      why: 'The file on the disk is only instructions. Once the computer runs them, it is a process.',
    },
  },

  'what-is-an-image': {
    summary: 'An image is one package that holds an app and everything it needs. It never changes once it is made.',
    view: { az: 18, el: 22 },
    scene: (k) => {
      k.host('pc', 'Your computer', { at: [0, 0, 0], w: 10.6, d: 4.4 });
      k.image('im', STACK, { at: [-2.6, 0, 0], w: 3.4, d: 2.1, h: 0.46, hidden: true });
      k.doc('cfg', 'notes in the image', 'start: node server.js\nport:  3000\nPORT=3000', { at: [1.5, 0, 0.3], w: 2.9, h: 1.7, size: 0.24, paint: 'orange', hidden: true });
      k.image('v2', ['Linux files', 'Node.js', 'libraries', 'your app, new'], { at: [3.1, 0, 0], w: 3.4, d: 2.1, h: 0.46, hidden: true });
    },
    steps: [
      {
        title: 'One package for everything',
        text: 'An image is a package with your app, its libraries, the runtime and the system files they stand on. Whoever has the image has all of it, in versions that fit together.',
        run: (s) => s.show(['im1', 'im2', 'im3', 'im4'], { from: 'drop', stagger: 0.35, dur: 0.6 }).then().tag('im4', 'One image', 'good'),
      },
      {
        title: 'Inside, it is a stack of layers',
        text: 'An image is made of layers, and each layer adds files to the ones below. Here the lowest holds the basic files of a small Linux system. Node.js comes on top of it, then the libraries, then your code.',
        run: (s) => s.tag('im4', '').pulse(['im1', 'im2', 'im3', 'im4'], { stagger: 0.55, at: 0.3 }).tag('im1', 'The base', 'info', { at: 0.3 }).tag('im1', '', 'plain', { at: 2.3 }).tag('im4', 'Added last', 'info', { at: 2.3 }),
      },
      {
        title: 'You rarely start from nothing',
        text: 'Other people have already made images with Linux and Node.js in them. You take one of those as your base image and add only your own files. That is why you never have to install Node.js yourself.',
        run: (s) => s.tag('im4', '').set(['im1', 'im2'], { color: 'slate' }).tag('im4', 'Grey: a ready-made base image', 'info').pulse(['im3', 'im4'], { at: 0.8, stagger: 0.3 }),
      },
      {
        title: 'It knows how to start',
        text: 'An image also carries a few notes: the command that starts the app, the port it uses and its usual settings. So you don’t have to remember them.',
        run: (s) => s.tag('im4', '').show('cfg', { from: 'rise' }).then().tag('cfg', 'Travels with the image', 'info'),
      },
      {
        title: 'It never changes',
        text: 'An image is read-only. Nobody edits it afterwards, not even the app inside. When your code changes, you make a new image next to the old one. The image that worked yesterday is still exactly the same today.',
        run: (s) => s.tag('cfg', '').hide('cfg').then(0).show(['v21', 'v22', 'v23', 'v24'], { from: 'drop', stagger: 0.12, dur: 0.5 }).then().tag('im4', 'my-app:1.0', 'plain').tag('v24', 'my-app:1.1', 'good'),
      },
      {
        title: 'It has a name and a tag',
        text: 'The name comes first, then a colon and the tag, which usually says the version: my-app:1.0. If you leave the tag out, Docker reads it as latest. An image on your disk still does nothing. To run the app, you start a container from it, and that’s the next lesson.',
        code: sh('$ docker image ls\nIMAGE              ID             DISK USAGE   CONTENT SIZE\nmy-app:1.0         5a1d0c7be2f4        257MB         62.3MB\nmy-app:1.1         c09f7a3e61bd        257MB         62.3MB', 1),
        run: (s) => s.pulse('im4', { at: 0.3 }).pulse('v24', { at: 0.9 }),
      },
    ],
    keep: [['Image', 'A read-only package with an app, its runtime, libraries, files and start command.'], ['Layer', 'One set of files in an image. Layers are stacked.'], ['Base image', 'The image that yours is built on.'], ['Tag', 'The part after the colon, usually a version. Without one it is latest.']],
    check: {
      q: 'You fixed a mistake in your code. How does the fix get into the image?',
      options: ['You open the image and edit the file in it', 'You build a new image with the fixed code', 'The image updates itself'],
      answer: 1,
      why: 'Images are read-only, so a change always means a new image.',
    },
  },

  'what-is-a-container': {
    summary: 'A container is an app that runs from an image, in a space of its own.',
    view: { az: 14, el: 24 },
    scene: (k) => {
      k.host('pc', 'Your computer', { at: [0.4, 0, 0], w: 12.4, d: 4.8 });
      k.image('im', STACK, { at: [-3.9, 0, 0.2], w: 2.7, d: 1.8, h: 0.4 });
      k.app('box', { at: [0.5, 0, 0.2], w: 3.4, d: 2.1, h: 1.9, text: 'web', proc: 'server.js', image: 'my-app', paint: 'blue', hidden: true });
      k.layer('rw', '', { in: 'box', at: [0, 0.43, 0], w: 3, d: 1.7, h: 0.1, paint: 'yellow', hidden: true });
      k.folder('mine', 'your files', { at: [4.6, 0, 0.6], w: 2, h: 1.3 });
      k.app('new', { at: [0.5, 0, 0.2], w: 3.4, d: 2.1, h: 1.9, text: 'web', proc: 'server.js', image: 'my-app', paint: 'blue', hidden: true });
    },
    steps: [
      {
        title: 'Start an image, get a container',
        text: 'With docker run you tell Docker to start an app from an image. It creates a container: the app from the image, now running, in a space of its own. The image stays where it is.',
        code: sh('$ docker run -d --name web my-app'),
        run: (s) => s.pulse('im4', { at: 0.2 }).show('box', { at: 0.5, from: 'drop', dur: 0.8 }).then().start('box').tag('box', 'A container', 'good'),
      },
      {
        title: 'It is an ordinary process',
        text: 'For your computer, the app in the container is a process like any other. There is no second operating system that has to boot first, so a container starts in about a second.',
        run: (s) => s.tag('box', '').pulse('box.p', { at: 0.3 }).tag('box.p', 'Just a process', 'info', { at: 0.3 }),
      },
      {
        title: 'It only sees its own files',
        text: 'The app sees the files that came with its image and nothing else. It can’t look into your documents, and your other programs don’t see its files. It also has a network and a host name of its own.',
        run: (s) => s.tag('box.p', '').send(['box', 'mine'], { at: 0.4, dur: 1.2, blocked: true, label: 'open' }).then().tag('mine', 'Out of its sight', 'warn'),
      },
      {
        title: 'What it writes stays with it',
        text: 'The image can’t change. So every container gets a thin layer of its own, and everything the app writes lands there. Two containers from one image never see each other’s changes.',
        view: { el: 48, frame: ['box'] },
        run: (s) => s.tag('mine', '').show('rw', { from: 'pop' }).then().tag('rw', 'Its writable layer', 'info'),
      },
      {
        title: 'You can stop it and start it again',
        text: 'A stopped container isn’t gone. It keeps its settings and the files it wrote, and docker start wakes it up again.',
        code: sh('$ docker stop web\nweb\n$ docker start web\nweb', 1, 3),
        run: (s) => s.tag('rw', '').stop('box', { at: 0.3 }).tag('box', 'Stopped', 'plain', { at: 0.5 }).start('box', { at: 2.2 }).tag('box', 'Running again', 'good', { at: 2.4 }),
      },
      {
        title: 'Remove it and it is gone',
        text: 'docker rm deletes the container and everything in its writable layer. The image is untouched, so a fresh container is one command away. Containers are made to be thrown away and replaced.',
        code: sh('$ docker rm -f web\nweb\n$ docker run -d --name web my-app', 1),
        run: (s) => s.tag('box', '').stop('box', { dur: 0.3 }).hide('rw', { at: 0.4 }).hide('box', { at: 0.6 }).then(0.3).show('new', { from: 'drop' }).then().start('new').tag('new', 'New and empty', 'info'),
      },
    ],
    keep: [['Container', 'An app running from an image, cut off from the rest of the computer.'], ['docker run', 'Creates a container from an image and starts it.'], ['docker stop, docker start', 'Stops a container, and starts it again with its files.'], ['docker rm', 'Deletes the container, but not the image.']],
    check: {
      q: 'You delete a container. What happens to the image it came from?',
      options: ['It is deleted too', 'Nothing, and you can start a new container from it', 'It keeps the files that the container wrote'],
      answer: 1,
      why: 'The image was only read. What the container wrote was in its own layer, and that layer is deleted with it.',
    },
  },

  'what-is-a-dockerfile': {
    summary: 'A Dockerfile is a text file with the steps that make an image.',
    view: { az: 10, el: 20 },
    scene: (k) => {
      k.doc('df', 'Dockerfile', DOCKERFILE, { at: [-3.9, 0, 0], w: 4.4, h: 2.9, size: 0.25 });
      k.host('pc', 'The image so far', { at: [2.9, 0, 0], w: 6.6, d: 3.6 });
      k.layer('l1', 'node:24-slim', { at: [2, 0, 0], w: 3.2, d: 2, h: 0.5, paint: 'slate', hidden: true });
      k.layer('l2', 'your files', { at: [2, 0.52, 0], w: 3.2, d: 2, h: 0.5, paint: 'blue', hidden: true });
      k.layer('l3', 'libraries', { at: [2, 1.04, 0], w: 3.2, d: 2, h: 0.5, paint: 'plum', hidden: true });
      k.folder('dir', 'your folder', { at: [-0.9, 0, 1.9], w: 1.7, h: 1.15 });
      k.block('cmd', 'start: node server.js', { at: [5, 0, 0.9], w: 2, h: 0.5, d: 1, paint: 'orange', hidden: true });
      k.app('box', { at: [2.9, 0, 0.1], w: 3.4, text: 'web', proc: 'server.js', image: 'my-app', paint: 'blue', hidden: true });
    },
    steps: [
      {
        title: 'Steps in a text file',
        text: 'You don’t put an image together by hand. You write the steps into a plain text file called Dockerfile, without an ending like .txt. Each line starts with an instruction in capital letters, and Docker follows them from top to bottom.',
        code: file('Dockerfile', DOCKERFILE),
        run: (s) => s.tag('df', 'A recipe for an image', 'info', { at: 0.3 }),
      },
      {
        title: 'FROM picks the base',
        text: 'The first line names the image to start from. node:24-slim is a small Linux system that already has Node.js.',
        code: file('Dockerfile', DOCKERFILE, 1),
        run: (s) => s.tag('df', '').set('df', { hl: 0 }, { dur: 0.2 }).show('l1', { at: 0.3, from: 'drop' }),
      },
      {
        title: 'COPY puts your files in',
        text: 'WORKDIR chooses the folder inside the image where the next steps happen. COPY takes files from your folder and puts them there. The first dot means “everything here”, the second “into the current folder of the image”.',
        code: file('Dockerfile', DOCKERFILE, 2, 3),
        run: (s) => s.set('df', { hl: 2 }, { dur: 0.2 }).send(['dir', 'l1'], { at: 0.3, dur: 1, shape: 'sheet', color: 'white', label: 'server.js' }).show('l2', { at: 1.2, from: 'drop' }),
      },
      {
        title: 'RUN does something while building',
        text: 'RUN starts a command inside the image that is being made. Here npm install fetches the libraries. It happens once, during the build, and the result is saved in the image.',
        code: file('Dockerfile', DOCKERFILE, 4),
        run: (s) => s.set('df', { hl: 3 }, { dur: 0.2 }).pulse('l2', { at: 0.3 }).show('l3', { at: 0.8, from: 'drop' }),
      },
      {
        title: 'CMD says how the app starts',
        text: 'CMD runs nothing now. It’s a note in the image: when somebody starts a container, run node server.js.',
        code: file('Dockerfile', DOCKERFILE, 5),
        run: (s) => s.set('df', { hl: 4 }, { dur: 0.2 }).show('cmd', { at: 0.3, from: 'drop' }).then().tag('cmd', 'For later', 'info'),
      },
      {
        title: 'docker build makes the image',
        text: 'Open a terminal in your folder and run docker build. -t gives the image a name, and the dot at the end says which folder to use: this one. After that you can start containers from my-app as often as you like.',
        code: sh('$ docker build -t my-app .\n$ docker run -d --name web my-app', 1),
        run: (s) => s.set('df', { hl: -1 }, { dur: 0.2 }).tag('cmd', '').tag('l3', 'my-app', 'good', { at: 0.3 }).move(['l1', 'l2', 'l3'], { x: 0.9, z: -0.7 }, { at: 1.3, dur: 0.5 }).hide(['l1', 'l2', 'l3', 'cmd'], { at: 1.9 }).tag('l3', '', 'plain', { at: 1.8 }).show('box', { at: 2.1, from: 'drop' }).then().start('box'),
      },
    ],
    keep: [['FROM', 'The image to start from.'], ['WORKDIR', 'The folder in the image where the next steps happen.'], ['COPY', 'Puts files from your folder into the image.'], ['RUN', 'Runs a command while the image is built.'], ['CMD', 'The command that runs when a container starts.']],
    check: {
      q: 'Which line is carried out when a container starts, and not while the image is built?',
      options: ['RUN npm install', 'COPY . .', 'CMD ["node", "server.js"]'],
      answer: 2,
      why: 'RUN and COPY do their work once, during the build. CMD is only noted in the image and runs each time a container starts.',
    },
  },

  'what-is-a-registry': {
    summary: 'A registry stores images, so that any computer can fetch them by name. Docker Hub is the best known.',
    view: { az: 10, el: 25 },
    scene: (k) => {
      k.host('pc', 'Your computer', { at: [-5.2, 0, 0], w: 5, d: 3.6 });
      k.registry('hub', 'Docker Hub', { at: [0.3, 0, -1.2], w: 3.4, hidden: true });
      k.host('srv', 'A server', { at: [5.8, 0, 0], w: 5, d: 3.6 });
      k.image('im', ['base', 'your app'], { at: [-5.2, 0, 0], w: 2.6, d: 1.7, h: 0.5 });
      k.image('sv', ['base', 'your app'], { at: [4.8, 0, 0], w: 2.1, d: 1.6, h: 0.45, hidden: true });
      k.app('run', { at: [7, 0, 0.1], w: 2, d: 1.7, h: 1.5, text: 'app', proc: 'app', paint: 'blue', hidden: true });
      k.block('n1', 'docker.io', { at: [-2.9, 0, 3], w: 2.3, h: 0.6, d: 1, paint: 'slate', hidden: true });
      k.block('n2', 'library/nginx', { at: [0, 0, 3], w: 3, h: 0.6, d: 1, paint: 'green', hidden: true });
      k.block('n3', 'alpine', { at: [2.7, 0, 3], w: 1.9, h: 0.6, d: 1, paint: 'yellow', hidden: true });
    },
    steps: [
      {
        title: 'Your image is only on your computer',
        text: 'You built an image, and it works. But a colleague or a server can’t reach your disk. Passing it around as a file would leave copies everywhere, and nobody would know which one is current.',
        run: (s) => s.tag('im2', 'my-app', 'plain', { at: 0.2 }).tag('srv', 'Has no image yet', 'warn', { at: 0.8 }),
      },
      {
        title: 'A registry keeps images for everyone',
        text: 'A registry is a service on the network that stores images and hands them out by name. Docker Hub is the one that Docker uses unless you name another. GitHub, Google, Amazon and many companies run their own.',
        run: (s) => s.tag(['im2', 'srv'], '').show('hub', { from: 'rise' }).then().tag('hub', 'A registry', 'info'),
      },
      {
        title: 'docker push sends it there',
        text: 'With docker push you upload an image. You need an account for that, and the image needs your user name in front, so that everybody can see whose it is.',
        code: sh('$ docker push your-name/my-app:1.0'),
        run: (s) => s.tag('hub', '').send(['im2', 'hub'], { at: 0.3, shape: 'box', color: 'blue', size: 0.3, label: 'my-app:1.0', dur: 1.5 }).then(0).pulse('hub').tag('hub', 'your-name/my-app', 'good'),
      },
      {
        title: 'docker pull fetches it',
        text: 'Any computer with Docker can now fetch the image and start it. docker pull only downloads. docker run downloads by itself when the image isn’t there yet.',
        code: sh('$ docker run -d your-name/my-app:1.0'),
        run: (s) => s.send(['hub', 'srv'], { at: 0.3, shape: 'box', color: 'blue', size: 0.3, label: 'my-app:1.0', dur: 1.5 }).then(0).show(['sv1', 'sv2'], { from: 'drop', stagger: 0.15 }).then().show('run', { from: 'drop' }).then().start('run').tag('run', 'Same app', 'good'),
      },
      {
        title: 'Most images are already there',
        text: 'Web servers, databases and programming languages are waiting on Docker Hub. Docker Official Images are looked after, documented and updated regularly, so start with those. Anyone can publish, so check who made an image before you use another one.',
        code: sh('$ docker pull nginx:alpine\n$ docker pull postgres:18\n$ docker pull python:3.14-slim'),
        run: (s) => s.tag(['run', 'hub'], '').pulse('hub', { at: 0.3 }).tag('hub', 'nginx, postgres, python …', 'info', { at: 0.3 }),
      },
      {
        title: 'Reading a full name',
        text: 'docker.io is the registry. library/nginx is the repository, which means all versions of one image. alpine is the tag that picks one of them. For official images on Docker Hub you can leave out the first part and library/, so nginx:alpine is enough.',
        code: sh('$ docker pull docker.io/library/nginx:alpine'),
        run: (s) => s.tag('hub', '').show(['n1', 'n2', 'n3'], { from: 'rise', stagger: 0.35 }).tag('n1', 'Registry', 'plain', { at: 0.6 }).tag('n2', 'Repository', 'plain', { at: 0.95 }).tag('n3', 'Tag', 'plain', { at: 1.3 }),
      },
    ],
    keep: [['Registry', 'A service that stores images. Docker Hub is the default.'], ['Repository', 'All versions of one image, under one name.'], ['docker pull', 'Downloads an image.'], ['docker push', 'Uploads an image.']],
    check: {
      q: 'You run docker run redis:8, and that image isn’t on your computer. What does Docker do?',
      options: ['It stops with an error', 'It fetches the image from Docker Hub, then starts it', 'It builds the image from your folder'],
      answer: 1,
      why: 'Without a registry in the name, Docker asks Docker Hub. docker run pulls what is missing.',
    },
  },

  'reading-a-command': {
    summary: 'Docker is used by typing commands. They all follow one pattern, and you can learn to read it in five minutes.',
    view: { az: 6, el: 26 },
    scene: (k) => {
      k.terminal('t', { at: [0, 0, -2.2], w: 5.4, h: 3, text: '$ ' , size: 0.24 });
      const p = (id: string, text: string, x: number, w: number, color: string) => k.block(id, text, { at: [x, 0, 1.5], w, h: 0.62, d: 1, paint: color, hidden: true });
      p('a', 'docker', -5.35, 1.6, 'ink'); p('b', 'run', -4, 1, 'blue'); p('c', '-d', -3.1, 0.7, 'plum'); p('e', '--name web', -1.6, 2.2, 'plum'); p('f', '-p 8080:80', 0.75, 2.4, 'plum'); p('g', 'nginx:alpine', 3.45, 2.8, 'green');
    },
    steps: [
      {
        title: 'The terminal',
        text: 'A terminal is a window where you type a command, press Enter and read the answer. The $ sign means that it’s waiting for you. In these lessons you only type what comes after the $.',
        code: sh('$ docker --version\nDocker version 29.10.2, build 57d3ebd', 1),
        run: (s) => s.set('t', { text: '$ docker --version\nDocker version 29.10.2' }, { at: 0.4 }).tag('t', 'Your terminal', 'info', { at: 0.2 }),
      },
      {
        title: 'First docker, then what to do',
        text: 'The first word is the program. The second says what it should do: run starts a container, ps lists containers, build makes an image.',
        code: sh('$ docker run -d --name web -p 8080:80 nginx:alpine'),
        run: (s) => s.tag('t', '').set('t', { text: '$ docker run -d\n  --name web\n  -p 8080:80\n  nginx:alpine' }, { at: 0.1 }).show(['a', 'b'], { at: 0.3, from: 'drop', stagger: 0.25 }).tag('a', 'The program', 'plain', { at: 0.7 }).tag('a', '', 'plain', { at: 2 }).tag('b', 'What to do', 'info', { at: 2 }),
      },
      {
        title: 'Options change how it is done',
        text: 'Words that begin with a dash are options. -d is short for --detach and lets the container run in the background, so that you get your terminal back. Short ones have one dash and long ones two.',
        run: (s) => s.tag(['a', 'b'], '').show('c', { from: 'drop' }).then().tag('c', 'An option', 'info'),
      },
      {
        title: 'Some options need a value',
        text: '--name wants a name after it, and you choose it. -p wants two port numbers with a colon between them. You’ll meet ports two lessons from now.',
        run: (s) => s.tag('c', '').show(['e', 'f'], { from: 'drop', stagger: 0.3 }).then().tag('e', 'Option and value', 'info'),
      },
      {
        title: 'Last comes the image',
        text: 'After the options comes the thing that the command is about. For docker run that’s the image. Order matters here: whatever you write after the image isn’t for Docker any more but for the program in the container.',
        code: sh('$ docker run -d --name web -p 8080:80 nginx:alpine\n$ docker run alpine echo hello'),
        run: (s) => s.tag('e', '').show('g', { from: 'drop' }).then().tag('g', 'The image', 'good'),
      },
      {
        title: 'Read the answer',
        text: 'Docker answers a start in the background with a long code: the ID of the new container. No error means that it worked. If you’re unsure about a command, add --help and it explains itself.',
        code: sh('$ docker run -d --name web -p 8080:80 nginx:alpine\n9f1c3b7e2a64d0c85e19a7f3b2d46c80e5a1f97c3d2b8e640a7c1f95d3e2b8a4\n$ docker run --help', 2, 3),
        run: (s) => s.tag('g', '').set('t', { text: '$ docker run -d …\n9f1c3b7e2a64d0c85e\n$ ' }, { at: 0.3 }).tag('t', 'It worked', 'good', { at: 0.6 }),
      },
    ],
    keep: [['docker ps', 'Lists the containers that are running.'], ['docker ps -a', 'Lists the stopped ones too.'], ['docker run --help', 'Explains a command and all its options.']],
    check: {
      q: 'In docker run -d --name db postgres:18, what is postgres:18?',
      options: ['The name of the new container', 'The image to start', 'An option'],
      answer: 1,
      why: 'The name is db, because it follows --name. The first word that is neither an option nor its value is the image.',
    },
  },

  'the-docker-parts': {
    summary: 'When you install Docker you get several programs that work together. These are their names.',
    view: { az: 14, el: 25 },
    scene: (k) => {
      k.host('pc', 'The host', { at: [0.8, 0, 0], w: 10, d: 4.4 });
      k.daemon('dd', { at: [0, 0, 0.2], hidden: true });
      k.terminal('cli', { at: [-6.7, 0, 0.7], w: 2.8, h: 1.8, text: '$ docker ps', hidden: true });
      k.app('web', { at: [3.4, 0, 0.2], w: 2.6, text: 'web', proc: 'nginx', paint: 'green', hidden: true });
      k.image('im', ['base', 'nginx'], { at: [-2.7, 0, -1], w: 1.7, d: 1.2, h: 0.36, hidden: true });
      k.wire('api', ['cli', 'right'], ['dd', 'left'], { arc: 0, paint: 'slate', hidden: true });
      k.zone('win', 'Windows or Mac', { at: [0.8, -0.49, 0.3], w: 12, d: 6.4, paint: 'yellow', hidden: true });
    },
    steps: [
      {
        title: 'The host',
        text: 'The computer that containers run on is called the host. It can be your laptop, a server in a cupboard or a rented computer in the cloud.',
        run: (s) => s.tag('pc', 'The computer itself', 'info', { at: 0.3 }),
      },
      {
        title: 'The daemon does the work',
        text: 'A daemon is a program that runs in the background without a window. Docker’s is called dockerd. It fetches images, starts containers and watches over them.',
        run: (s) => s.tag('pc', '').show('dd', { from: 'pop' }).then().tag('dd', 'The daemon', 'info').show(['im1', 'im2'], { from: 'drop', stagger: 0.15 }).show('web', { from: 'drop' }).then().start('web'),
      },
      {
        title: 'The docker command only asks',
        text: 'When you type docker ps, a small program called the client passes your question to the daemon and prints what comes back. The way they talk is called the Docker API.',
        code: sh('$ docker ps\nCONTAINER ID   IMAGE          STATUS         NAMES\n9f1c3b7e2a64   nginx:alpine   Up 2 minutes   web', 1),
        run: (s) => s.tag('dd', '').show('cli', { from: 'pop' }).show('api', { at: 0.4 }).then().send(['cli', 'dd'], { arc: 0.3, label: 'what is running?', dur: 1 }).then(0).pulse('dd').send(['dd', 'cli'], { arc: 0.3, color: 'white', label: 'web', dur: 1 }),
      },
      {
        title: 'Together they are Docker Engine',
        text: 'Daemon, API and client together make up Docker Engine. On a Linux computer that’s all you need to install.',
        run: (s) => s.pulse(['cli', 'api', 'dd'], { stagger: 0.25 }).tag('dd', 'Docker Engine', 'good', { at: 0.8 }),
      },
      {
        title: 'On Windows and Mac there is Docker Desktop',
        text: 'Linux containers need Linux underneath. Docker Desktop brings a small Linux system that runs hidden on your computer, with Docker Engine in it. You also get a window that shows your images and containers.',
        run: (s) => s.tag('dd', '').show('win').then().tag('dd', 'In a hidden Linux system', 'info'),
      },
      {
        title: 'If the daemon isn’t running',
        text: 'Then the docker command finds nobody to talk to. This message is the one that beginners see most often. Start Docker Desktop, or start the docker service on Linux, and try again.',
        code: sh('$ docker ps\nCannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?', 2),
        run: (s) => s.tag('dd', '').stop('web', { dur: 0.3 }).set('dd', { dim: 0.8 }, { at: 0.2 }).send(['cli', 'dd'], { at: 0.6, arc: 0.3, blocked: true, dur: 1 }).then().tag('cli', 'Nobody answers', 'bad'),
      },
    ],
    keep: [['Host', 'The computer that containers run on.'], ['Daemon (dockerd)', 'The background program that does the work.'], ['Client (docker)', 'The command that you type. It only passes on what you ask.'], ['Docker Desktop', 'Docker Engine plus a small Linux system and a window, for Windows, Mac and Linux.']],
    check: {
      q: 'Which part actually starts a container?',
      options: ['The docker command', 'The daemon', 'Docker Hub'],
      answer: 1,
      why: 'The command only sends the request. dockerd, the daemon, carries it out.',
    },
  },

  'ports-and-localhost': {
    summary: 'A port is a numbered door to a program. Publishing a port lets you reach an app inside a container.',
    view: { az: 8, el: 25 },
    scene: (k) => {
      k.host('pc', 'Your computer', { at: [1.2, 0, 0], w: 9, d: 4.4 });
      k.browser('br', { at: [-6, 0, 0.9], w: 3, h: 2, sub: 'localhost:8080', text: ' ' });
      k.app('web', { at: [0.3, 0, -0.5], w: 3, text: 'web', sub: 'port 80', proc: 'nginx', paint: 'green', hidden: true });
      k.app('web2', { at: [3.8, 0, -0.5], w: 3, text: 'web2', sub: 'port 80', proc: 'nginx', paint: 'blue', hidden: true });
      k.port('p1', '8080', { at: [0.3, 0, 2.2], hidden: true });
      k.port('p2', '8081', { at: [3.8, 0, 2.2], hidden: true });
    },
    steps: [
      {
        title: 'Every program has its own number',
        text: 'Many programs on one computer can answer over the network. To keep them apart, each one listens at a number, called a port. Web servers in containers often use 80 or 3000.',
        run: (s) => s.show('web', { from: 'drop' }).then().start('web').tag('web', 'Listens on port 80', 'info'),
      },
      {
        title: 'localhost means this computer',
        text: 'localhost is a name for the computer that you’re sitting at. The address http://localhost:8080 asks: who is listening on port 8080, right here?',
        run: (s) => s.tag('web', '').pulse('br', { at: 0.3 }).tag('br', 'This very computer', 'info', { at: 0.3 }),
      },
      {
        title: 'A container has its own network',
        text: 'The web server listens on port 80 of its container, not on port 80 of your computer. So at first your browser can’t reach it.',
        code: sh('$ docker run -d --name web nginx:alpine\n$ curl http://localhost:8080\ncurl: (7) Failed to connect to localhost port 8080 after 0 ms: Could not connect to server', 3),
        run: (s) => s.tag('br', '').send(['br', 'pc'], { at: 0.3, blocked: true, dur: 1.1, label: 'GET /' }).then().set('br', { text: 'refused to\nconnect' }).tag('br', 'No answer', 'bad'),
      },
      {
        title: 'Publish the port',
        text: 'With -p 8080:80 you open port 8080 on your computer and connect it to port 80 in the container. The first number is outside, the second inside. You can only set it when you create the container.',
        code: sh('$ docker rm -f web\n$ docker run -d --name web -p 8080:80 nginx:alpine', 2),
        run: (s) => s.tag('br', '').show('p1', { from: 'pop' }).then().tag('p1', '8080 leads to 80', 'info').send(['br', 'p1', 'web'], { at: 1, dur: 1.4, label: 'GET /' }).then(0).set('br', { text: 'Welcome to nginx!' }).tag('br', 'It works', 'good'),
      },
      {
        title: 'Two containers, two doors',
        text: 'Inside, both web servers can use port 80, because each has its own network. Outside they need different numbers: a port on your computer can only lead to one place.',
        code: sh('$ docker run -d --name web2 -p 8081:80 nginx:alpine\n$ docker ps --format "{{.Names}}  {{.Ports}}"\nweb2  0.0.0.0:8081->80/tcp, [::]:8081->80/tcp\nweb  0.0.0.0:8080->80/tcp, [::]:8080->80/tcp', 1),
        run: (s) => s.tag(['br', 'p1'], '').show('web2', { from: 'drop' }).show('p2', { at: 0.6 }).then().start('web2').stream(['p1', 'web'], { count: 2 }).stream(['p2', 'web2'], { count: 2 }),
      },
    ],
    keep: [['Port', 'A number at which a program answers over the network.'], ['localhost', 'The computer you are using.'], ['-p 8080:80', 'Port 8080 of the host leads to port 80 in the container.']],
    check: {
      q: 'You start a container with -p 5000:80. Which address do you open in the browser?',
      options: ['http://localhost:80', 'http://localhost:5000', 'http://localhost:5000:80'],
      answer: 1,
      why: 'The first number belongs to your computer. Docker passes what arrives there on to port 80 in the container.',
    },
  },

  'keeping-data': {
    summary: 'Files inside a container disappear with it. A volume or a bind mount keeps them outside.',
    view: { az: 14, el: 26 },
    scene: (k) => {
      k.host('pc', 'Your computer', { at: [0, 0, 0], w: 11.6, d: 5 });
      k.app('db', { at: [-3, 0, -0.6], w: 3.2, text: 'db', proc: 'database', paint: 'blue', image: 'postgres' });
      k.cube('data', { in: 'db', at: [1.05, 0.44, 0.35], s: 0.42, paint: 'yellow' });
      k.app('db2', { at: [-3, 0, -0.6], w: 3.2, text: 'db', proc: 'database', paint: 'blue', image: 'postgres', hidden: true });
      k.drum('vol', 'db-data', { at: [0.2, 0, 1.1], w: 1.7, h: 1.2, hidden: true });
      k.wire('w1', ['db2', 'right'], ['vol', 'top'], { arc: 0.5, paint: 'yellow', hidden: true });
      k.cube('kept', { at: [0.2, 1.22, 1.1], s: 0.42, paint: 'yellow', hidden: true });
      k.folder('dir', 'site', { at: [4.6, 0, 1.3], w: 1.9, h: 1.25, hidden: true });
      k.app('web', { at: [3.4, 0, -1.1], w: 3, text: 'web', proc: 'nginx', paint: 'green', hidden: true });
      k.wire('w2', ['web', 'front'], ['dir', 'top'], { arc: 0.5, paint: 'orange', hidden: true });
    },
    steps: [
      {
        title: 'The app writes into its container',
        text: 'This container runs a database. When it saves something, the file goes into the writable layer of the container, as you saw in “What a container is”.',
        run: (s) => s.start('db').pulse('data', { at: 0.5 }).tag('db', 'Your data is in here', 'info', { at: 0.5 }),
      },
      {
        title: 'Remove the container and the data is gone',
        text: 'Containers get replaced all the time, for example when a new version comes out. With the old one, everything that it wrote is deleted.',
        code: sh('$ docker rm -f db\ndb', 1),
        run: (s) => s.tag('db', '').stop('db', { dur: 0.3 }).set('data', { color: 'bad' }, { at: 0.3, dur: 0.2 }).hide('db', { at: 0.7 }).then().tag('pc', 'Container and data deleted', 'bad'),
      },
      {
        title: 'A volume keeps data outside',
        text: 'A volume is storage that Docker looks after, apart from any container. With -v db-data:/path you connect the volume called db-data to a folder in the container. What the app writes to that folder lands in the volume.',
        code: sh('$ docker run -d --name db -e POSTGRES_PASSWORD=secret -v db-data:/var/lib/postgresql postgres:18'),
        run: (s) => s.tag('pc', '').show('db2', { from: 'drop' }).show('vol', { at: 0.4, from: 'rise' }).then().start('db2').show('w1').then().send(['db2', 'vol'], { shape: 'box', dur: 0.9 }).then(0).show('kept').tag('vol', 'A volume', 'good'),
      },
      {
        title: 'The next container finds it again',
        text: 'Now you can remove the container. The volume stays, and a new container that uses the same volume continues with the same data.',
        code: sh('$ docker rm -f db\n$ docker run -d --name db -e POSTGRES_PASSWORD=secret -v db-data:/var/lib/postgresql postgres:18\n$ docker volume ls\nDRIVER    VOLUME NAME\nlocal     db-data', 2),
        run: (s) => s.tag('vol', '').stop('db2', { dur: 0.3 }).hide(['db2', 'w1'], { at: 0.4 }).tag('vol', 'Still here', 'good', { at: 0.9 }).then(0.7).show('db2', { from: 'drop' }).then().start('db2').show('w1'),
      },
      {
        title: 'A bind mount shares your own folder',
        text: 'You can also connect a folder of your computer. You edit a file with your usual editor, and the container sees the change at once. That is called a bind mount, and the part before the colon is a path instead of a name.',
        code: sh('$ docker run -d --name web -p 8080:80 -v "$(pwd)/site:/usr/share/nginx/html" nginx:alpine'),
        run: (s) => s.tag('vol', '').show('dir', { from: 'pop' }).show('web', { at: 0.3, from: 'drop' }).then().start('web').show('w2').then().send(['dir', 'web'], { shape: 'sheet', color: 'white', label: 'index.html' }).then(0).tag('dir', 'Your folder', 'info'),
      },
      {
        title: 'Which one to use',
        text: 'If the app owns the data, like a database, use a volume. If you edit the files yourself, like source code, use a bind mount.',
        run: (s) => s.tag('dir', 'You edit it: bind mount', 'info').tag('vol', 'The app owns it: volume', 'good'),
      },
    ],
    keep: [['Volume', 'Storage outside the container that Docker manages, with a name.'], ['Bind mount', 'A folder of your computer that a container can use.'], ['-v name:/path', 'Connects a volume.'], ['-v /folder:/path', 'Connects a folder.']],
    check: {
      q: 'You update your database by replacing its container. What keeps the data?',
      options: ['The image', 'A volume', 'docker stop instead of docker rm'],
      answer: 1,
      why: 'A volume exists apart from containers, so the new one picks up where the old one ended.',
    },
  },

  'apps-with-parts': {
    summary: 'Most apps are several containers. A network lets them talk, and Compose starts them all at once.',
    view: { az: 12, el: 26 },
    scene: (k) => {
      k.host('pc', 'Your computer', { at: [1.4, 0, 0], w: 10, d: 4.8 });
      k.zone('net', 'network', { at: [1.4, 0, -0.1], w: 8.4, d: 3.4, hidden: true });
      k.app('web', { at: [-0.7, 0.04, -0.2], w: 3, text: 'web', proc: 'your app', paint: 'blue', hidden: true });
      k.app('db', { at: [3.6, 0.04, -0.2], w: 3, text: 'db', proc: 'postgres', paint: 'orange', hidden: true });
      k.doc('yml', 'compose.yaml', 'services:\n  web:\n    build: .\n    ports:\n      - "8080:3000"\n  db:\n    image: postgres:18', { at: [-6, 0, 0.4], w: 3.4, h: 3, size: 0.24, hidden: true });
    },
    steps: [
      {
        title: 'One container for each part',
        text: 'A typical web app has at least two parts: the app itself and a database. Each gets a container of its own, so you can update, restart or replace one without touching the other.',
        run: (s) => s.show('web', { from: 'drop' }).show('db', { at: 0.4, from: 'drop' }).then().start(['web', 'db']).tag('web', 'The app', 'info').tag('db', 'The database', 'info'),
      },
      {
        title: 'A network connects them',
        text: 'The two are separate, so they need a way to reach each other. You create a network and put both on it. Then the app finds the database by the name of its container: db.',
        code: sh('$ docker network create shop\n$ docker run -d --name db --network shop -e POSTGRES_PASSWORD=secret postgres:18\n$ docker run -d --name web --network shop -p 8080:3000 my-app'),
        run: (s) => s.tag(['web', 'db'], '').show('net').then().send(['web', 'db'], { label: 'db, are you there?', dur: 1.2 }).then(0).send(['db', 'web'], { color: 'white', label: 'yes', dur: 0.9 }),
      },
      {
        title: 'That becomes a lot to type',
        text: 'A network, two containers, a volume, settings and ports: you would have to remember all of it, in the right order, on every computer.',
        run: (s) => s.tag('pc', 'Who remembers all these options?', 'warn', { at: 0.3 }),
      },
      {
        title: 'Compose writes it down',
        text: 'Docker Compose reads a file called compose.yaml that lists the parts of your app. Each part is called a service. The network isn’t even mentioned, because Compose always makes one.',
        code: file('compose.yaml', 'services:\n  web:\n    build: .\n    ports:\n      - "8080:3000"\n  db:\n    image: postgres:18\n    environment:\n      POSTGRES_PASSWORD: secret', 2, 6),
        run: (s) => s.tag('pc', '').hide(['web', 'db', 'net']).show('yml', { at: 0.3, from: 'rise' }).then().tag('yml', 'Your app on one page', 'info'),
      },
      {
        title: 'One command starts everything',
        text: 'docker compose up reads the file and creates what is in it. With -d it runs in the background. Change the file, run it again, and only the parts that changed are replaced.',
        code: sh('$ docker compose up -d'),
        run: (s) => s.tag('yml', '').pulse('yml').show('net', { at: 0.6 }).show(['db', 'web'], { at: 0.9, from: 'drop', stagger: 0.35 }).then().start(['web', 'db']).tag('web', 'Everything is up', 'good'),
      },
      {
        title: 'And one command removes it',
        text: 'docker compose down removes the containers and the network. Volumes stay, so your data is still there the next time.',
        code: sh('$ docker compose down'),
        run: (s) => s.tag('web', '').stop(['web', 'db'], { dur: 0.3 }).hide(['web', 'db'], { at: 0.5, stagger: 0.15 }).hide('net', { at: 1 }).then().tag('yml', 'Ready for the next time', 'plain'),
      },
    ],
    keep: [['Network', 'Lets containers talk to each other and find each other by name.'], ['Docker Compose', 'Starts an app of several containers from one file.'], ['Service', 'One part of the app in compose.yaml.']],
    check: {
      q: 'Your app and its database run in two containers on one network. How does the app find the database?',
      options: ['By the name of the database container', 'By localhost', 'They have to be in the same container'],
      answer: 0,
      why: 'Docker looks up container names on a network that you created. localhost inside a container means that container itself.',
    },
  },

  'the-whole-picture': {
    summary: 'Every word from the last ten lessons in one story: from your code to an app on a server.',
    view: { az: 8, el: 27 },
    scene: (k) => {
      k.host('pc', 'Your computer', { at: [-5.6, 0, 0], w: 7.6, d: 4.6 });
      k.folder('src', 'your code', { at: [-8.3, 0, 0.9], w: 1.6, h: 1.1 });
      k.file('df', 'Dockerfile', { at: [-8.3, 0, -0.9], w: 1.2, h: 1.3, paint: 'sky' });
      k.image('im', ['base', 'your app'], { at: [-5.8, 0, 0], w: 2, d: 1.5, h: 0.45, hidden: true });
      k.app('try', { at: [-3.3, 0, 0], w: 2.2, d: 1.8, h: 1.6, text: 'test', proc: 'app', paint: 'blue', hidden: true });
      k.registry('hub', 'Registry', { at: [1.1, 0, -1.4], w: 3 });
      k.host('srv', 'Server', { at: [6.8, 0, 0], w: 6, d: 4.6 });
      k.image('sv', ['base', 'your app'], { at: [5, 0, 0], w: 1.8, d: 1.5, h: 0.4, hidden: true });
      k.app('live', { at: [7.7, 0, 0], w: 2.6, d: 1.8, h: 1.6, text: 'app', proc: 'app', paint: 'blue', hidden: true });
      k.port('p', '80', { at: [7.7, 0, 2.3], hidden: true });
    },
    steps: [
      {
        title: 'You write code and a Dockerfile',
        text: 'On your computer there’s a folder with your code. Next to it lies a Dockerfile that says how to turn it into an image.',
        run: (s) => s.pulse('src', { at: 0.2 }).tag('df', 'How to pack it', 'info', { at: 0.6 }),
      },
      {
        title: 'Build: the Dockerfile becomes an image',
        text: 'docker build follows the steps and leaves an image: your app with its runtime and libraries, in one read-only package.',
        code: sh('$ docker build -t your-name/my-app:1.0 .'),
        run: (s) => s.tag('df', '').send(['df', 'im1'], { shape: 'sheet', color: 'white', dur: 0.8 }).send(['src', 'im1'], { at: 0.2, shape: 'box', dur: 0.8 }).show(['im1', 'im2'], { at: 0.9, from: 'drop', stagger: 0.25 }).then().tag('im2', 'my-app:1.0', 'good'),
      },
      {
        title: 'Run: the image becomes a container',
        text: 'docker run starts a container from it. You try the app on your own computer, exactly as it will run later.',
        code: sh('$ docker run -d -p 8080:3000 your-name/my-app:1.0'),
        run: (s) => s.tag('im2', '').pulse('im2').show('try', { at: 0.4, from: 'drop' }).then().start('try').tag('try', 'Works here', 'good'),
      },
      {
        title: 'Push: the image goes to the registry',
        text: 'docker push uploads the image, so that other computers can fetch it by its name.',
        code: sh('$ docker push your-name/my-app:1.0'),
        run: (s) => s.tag('try', '').send(['im2', 'hub'], { shape: 'box', color: 'blue', size: 0.3, dur: 1.4, label: 'my-app:1.0' }).then(0).pulse('hub'),
      },
      {
        title: 'Pull and run on the server',
        text: 'The server only needs Docker. It fetches the image and starts a container from it: same runtime, same libraries, same app.',
        code: sh('$ docker run -d -p 80:3000 your-name/my-app:1.0'),
        run: (s) => s.send(['hub', 'sv1'], { shape: 'box', color: 'blue', size: 0.3, dur: 1.3, label: 'my-app:1.0' }).then(0).show(['sv1', 'sv2'], { from: 'drop', stagger: 0.15 }).show('live', { from: 'drop' }).show('p').then().start('live').tag('live', 'Works there too', 'good'),
      },
      {
        title: 'A change goes the same way',
        text: 'You change the code, build version 1.1, push it, and the server replaces its container with a new one. Build, push, run: that is the heart of Docker. The rest of this course shows each part up close.',
        code: sh('$ docker build -t your-name/my-app:1.1 .\n$ docker push your-name/my-app:1.1'),
        run: (s) => s.tag('live', '').send(['src', 'im2'], { at: 0.2, shape: 'box', dur: 0.8 }).set('im2', { color: 'orange' }, { at: 1 }).send(['im2', 'hub'], { at: 1.3, shape: 'box', color: 'orange', size: 0.3, dur: 1.2, label: 'my-app:1.1' }).send(['hub', 'sv2'], { at: 2.6, shape: 'box', color: 'orange', size: 0.3, dur: 1.2, label: 'my-app:1.1' }).set('sv2', { color: 'orange' }, { at: 3.8 }).set('live', { color: 'orange' }, { at: 4 }).then().tag('live', 'Version 1.1', 'good'),
      },
    ],
    keep: [['docker build', 'Dockerfile to image.'], ['docker run', 'Image to container.'], ['docker push, docker pull', 'Image to the registry, and back.']],
    check: {
      q: 'What travels from your computer to the server?',
      options: ['The container', 'The image', 'The Dockerfile and your code'],
      answer: 1,
      why: 'The image goes through the registry. The server makes its own container from it and never needs your code or the Dockerfile.',
    },
  },
};
