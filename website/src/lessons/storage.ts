import { sh, type LessonDef } from '../engine/script';

export const lessons: Record<string, LessonDef> = {
  'container-data': {
    summary: 'What an app writes inside its container disappears when the container is removed. Mounts keep data outside.',
    view: { az: 15, el: 24 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [0, 0, 0], w: 10.6, d: 4.6 });
      k.app('db', { at: [-2.4, 0, -0.1], w: 3.8, d: 2.2, h: 1.9, text: 'db', image: 'postgres image', proc: 'postgres' });
      k.layer('rw', 'writable layer', { in: 'db', at: [0, 0.42, 0], w: 3.4, d: 1.7, h: 0.12, paint: 'yellow' });
      for (let i = 0; i < 3; i++) k.cube(`r${i}`, { in: 'db', at: [-1.35 + i * 0.45, 0.55, 0.45], w: 0.36, paint: 'white', hidden: true });
      k.drum('vol', 'volume', { at: [2.5, 0, 0], w: 1.7, h: 1.2, hidden: true });
      k.folder('dir', 'your folder', { at: [4.4, 0, 0.4], w: 1.6, hidden: true });
      k.chip('ram', 'memory', { at: [0.7, 0, 1.3], w: 1.7, d: 0.9, paint: 'sky', hidden: true });
    },
    steps: [
      {
        title: 'The app writes data',
        text: 'A database stores rows in files. Without any extra options, those files land in the container\'s writable layer.',
        code: sh('$ docker run -d --name db -e POSTGRES_PASSWORD=example postgres:18'),
        view: { frame: ['db', 'pc'] },
        run: (s) => s.start('db').then().show(['r0', 'r1', 'r2'], { from: 'drop', stagger: 0.25 }).then().tag('db', 'Rows are stored in here', 'info'),
      },
      {
        title: 'Remove the container, lose the data',
        text: 'Upgrading an app means replacing its container. When the old one is removed, its writable layer is deleted with it, and so is every row.',
        code: sh('$ docker rm -f db\n$ docker run -d --name db -e POSTGRES_PASSWORD=example postgres:18', 1),
        view: { frame: ['db', 'pc'] },
        run: (s) => s.tag('db', '').hide('db', { dur: 0.6 }).then(0.3).hide(['r0', 'r1', 'r2'], { dur: 0.01 }).show('db', { from: 'drop' }).then().tag('db', 'New container, empty database', 'bad'),
      },
      {
        title: 'Keep data outside',
        text: 'A mount connects a path in the container to storage that lives elsewhere. The app writes to the same path as before, but the bytes land outside the container.',
        run: (s) => s.tag('db', '').show('vol', { from: 'rise' }).then().stream(['db.p', 'vol'], { shape: 'box', color: 'white', count: 3, size: 0.13 }).tag('vol', 'Survives the container', 'good'),
      },
      {
        title: 'Three kinds of mount',
        text: 'A volume is managed by Docker and is the usual choice for data. A bind mount is a folder of yours, ideal for source code. A tmpfs mount lives in memory and vanishes with the container.',
        code: sh('--mount type=volume,src=db-data,dst=/data\n--mount type=bind,src=./src,dst=/app/src\n--mount type=tmpfs,dst=/tmp', 1, 2, 3),
        run: (s) => s.tag('vol', 'Volume', 'good').show('dir', { from: 'rise', at: 0.3 }).tag('dir', 'Bind mount', 'info', { at: 0.8 }).show('ram', { from: 'rise', at: 0.9 }).tag('ram', 'tmpfs', 'warn', { at: 1.4 }),
      },
      {
        title: 'Now replacing is safe',
        text: 'With the data outside, containers become disposable. Remove one, start a newer version with the same mount, and it carries on where the old one stopped.',
        code: sh('$ docker run -d --name db -e POSTGRES_PASSWORD=example \\\n    -v db-data:/var/lib/postgresql postgres:18', 2),
        run: (s) => s.tag(['vol', 'dir', 'ram'], '').hide('db', { dur: 0.5 }).then(0.2).show('db', { from: 'drop' }).then().stream(['vol', 'db.p'], { shape: 'box', color: 'white', count: 3, size: 0.13 }).tag('db', 'All rows still there', 'good'),
      },
    ],
    keep: [['-v NAME:/path', 'Mount a volume, short form.'], ['--mount type=volume,src=NAME,dst=/path', 'The same, spelled out.'], ['docker inspect --format "{{json .Mounts}}" NAME', 'Which mounts a container has.']],
    check: {
      q: 'You want to edit source code on your laptop and have the container see it at once. Which mount fits?',
      options: ['A volume', 'A bind mount', 'A tmpfs mount'],
      answer: 1,
      why: 'A bind mount shows a folder of your machine inside the container, so both sides see the same files.',
    },
  },

  volumes: {
    summary: 'A volume is storage that Docker looks after. It has its own name and its own life, apart from any container.',
    view: { az: 14, el: 24 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [0, 0, 0], w: 11, d: 5 });
      k.drum('v', 'db-data', { at: [0, 0, -1.1], w: 2, h: 1.35, hidden: true });
      k.app('a', { at: [-3.3, 0, 0.6], w: 3.2, d: 2, text: 'db', sub: 'postgres:18.1', proc: 'postgres', hidden: true });
      k.app('b', { at: [3.3, 0, 0.6], w: 3.2, d: 2, text: 'db', sub: 'postgres:18.2', proc: 'postgres', paint: 'blue', hidden: true });
      k.wire('wa', ['a', 'top'], ['v', 'top'], { arc: 0.6, r: 0.07, paint: 'green', v: 0, hidden: true });
      k.wire('wb', ['b', 'top'], ['v', 'top'], { arc: 0.6, r: 0.07, paint: 'green', v: 0, hidden: true });
      for (let i = 0; i < 4; i++) k.cube(`d${i}`, { in: 'v', at: [-0.45 + (i % 2) * 0.5, 1.37, -0.25 + Math.floor(i / 2) * 0.45], w: 0.34, paint: 'white', hidden: true });
    },
    steps: [
      {
        title: 'Create a volume',
        text: 'Give it a name you will recognise. Docker keeps the files in its own area on the host, so you don\'t have to think about paths or permissions.',
        code: sh('$ docker volume create db-data\n$ docker volume ls\nDRIVER    VOLUME NAME\nlocal     db-data', 1),
        run: (s) => s.show('v', { from: 'drop' }).then().tag('v', 'Empty volume', 'info'),
      },
      {
        title: 'Mount it into a container',
        text: 'The source is the volume, the destination is a path in the container. If the volume does not exist yet, Docker creates it. An empty volume is first filled with the files the image has at that path.',
        code: sh('$ docker run -d --name db -e POSTGRES_PASSWORD=example \\\n    --mount type=volume,src=db-data,dst=/var/lib/postgresql \\\n    postgres:18.1', 2),
        run: (s) => s.tag('v', '').show('a', { from: 'rise' }).then().set('wa', { s: 1 }, { dur: 0.01 }).set('wa', { v: 1 }, { dur: 0.6 }).then().start('a').send(['wa'], { shape: 'box', color: 'white', dur: 0.7 }).then(-0.1).show(['d0', 'd1', 'd2', 'd3'], { from: 'drop', stagger: 0.15 }),
      },
      {
        title: 'Remove the container',
        text: 'The container is gone, the volume is not. Docker never deletes a named volume by itself.',
        code: sh('$ docker rm -f db\n$ docker volume ls\nDRIVER    VOLUME NAME\nlocal     db-data', 1),
        run: (s) => s.stop('a', { dur: 0.3 }).set('wa', { v: 0 }, { dur: 0.4 }).then().hide(['a', 'wa'], { dur: 0.5 }).then().pulse('v').tag('v', 'Still here, with the data', 'good'),
      },
      {
        title: 'Attach it to the next one',
        text: 'Start a newer version with the same volume and it finds everything in place. This is how you update a database without losing anything.',
        code: sh('$ docker run -d --name db -e POSTGRES_PASSWORD=example \\\n    --mount type=volume,src=db-data,dst=/var/lib/postgresql \\\n    postgres:18.2', 2, 3),
        run: (s) => s.tag('v', '').show('b', { from: 'rise' }).then().set('wb', { s: 1 }, { dur: 0.01 }).set('wb', { v: 1 }, { dur: 0.6 }).then().start('b').stream(['wb'], { shape: 'box', color: 'white', count: 2, size: 0.13 }).tag('b', 'Same data, newer version', 'good'),
      },
      {
        title: 'Share or protect it',
        text: 'Several containers can mount one volume. Add readonly for those that should only look, for example a web server serving files that another container writes.',
        code: sh('$ docker run -d --mount type=volume,src=site,dst=/usr/share/nginx/html,readonly nginx', 1),
        run: (s) => s.tag('b', '').set('a', { text: 'web', sub: 'nginx' }, { dur: 0 }).set('a.p', { text: 'nginx' }, { dur: 0 }).set('v', { text: 'site' }, { dur: 0 }).set('b', { text: 'builder', sub: 'writes files' }, { dur: 0 }).set('b.p', { text: 'node' }, { dur: 0 }).show('a', { from: 'rise' }).then().set('wa', { s: 1 }, { dur: 0.01 }).set('wa', { v: 1 }, { dur: 0.5 }).then().start('a').tag('a', 'readonly', 'info').stream([['wb', 'fwd'], ['wa', 'rev']], { shape: 'box', color: 'white', count: 3, size: 0.13, dur: 3 }),
      },
    ],
    keep: [['docker volume create NAME', 'Make a volume.'], ['docker volume inspect NAME', 'Where it is and which driver it uses.'], ['docker volume rm NAME', 'Delete it and its data. Works only when no container uses it.']],
    check: {
      q: 'You mount a new, empty volume at a folder that already has files in the image. What do you see in the container?',
      options: ['An empty folder', 'The files from the image, copied into the volume', 'An error'],
      answer: 1,
      why: 'Docker fills an empty volume with the content of that path. A bind mount would hide the files instead.',
    },
  },

  'bind-mounts': {
    summary: 'A bind mount shows a folder of your computer inside the container. Both sides work on the same files.',
    view: { az: 15, el: 23 },
    scene: (k) => {
      k.host('pc', 'Your computer', { at: [0, 0, 0], w: 11, d: 4.6 });
      k.folder('src', './src', { at: [-3.8, 0, 0.2], w: 2.1, h: 1.4 });
      k.file('f', 'index.js', { at: [-2.1, 0, 0.9], w: 1.1, h: 1.1 });
      k.app('web', { at: [2.8, 0, -0.1], w: 4.2, d: 2.3, h: 1.9, text: 'dev', image: 'node image' });
      k.folder('dst', '/app/src', { in: 'web', at: [-0.95, 0.44, -0.1], w: 1.5, h: 0.95, hidden: true });
      k.folder('old', '/app/src', { in: 'web', at: [-0.95, 0.44, -0.55], w: 1.5, h: 0.95, paint: 'steel' });
      k.process('p', 'node', { in: 'web', at: [0.95, 0.44, -0.2], w: 1.25, h: 0.6 });
      k.wire('w', ['src', 'top'], ['dst', 'top'], { arc: 0.7, r: 0.08, paint: 'sand', v: 0, hidden: true });
    },
    steps: [
      {
        title: 'Without a mount',
        text: 'The image contains a copy of your code from the moment you built it. Edit a file on your computer and the container knows nothing about it.',
        code: sh('$ docker run -d --name dev my-app'),
        run: (s) => s.run('web', 'p').then().set('f', { color: 'orange' }, { dur: 0.4 }).tag('f', 'Edited', 'warn').tag('old', 'Still the old copy', 'plain', { at: 1.2 }),
      },
      {
        title: 'Mount your folder over it',
        text: 'The source is a path on your computer, the destination a path in the container. The mounted folder covers whatever the image had there.',
        code: sh('$ docker run -d --name dev --mount type=bind,src=./src,dst=/app/src my-app', 1),
        run: (s) => s.tag(['f', 'old'], '').set('w', { s: 1 }, { dur: 0.01 }).set('w', { v: 1 }, { dur: 0.8 }).show('dst', { from: 'drop', at: 0.6 }).set('old', { o: 0.25 }, { at: 0.8 }).then().tag('dst', 'Your folder, live', 'good'),
      },
      {
        title: 'Edit and see it at once',
        text: 'There is one set of files, seen from two places. Save in your editor and the process in the container can reload right away, without a new build.',
        run: (s) => s.tag('dst', '').set('f', { color: 'white' }, { dur: 0.2 }).then().set('f', { color: 'green' }, { dur: 0.4 }).then().send(['w'], { shape: 'sheet', color: 'green', dur: 0.8 }).then().pulse('p').tag('p', 'Reloaded', 'good'),
      },
      {
        title: 'It works in both directions',
        text: 'The container can also change or delete your files. If it only needs to read, say so with readonly.',
        code: sh('$ docker run --mount type=bind,src=./src,dst=/app/src,readonly my-app', 1),
        run: (s) => s.tag('p', '').send([['w', 'rev']], { shape: 'sheet', color: 'red', label: 'write', blocked: true, dur: 1 }).then().tag('dst', 'readonly: writing is refused', 'info'),
      },
      {
        title: 'Volume or bind mount?',
        text: 'Use a bind mount for files you edit yourself. Use a volume for data the app produces. With Docker Desktop, volumes are also faster, because bind-mounted files have to cross into the Linux virtual machine.',
        code: sh('--mount type=bind,src=./src,dst=/app/src     # code you edit\n--mount type=volume,src=data,dst=/app/data   # data the app writes', 1, 2),
        run: (s) => s.tag('dst', '').tag('src', 'Yours', 'info').tag('web', 'Good for development', 'info').stream(['w'], { shape: 'sheet', color: 'sand', count: 2 }),
      },
    ],
    keep: [['--mount type=bind,src=PATH,dst=PATH', 'Fails if the source folder does not exist.'], ['-v ./src:/app/src', 'Short form. It creates a missing folder on the host.'], [',readonly  or  :ro', 'The container may read but not write.']],
    check: {
      q: 'You mount an empty folder at /app and the container stops with "Cannot find module /app/server.js". Why?',
      options: ['The mount hides the files the image had at /app', 'Bind mounts are read-only', 'The image was deleted'],
      answer: 0,
      why: 'A bind mount covers what was there. The files still exist in the image, but the container sees your empty folder.',
    },
  },

  'tmpfs-and-image-mounts': {
    summary: 'tmpfs keeps files in memory only. An image mount lends the files of another image, read-only.',
    view: { az: 15, el: 23 },
    scene: (k) => {
      k.host('pc', 'Linux host', { at: [0, 0, 0], w: 11.4, d: 4.8 });
      k.app('app', { at: [-0.2, 0, -0.1], w: 4, d: 2.3, h: 1.9, text: 'api', image: 'small image', proc: 'api' });
      k.chip('ram', 'Memory', { at: [-4.2, 0, 0.2], w: 2.2, d: 1.2, paint: 'sky' });
      k.drum('disk', 'Disk', { at: [4.2, 0, -0.9], w: 1.4, h: 1, paint: 'slate' });
      k.cube('tok', { at: [-4.2, 0.62, 0.2], w: 0.4, paint: 'yellow', hidden: true });
      k.image('dbg', ['busybox tools'], { at: [4.1, 0, 1.1], w: 2.2, d: 1.2, h: 0.5, paint: 'teal', hidden: true });
      k.wire('w1', ['app', 'left'], ['ram', 'right'], { arc: 0.4, r: 0.07, paint: 'sky', v: 0, hidden: true });
      k.wire('w2', ['dbg1', 'left'], ['app', 'right'], { arc: 0.4, r: 0.07, paint: 'teal', v: 0, hidden: true });
      k.icon('sh', 'gear', { in: 'app', at: [1.3, 0.5, 0.2], paint: 'teal', s: 0.6, hidden: true });
    },
    steps: [
      {
        title: 'Some files should not last',
        text: 'Session data, caches and unpacked secrets are only needed while the app runs. Writing them to disk is slower and leaves traces.',
        run: (s) => s.start('app').then().stream(['app.p', 'disk'], { shape: 'box', color: 'yellow', count: 2, size: 0.13 }).tag('disk', 'Stays on disk', 'warn'),
      },
      {
        title: 'tmpfs: a folder in memory',
        text: 'A tmpfs mount gives the container a folder that lives in the host\'s memory. It is quick, and it never reaches the container\'s writable layer.',
        code: sh('$ docker run -d --name api --mount type=tmpfs,dst=/run/session,tmpfs-size=64m my-api', 1),
        run: (s) => s.tag('disk', '').set('w1', { s: 1 }, { dur: 0.01 }).set('w1', { v: 1 }, { dur: 0.6 }).then().show('tok', { from: 'drop' }).then().stream(['w1'], { shape: 'box', color: 'yellow', count: 2, size: 0.13 }).tag('ram', '/run/session', 'info'),
      },
      {
        title: 'Gone when it stops',
        text: 'Stop the container and the memory is given back. Nothing is left to find. tmpfs mounts work with Linux containers and cannot be shared between containers.',
        code: sh('$ docker stop api', 1),
        run: (s) => s.tag('ram', '').stop('app').then().hide('tok').set('w1', { v: 0 }, { dur: 0.4 }).then().hide('w1', { dur: 0.05 }).tag('ram', 'Empty again', 'good'),
      },
      {
        title: 'Borrow another image\'s files',
        text: 'An image mount places the files of a second image into your container, read-only. Your own image stays small, and the extra files can be a data set, a model or debugging tools.',
        code: sh('$ docker pull busybox:musl\n$ docker run --mount type=image,src=busybox:musl,dst=/dbg my-api', 2),
        run: (s) => s.tag('ram', '').show('dbg1', { from: 'drop' }).then().set('w2', { s: 1 }, { dur: 0.01 }).set('w2', { v: 1 }, { dur: 0.6 }).then().start('app').show('sh', { from: 'drop' }).tag('dbg1', 'Mounted at /dbg', 'info'),
      },
      {
        title: 'Good to know',
        text: 'Pull the image first, because the mount does not do it for you. It needs the containerd image store, which new installations of Docker Engine use by default.',
        code: sh('docker: Error response from daemon: No such image: busybox:musl', 1),
        run: (s) => s.tag('dbg1', 'Read-only, must be pulled first', 'warn').stream(['w2'], { shape: 'box', color: 'teal', count: 2, size: 0.13 }),
      },
    ],
    keep: [['--tmpfs /tmp', 'A folder in memory, short form.'], ['--mount type=tmpfs,dst=/tmp,tmpfs-size=64m', 'The same with a size limit.'], ['--mount type=image,src=IMAGE,dst=/path', 'The files of another image, read-only.']],
    check: {
      q: 'Where should an app keep a decrypted key that it needs only while running?',
      options: ['In a volume', 'In a tmpfs mount', 'In the image'],
      answer: 1,
      why: 'tmpfs lives in memory and disappears with the container. The system may still move memory to swap, so swap is worth a thought too.',
    },
  },

  'volume-backup': {
    summary: 'Use a short-lived helper container to copy a volume into an archive, and another to put it back.',
    view: { az: 14, el: 24 },
    scene: (k) => {
      k.host('pc', 'Host A', { at: [-2.6, 0, 0], w: 8.2, d: 4.4 });
      k.host('pc2', 'Host B', { at: [5, 0, 0], w: 5.4, d: 4.4 });
      k.drum('v', 'db-data', { at: [-5.4, 0, 0], w: 1.7, h: 1.25 });
      k.app('h', { at: [-2.5, 0, 0], w: 2.8, d: 1.9, text: 'helper', sub: 'ubuntu', proc: 'tar', paint: 'slate', hidden: true });
      k.folder('dir', 'backup', { at: [0.3, 0, 0.1], w: 1.6 });
      k.cube('tar', { at: [0.3, 1.25, 0.1], w: 1.1, h: 0.42, d: 0.6, paint: 'orange', text: 'backup.tar', hidden: true });
      k.drum('v2', 'db-data', { at: [6.6, 0, 0], w: 1.7, h: 1.25, hidden: true });
      k.app('h2', { at: [4, 0, 0], w: 2.8, d: 1.9, text: 'helper', sub: 'ubuntu', proc: 'tar', paint: 'slate', hidden: true });
      k.server('nas', 'NFS', { at: [2, 0, -3], paint: 'plum', hidden: true });
    },
    steps: [
      {
        title: 'A volume is not a backup',
        text: 'A volume survives the container, but not a broken disk or a mistaken delete. You need a copy somewhere else. For databases, stop them first or use their own dump tool, so the copy is consistent.',
        code: sh('$ docker stop db'),
        run: (s) => s.tag('v', 'The only copy', 'warn', { at: 0.3 }),
      },
      {
        title: 'Send a helper',
        text: 'Start a small container that mounts both the volume and a folder of yours. It has one job, runs tar, and is removed afterwards thanks to --rm.',
        code: sh('$ docker run --rm \\\n    -v db-data:/data -v ./backup:/backup \\\n    ubuntu tar cvf /backup/backup.tar -C /data .', 2, 3),
        run: (s) => s.tag('v', '').show('h', { from: 'drop' }).then().start('h').then().send(['v', 'h.p', 'dir'], { shape: 'box', color: 'white', dur: 1.6 }).send(['v', 'h.p', 'dir'], { shape: 'box', color: 'white', dur: 1.6, at: 1.9 }).then(-0.2).show('tar', { from: 'drop' }).then().hide('h', { dur: 0.4 }).tag('tar', 'All files in one archive', 'good'),
      },
      {
        title: 'Move it to another machine',
        text: 'The archive is an ordinary file. Copy it to another disk, another server or cloud storage in any way you like.',
        code: sh('$ scp backup/backup.tar user@host-b:~/backup/'),
        run: (s) => s.tag('tar', '').move('tar', [3.4, 0, 1.3], { dur: 1.4, hop: 0.8 }).then().tag('tar', 'On host B', 'info'),
      },
      {
        title: 'Restore',
        text: 'On the other machine a second helper unpacks the archive into a new volume. The database can start there with the same data. Try this once before you need it.',
        code: sh('$ docker run --rm \\\n    -v db-data:/data -v ./backup:/backup \\\n    ubuntu tar xvf /backup/backup.tar -C /data', 3),
        run: (s) => s.tag('tar', '').show('h2', { from: 'drop' }).then().start('h2').show('v2', { from: 'rise' }).then().send(['tar', 'h2.p', 'v2'], { shape: 'box', color: 'white', dur: 1.6 }).then().hide('h2', { dur: 0.4 }).tag('v2', 'Restored', 'good'),
      },
      {
        title: 'Or keep it on shared storage',
        text: 'Volume drivers can place a volume on a network share or in the cloud, so several machines reach the same data. The local driver already supports NFS.',
        code: sh('$ docker volume create --driver local \\\n    --opt type=nfs --opt o=addr=10.0.0.10,rw \\\n    --opt device=:/exports/db nfs-data', 2),
        run: (s) => s.tag('v2', '').show('nas', { from: 'rise' }).then().stream(['v', 'nas'], { shape: 'box', color: 'green', count: 2, size: 0.13 }).stream(['v2', 'nas'], { shape: 'box', color: 'green', count: 2, size: 0.13 }).tag('nas', 'One store for both hosts', 'info'),
      },
    ],
    keep: [['docker run --rm -v VOL:/data -v ./backup:/backup ubuntu tar ...', 'The helper pattern for backup and restore.'], ['docker cp NAME:/path ./', 'Copy single files out of a container.'], ['docker volume create --driver', 'Choose where a volume really lives.']],
    check: {
      q: 'Why does the backup command mount two things?',
      options: ['One to read the data from, one to write the archive to', 'Docker requires at least two mounts', 'To make it faster'],
      answer: 0,
      why: 'The helper reads the volume at /data and writes to your folder at /backup, so the archive is left on the host when the helper is gone.',
    },
  },
};
