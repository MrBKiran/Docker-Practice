import { file, sh, type LessonDef } from '../engine/script';

const BASIC = `services:
  web:
    build: .
    ports:
      - "3000:3000"
    depends_on:
      - db
  db:
    image: postgres:18
    environment:
      POSTGRES_PASSWORD: example
    volumes:
      - db-data:/var/lib/postgresql

volumes:
  db-data:`;

export const lessons: Record<string, LessonDef> = {
  'compose-basics': {
    summary: 'Compose describes a whole app in one file: its containers, network and storage. One command starts it all.',
    view: { az: 13, el: 23 },
    scene: (k) => {
      k.doc('f', 'compose.yaml', 'services:\n  web:\n    build: .\n    ports: ["3000:3000"]\n  db:\n    image: postgres:18\n    volumes: [db-data:...]\nvolumes:\n  db-data:', { at: [-5.2, 0, 0], w: 3.7, h: 3, size: 0.22, paint: 'plum' });
      k.host('pc', 'Docker host', { at: [2.4, 0, 0], w: 9.8, d: 5 });
      k.zone('n', 'shop_default', { at: [1.6, 0, 0.2], w: 7.6, d: 4, paint: 'teal', hidden: true });
      k.app('web', { at: [-0.4, 0.06, 0.2], w: 3, d: 1.9, text: 'shop-web-1', proc: 'node', hidden: true });
      k.app('db', { at: [3.4, 0.06, 0.2], w: 3, d: 1.9, text: 'shop-db-1', proc: 'postgres', paint: 'green', hidden: true });
      k.drum('v', 'db-data', { at: [6.2, 0, 0.2], w: 1.5, h: 1.1, hidden: true });
      k.port('p', '3000', { at: [-2.35, 0, 0.2], ry: -Math.PI / 2, s: 0.85, hidden: true });
      k.wire('w', ['db', 'top'], ['v', 'top'], { arc: 0.4, r: 0.06, paint: 'green', v: 0, hidden: true });
    },
    steps: [
      {
        title: 'Too many commands',
        text: 'A web app with a database needs a network, a volume and two docker run commands with a long list of flags. You would have to type them in the right order, on every machine.',
        code: sh('$ docker network create shop\n$ docker volume create db-data\n$ docker run -d --name db --network shop -v db-data:/var/lib/postgresql \\\n    -e POSTGRES_PASSWORD=example postgres:18\n$ docker run -d --name web --network shop -p 3000:3000 shop-web'),
        run: (s) => s.tag('pc', '').pulse('f', { at: 0.4 }).tag('f', 'Write it down once', 'info', { at: 0.6 }),
      },
      {
        title: 'Describe it in a file',
        text: 'compose.yaml lists what you want, not how to get there. Each service becomes one or more containers. Volumes and networks are named at the bottom. You keep the file in Git with your code.',
        code: file('compose.yaml', BASIC, 2, 8, 15),
        run: (s) => s.tag('f', '').set('f', { hl: 1 }, { dur: 0.1 }).then(0.5).set('f', { hl: 4 }, { dur: 0.4 }).then(0.5).set('f', { hl: 7 }, { dur: 0.4 }),
      },
      {
        title: 'docker compose up',
        text: 'Compose compares the file with what is running and creates what is missing: first the network and the volume, then the containers. -d keeps it all in the background.',
        code: sh('$ docker compose up -d\n Network shop_default    Created\n Volume shop_db-data     Created\n Container shop-db-1     Started\n Container shop-web-1    Started', 1),
        run: (s) => s.set('f', { hl: -1 }, { dur: 0 }).send(['f', 'n'], { color: 'teal', dur: 0.6 }).then(-0.1).show('n').then().show('v', { from: 'rise' }).then().show('db', { from: 'rise' }).set('w', { s: 1 }, { dur: 0.01 }).set('w', { v: 1 }, { dur: 0.5 }).then().start('db').show(['web', 'p'], { from: 'rise' }).then().start('web'),
      },
      {
        title: 'It belongs together',
        text: 'Compose groups everything into a project, named after the folder. You can look at the state and the logs of all services at once.',
        code: sh('$ docker compose ps\nNAME         SERVICE   STATUS         PORTS\nshop-db-1    db        Up 2 minutes   5432/tcp\nshop-web-1   web       Up 2 minutes   0.0.0.0:3000->3000/tcp\n$ docker compose logs -f', 1, 5),
        run: (s) => s.tag('n', 'Project "shop"', 'info').stream([[-4, 1.2, 1.4], 'p', 'web.p'], { count: 2, arc: 0.4 }).stream(['web.p', 'db.p'], { count: 2 }),
      },
      {
        title: 'docker compose down',
        text: 'down stops and removes the containers and the network. The named volume stays, so your data is there next time. Add -v only if you want to delete it as well.',
        code: sh('$ docker compose down\n$ docker compose down -v     # deletes the volumes too', 1),
        run: (s) => s.tag('n', '').stop(['web', 'db']).then().hide(['web', 'p', 'w', 'db', 'n'], { stagger: 0.15 }).then().tag('v', 'Data is kept', 'good'),
      },
    ],
    keep: [['docker compose up -d', 'Create and start everything in the file.'], ['docker compose ps / logs -f', 'State and output of all services.'], ['docker compose down', 'Stop and remove, but keep named volumes.']],
    check: {
      q: 'You run docker compose down and then up -d again. Is the database empty?',
      options: ['Yes, down deletes everything', 'No, the named volume was kept', 'Only if the image changed'],
      answer: 1,
      why: 'down removes containers and networks. Volumes are deleted only with -v.',
    },
  },

  'compose-networking': {
    summary: 'Compose creates one network for your project. Services reach each other by service name.',
    view: { az: 12, el: 27 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [0, 0, 0], w: 12.6, d: 5.6 });
      k.zone('n', 'shop_default', { at: [0, 0, 0.1], w: 11.8, d: 4.8, paint: 'teal' });
      k.zone('fr', 'front', { at: [-2.1, 0.02, 0.1], w: 7.6, d: 4.8, paint: 'sky', hidden: true });
      k.zone('ba', 'back', { at: [3.9, 0.02, 0.1], w: 4.2, d: 4.8, paint: 'green', hidden: true });
      k.app('web', { at: [-3.9, 0.08, 0.1], w: 2.9, d: 1.9, text: 'web', proc: 'nginx' });
      k.app('api', { at: [0, 0.08, 0.1], w: 2.9, d: 1.9, text: 'api', proc: 'node', paint: 'blue' });
      k.app('db', { at: [3.9, 0.08, 0.1], w: 2.9, d: 1.9, text: 'db', proc: 'postgres', paint: 'green' });
      k.port('p', '8080', { at: [-6.3, 0, 0.1], ry: -Math.PI / 2, s: 0.9 });
    },
    steps: [
      {
        title: 'One network, made for you',
        text: 'You don\'t have to define anything. Compose creates a network called after the project and connects every service to it.',
        code: file('compose.yaml', 'services:\n  web:\n    image: nginx\n    ports: ["8080:80"]\n  api:\n    build: ./api\n  db:\n    image: postgres:18'),
        run: (s) => s.start(['web', 'api', 'db'], { stagger: 0.15 }).pulse('n').tag('n', '', 'plain'),
      },
      {
        title: 'The service name is the address',
        text: 'api reaches the database at the host name db. The name stays the same however often the containers are replaced.',
        code: file('compose.yaml', '  api:\n    build: ./api\n    environment:\n      DATABASE_URL: postgres://user:pass@db:5432/shop', 4),
        run: (s) => s.stream(['web.p', 'api.p'], { count: 2, label: 'api:3000', dur: 2.2 }).stream(['api.p', 'db.p'], { count: 2, color: 'green', dur: 2.2, label: 'db:5432' }),
      },
      {
        title: 'Two kinds of port',
        text: 'In "8080:80" the first number is for your computer, the second for the container. Between services only the container\'s port counts, and it does not have to be published.',
        code: file('compose.yaml', 'ports:\n  - "8080:80"     # outside : inside', 2),
        run: (s) => s.stream([[-8, 1.2, 0.6], 'p', 'web.p'], { count: 2, label: 'localhost:8080', dur: 2.4 }).stream(['api.p', 'web.p'], { count: 2, color: 'sky', label: 'web:80', dur: 2.4 }),
      },
      {
        title: 'Several networks',
        text: 'List networks at the bottom and assign them to services. Here web and db no longer share one, so web cannot reach the database.',
        code: file('compose.yaml', 'services:\n  web:\n    networks: [front]\n  api:\n    networks: [front, back]\n  db:\n    networks: [back]\nnetworks:\n  front:\n  back:', 3, 5, 7),
        run: (s) => s.hide('n').show(['fr', 'ba'], { at: 0.3, stagger: 0.2 }).move('api', { x: 0.4 }, { at: 0.4 }).then().tag('api', 'In both', 'info').send(['web.p', [1.9, 1.6, 0.1]], { blocked: true, color: 'red', dur: 1 }).then().tag('db', 'Hidden from web', 'good'),
      },
      {
        title: 'Join an existing network',
        text: 'Projects are separate from each other. If two of them must talk, create a network once and mark it as external in both files.',
        code: file('compose.yaml', 'networks:\n  shared:\n    external: true', 3),
        run: (s) => s.tag(['api', 'db'], '').set('fr', { color: 'plum' }).then().tag('web', 'Reachable for another project', 'info').stream([[-3.9, 1.5, -3.4], 'web.p'], { count: 2, color: 'plum', dur: 2 }),
      },
    ],
    keep: [['http://SERVICE:PORT', 'How services call each other. Use the container port.'], ['networks:', 'Split services into groups.'], ['external: true', 'Use a network or volume that Compose should not create or delete.']],
    check: {
      q: 'db has ports: ["5433:5432"]. Which address does the api service use?',
      options: ['db:5433', 'localhost:5433', 'db:5432'],
      answer: 2,
      why: 'Inside the network the container port counts. 5433 is only for your own computer, at localhost:5433.',
    },
  },

  'compose-startup-order': {
    summary: 'Started is not the same as ready. A health check lets Compose wait until a service can really work.',
    view: { az: 13, el: 22 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [0, 0, 0], w: 11.6, d: 4.4 });
      k.app('db', { at: [-3.4, 0, 0], w: 3.4, d: 2, text: 'db', proc: 'postgres', paint: 'green', hidden: true });
      k.app('web', { at: [2.6, 0, 0], w: 3.4, d: 2, text: 'web', proc: 'node', hidden: true });
      k.gauge('g', 'Starting', { at: [-0.7, 0, 0.8], paint: 'yellow', hidden: true });
      k.icon('ok', 'check', { at: [-3.4, 2.1, 0], s: 0.75, paint: 'green', hidden: true });
      k.wall('gate', 'depends_on', { at: [0.4, 0, 0], ry: Math.PI / 2, w: 3.4, h: 2, paint: 'red', hidden: true });
    },
    steps: [
      {
        title: 'A race',
        text: 'Compose starts both containers. web is up first and asks the database a question, but the database is still preparing its files. web gives up with an error.',
        code: sh('$ docker compose up\nweb-1  | Error: connect ECONNREFUSED 172.18.0.2:5432', 2),
        run: (s) => s.show(['db', 'web'], { from: 'rise' }).then().run('db', []).start('web').show('g').set('g', { v: 0.35 }, { dur: 1 }).then(-0.4).send(['web.p', 'db'], { blocked: true, dur: 0.9 }).then().stop('web', { lamp: 'bad' }).tag('web', 'Connection refused', 'bad'),
      },
      {
        title: 'depends_on sets the order',
        text: 'With depends_on Compose creates db before web, and stops them in reverse. In this short form it only waits until the container is running, not until the database inside is ready.',
        code: file('compose.yaml', 'services:\n  web:\n    build: .\n    depends_on:\n      - db\n  db:\n    image: postgres:18', 4, 5),
        run: (s) => s.tag('web', '').hide(['web', 'db'], { dur: 0.3 }).set('g', { v: 0 }, { dur: 0.3 }).then().show('db', { from: 'rise' }).run('db', [], { at: 1 }).then(0).show('web', { from: 'rise' }).then().tag('db', 'Running, but is it ready?', 'warn'),
      },
      {
        title: 'Teach db to say it is ready',
        text: 'A health check is a command that Docker runs in the container again and again. pg_isready comes with PostgreSQL and answers whether it accepts connections.',
        code: file('compose.yaml', '  db:\n    image: postgres:18\n    healthcheck:\n      test: ["CMD-SHELL", "pg_isready -U postgres"]\n      interval: 10s\n      timeout: 10s\n      retries: 5\n      start_period: 30s', 3, 4),
        run: (s) => s.tag('db', '').hide('web').then().set('g', { v: 0.5 }, { dur: 0.9 }).send([[-3.4, 2.7, 1.2], 'db.p'], { label: 'pg_isready?', dur: 0.8, arc: 0.2 }).then().set('g', { v: 1 }, { dur: 0.9 }).set('db.p', { spin: 1, glow: 0.35 }).then().show('ok', { from: 'drop' }).tag('ok', 'healthy', 'good'),
      },
      {
        title: 'Wait for healthy',
        text: 'The long form of depends_on takes a condition. web is created only after db reports healthy.',
        code: file('compose.yaml', '  web:\n    build: .\n    depends_on:\n      db:\n        condition: service_healthy\n        restart: true', 5),
        run: (s) => s.hide('ok', { dur: 0.1 }).tag('ok', '').set('g', { v: 0.2 }, { dur: 0.1 }).set('db.p', { spin: 0, glow: 0 }, { dur: 0.1 }).show('gate', { at: 0.2 }).then().set('g', { v: 1 }, { dur: 1.4, ease: 'linear' }).then().set('db.p', { spin: 1, glow: 0.35 }, { dur: 0.3 }).show('ok', { from: 'drop' }).then().hide('gate').show('web', { from: 'rise' }).then().start('web').stream(['web.p', 'db.p'], { count: 2 }).tag('web', 'Connected at first try', 'good'),
      },
      {
        title: 'Later failures are your app\'s job',
        text: 'depends_on helps at the start. A database can also restart in the middle of the day, so the app should try again when a connection breaks. restart: true also restarts web when Compose restarts db.',
        run: (s) => s.tag('web', '').hide('ok').set('db.p', { spin: 0 }, { dur: 0.2 }).then().send(['web.p', 'db'], { blocked: true, dur: 0.8, label: 'try 1' }).then(0.2).set('db.p', { spin: 1 }).then().send(['web.p', 'db.p'], { dur: 0.8, label: 'try 2', color: 'green' }).then().tag('web', 'Try again, then go on', 'good'),
      },
    ],
    keep: [['condition: service_healthy', 'Wait for the health check.'], ['condition: service_completed_successfully', 'Wait for a job to finish, such as a migration.'], ['docker compose up --wait', 'Return only when everything runs or is healthy.']],
    check: {
      q: 'web uses "depends_on: [db]" and still fails at the first start. What is missing?',
      options: ['A published port on db', 'A health check on db and the condition service_healthy', 'A second network'],
      answer: 1,
      why: 'The short form waits for the container to run, not for the database to accept connections.',
    },
  },

  'compose-environment': {
    summary: '.env fills in blanks in the Compose file. environment and env_file set variables in the container. They are not the same.',
    view: { az: 13, el: 22 },
    scene: (k) => {
      k.file('env', '.env', { at: [-6.2, 0, 0.6], w: 1.4, h: 1.5, paint: 'yellow' });
      k.doc('f', 'compose.yaml', 'services:\n  api:\n    image: api:${TAG}\n    environment:\n      LOG: info\n    env_file: api.env', { at: [-2.9, 0, 0], w: 3.6, h: 2.5, size: 0.24, paint: 'plum' });
      k.file('ef', 'api.env', { at: [-3.6, 0, 2.1], w: 1.4, h: 1.2, paint: 'sky' });
      k.host('pc', 'Docker host', { at: [3.4, 0, 0], w: 6.2, d: 4 });
      k.app('api', { at: [3.4, 0, 0], w: 4, d: 2.2, h: 1.8, text: 'api', proc: 'node', hidden: true });
      k.block('v1', 'LOG=info', { at: [2.3, 1.95, 0.2], w: 1.6, h: 0.45, d: 0.5, paint: 'plum', hidden: true });
      k.block('v2', 'DB_HOST=db', { at: [4.4, 1.95, 0.2], w: 1.8, h: 0.45, d: 0.5, paint: 'sky', hidden: true });
    },
    steps: [
      {
        title: 'Blanks in the file',
        text: 'Write ${TAG} in compose.yaml and Compose replaces it before doing anything else. The value comes from your shell or from a file called .env next to compose.yaml.',
        code: file('.env', 'TAG=1.4\nWEB_PORT=8080', 1),
        run: (s) => s.set('f', { hl: 2 }, { dur: 0 }).send(['env', 'f'], { label: 'TAG=1.4', dur: 1 }).then(-0.1).set('f', { text: 'services:\n  api:\n    image: api:1.4\n    environment:\n      LOG: info\n    env_file: api.env' }).tag('f', 'Filled in', 'good'),
      },
      {
        title: '.env does not reach the container',
        text: 'The .env file is for the Compose file only. A variable in it is not visible to your app unless the Compose file passes it on.',
        code: file('compose.yaml', '    environment:\n      TAG: ${TAG}      # passed on explicitly', 2),
        run: (s) => s.tag('f', '').show('api', { from: 'rise' }).then().start('api').then().send(['env', [1.2, 2, 0.4]], { blocked: true, label: 'TAG=1.4', dur: 1.3 }).then().tag('api', 'Knows nothing of .env', 'warn'),
      },
      {
        title: 'environment: set it here',
        text: 'Values under environment become variables in the container. Good for a handful of settings that are not secret.',
        code: file('compose.yaml', 'services:\n  api:\n    image: api:${TAG}\n    environment:\n      LOG: info', 4, 5),
        run: (s) => s.tag('api', '').set('f', { hl: 4 }, { dur: 0.3 }).then().send(['f', 'v1'], { color: 'plum', dur: 0.9 }).then(-0.1).show('v1'),
      },
      {
        title: 'env_file: many at once',
        text: 'env_file loads a whole file of variables into the container. Use it for longer lists, or for different files for development and production.',
        code: file('compose.yaml', '    env_file:\n      - api.env', 2),
        run: (s) => s.set('f', { hl: 5 }, { dur: 0.3 }).then().send(['ef', 'v2'], { color: 'sky', dur: 1 }).then(-0.1).show('v2'),
      },
      {
        title: 'Who wins?',
        text: 'If a variable is set in several places, this is the order, strongest first: docker compose run -e, then environment, then env_file, then ENV in the image. A value filled in from your shell or .env also beats a fixed one in env_file.',
        code: sh('$ docker compose config          # shows the file with all blanks filled in\n$ docker compose exec api printenv LOG\ninfo', 1, 2),
        run: (s) => s.set('f', { hl: -1 }, { dur: 0 }).tag('v1', 'Stronger', 'good').tag('v2', 'Weaker', 'plain').pulse('v1'),
      },
    ],
    keep: [['${NAME:-default}', 'Use a default when NAME is not set.'], ['${NAME:?message}', 'Stop with a message when NAME is missing.'], ['docker compose config', 'Print the final file.']],
    check: {
      q: 'You put API_KEY=abc in .env. In the container printenv API_KEY prints nothing. Why?',
      options: ['.env has to be called prod.env', '.env only fills in the Compose file, you must pass the variable on', 'Variables need quotes'],
      answer: 1,
      why: 'Add it under environment as API_KEY: ${API_KEY}, or load the file with env_file.',
    },
  },

  'compose-profiles': {
    summary: 'Profiles mark services that you start only sometimes, such as debugging tools.',
    view: { az: 12, el: 25 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [0, 0, 0], w: 13.2, d: 4.8 });
      k.zone('core', 'always', { at: [-3.4, 0, 0], w: 5.8, d: 4, paint: 'teal' });
      k.zone('dbg', 'profile "debug"', { at: [1.6, 0, 0], w: 3.6, d: 4, paint: 'yellow' });
      k.zone('tst', 'profile "test"', { at: [5, 0, 0], w: 2.8, d: 4, paint: 'plum' });
      k.app('web', { at: [-4.8, 0.06, 0], w: 2.5, d: 1.8, text: 'web', proc: 'node' });
      k.app('db', { at: [-2, 0.06, 0], w: 2.5, d: 1.8, text: 'db', proc: 'postgres', paint: 'green' });
      k.app('adm', { at: [1.6, 0.06, 0], w: 2.6, d: 1.8, text: 'adminer', proc: 'php', paint: 'yellow', o: 0.3 });
      k.app('e2e', { at: [5, 0.06, 0], w: 2.4, d: 1.8, text: 'tests', proc: 'tests', paint: 'plum', o: 0.3 });
    },
    steps: [
      {
        title: 'Not everything, every time',
        text: 'Your file may contain a database viewer and a test runner. You want them described with the rest, but not running all day.',
        code: file('compose.yaml', 'services:\n  web:\n    build: .\n  db:\n    image: postgres:18\n  adminer:\n    image: adminer\n    profiles: [debug]\n  tests:\n    build: ./tests\n    profiles: [test]', 8, 11),
        run: (s) => s.pulse('dbg').pulse('tst', { at: 0.5 }).tag('adm', 'Only with "debug"', 'info', { at: 0.4 }).tag('e2e', 'Only with "test"', 'info', { at: 0.9 }),
      },
      {
        title: 'A plain up starts the core',
        text: 'Services without a profile always start. The ones with a profile are ignored until you ask for it.',
        code: sh('$ docker compose up -d', 1),
        run: (s) => s.tag(['adm', 'e2e'], '').start(['web', 'db'], { stagger: 0.2 }).then().tag('web', 'Running', 'good').tag('db', 'Running', 'good'),
      },
      {
        title: 'Switch a profile on',
        text: 'With --profile the services of that profile join the others. You can give several, or set COMPOSE_PROFILES.',
        code: sh('$ docker compose --profile debug up -d\n$ COMPOSE_PROFILES=debug,test docker compose up -d', 1),
        run: (s) => s.tag(['web', 'db'], '').set('adm', { o: 1 }, { dur: 0.5 }).then().start('adm').stream(['adm.p', 'db.p'], { count: 2 }).tag('adm', 'Joined', 'good'),
      },
      {
        title: 'Run one directly',
        text: 'If you name a service on the command line, its profile is switched on for you. compose run starts a one-off container for a job and gives you its output.',
        code: sh('$ docker compose run --rm tests\nall 42 tests passed', 1),
        run: (s) => s.tag('adm', '').set('e2e', { o: 1 }, { dur: 0.4 }).then().start('e2e').stream(['e2e.p', 'web.p'], { count: 2, color: 'plum' }).then(1.2).tag('e2e', '42 tests passed', 'good'),
      },
      {
        title: 'Stop them again',
        text: 'down has to know about the profile as well, or it leaves those containers running. Use the same --profile, or "*" for all of them.',
        code: sh('$ docker compose --profile "*" down', 1),
        run: (s) => s.tag('e2e', '').stop(['e2e', 'adm', 'db', 'web'], { stagger: 0.15 }).then().hide(['e2e', 'adm', 'db', 'web'], { stagger: 0.1 }),
      },
    ],
    keep: [['profiles: [debug]', 'Start this service only with that profile.'], ['docker compose --profile debug up', 'Switch it on.'], ['docker compose run --rm SERVICE', 'Run a service once, then remove it.']],
    check: {
      q: 'Which services start with "docker compose --profile debug up"?',
      options: ['Only the ones in the profile debug', 'Services without a profile and those in debug', 'All services in the file'],
      answer: 1,
      why: 'A profile adds services to the core. It does not replace it.',
    },
  },

  'compose-watch': {
    summary: 'Compose Watch looks at your files and updates the running containers while you type.',
    view: { az: 14, el: 23 },
    scene: (k) => {
      k.host('pc', 'Your computer', { at: [0, 0, 0], w: 12, d: 4.6 });
      k.folder('src', './web', { at: [-4.9, 0, 0.7], w: 1.6 });
      k.file('pkg', 'package.json', { at: [-3.2, 0, 0.8], w: 1.3, h: 1.2 });
      k.file('conf', 'nginx.conf', { at: [-4.1, 0, -1.2], w: 1.3, h: 1.2 });
      k.block('eye', 'compose watch', { at: [-0.9, 0, 0], w: 2.2, h: 0.9, d: 1.1, paint: 'yellow' });
      k.app('web', { at: [3.6, 0, 0], w: 3.8, d: 2.2, h: 1.9, text: 'web', image: 'web image', proc: 'vite' });
      k.app('new', { at: [3.6, 0, 0], w: 3.8, d: 2.2, h: 1.9, text: 'web', image: 'new image', proc: 'vite', paint: 'orange', hidden: true });
    },
    steps: [
      {
        title: 'Rules in the Compose file',
        text: 'Under develop you say which paths to watch and what to do when they change. Three actions cover most needs.',
        code: file('compose.yaml', 'services:\n  web:\n    build: .\n    develop:\n      watch:\n        - action: sync\n          path: ./web\n          target: /src/web\n          ignore: [node_modules/]\n        - action: rebuild\n          path: package.json', 6, 10),
        run: (s) => s.start('web').pulse('eye', { at: 0.5 }).tag('eye', 'Waiting for changes', 'info', { at: 0.6 }),
      },
      {
        title: 'Start watching',
        text: 'compose up --watch builds and starts the app, then keeps an eye on the paths you listed.',
        code: sh('$ docker compose up --watch\n ⦿ Watch enabled', 1),
        run: (s) => s.tag('eye', '').send(['src', 'eye'], { color: 'white', dur: 0.8 }).send(['pkg', 'eye'], { color: 'white', dur: 0.8, at: 0.3 }).send(['conf', 'eye'], { color: 'white', dur: 0.8, at: 0.6 }),
      },
      {
        title: 'sync: copy the file',
        text: 'Save a source file and it is copied into the running container. A framework with hot reload shows the change at once. Nothing is rebuilt or restarted.',
        code: file('compose.yaml', '        - action: sync\n          path: ./web\n          target: /src/web', 1),
        run: (s) => s.set('src', { color: 'green' }, { dur: 0.3 }).then().send(['src', 'eye', 'web.p'], { shape: 'sheet', color: 'green', dur: 1.3 }).then().pulse('web.p').tag('web', 'Updated in place', 'good'),
      },
      {
        title: 'rebuild: a new image',
        text: 'A new dependency needs an installation, so copying is not enough. Compose builds a new image and replaces the container.',
        code: file('compose.yaml', '        - action: rebuild\n          path: package.json', 1),
        run: (s) => s.tag('web', '').set('src', { color: 'sand' }, { dur: 0.2 }).set('pkg', { color: 'orange' }, { dur: 0.3 }).then().send(['pkg', 'eye'], { shape: 'sheet', color: 'orange', dur: 0.8 }).then().hide('web').then(0.2).show('new', { from: 'drop' }).then().start('new').tag('new', 'Built again and replaced', 'info'),
      },
      {
        title: 'sync+restart: for settings',
        text: 'A configuration file is usually read only at start. This action copies the file and then restarts the main process, without building.',
        code: file('compose.yaml', '        - action: sync+restart\n          path: ./nginx.conf\n          target: /etc/nginx/nginx.conf', 1),
        run: (s) => s.tag('new', '').set('pkg', { color: 'white' }, { dur: 0.2 }).set('conf', { color: 'yellow' }, { dur: 0.3 }).then().send(['conf', 'eye', 'new'], { shape: 'sheet', color: 'yellow', dur: 1.3 }).then().stop('new', { dur: 0.2 }).then(0.3).start('new').tag('new', 'Restarted', 'good'),
      },
    ],
    keep: [['docker compose up --watch', 'Start and watch, with the logs.'], ['docker compose watch', 'Only watch.'], ['sync, rebuild, sync+restart', 'Copy, build again, or copy and restart.']],
    check: {
      q: 'You add a package to package.json. Which action should that file have?',
      options: ['sync', 'rebuild', 'ignore'],
      answer: 1,
      why: 'The package has to be installed while building the image, and only a rebuild does that.',
    },
  },

  'compose-multiple-files': {
    summary: 'Keep one base file and layer differences on top, borrow a service from another file, or include whole apps.',
    view: { az: 12, el: 21 },
    scene: (k) => {
      k.doc('base', 'compose.yaml', 'services:\n  web:\n    image: shop\n    ports: ["80:80"]\n    environment:\n      LOG: info', { at: [-5, 0, 0], w: 3.2, h: 2.4, size: 0.23, paint: 'blue' });
      k.doc('dev', 'compose.override.yaml', 'services:\n  web:\n    build: .\n    environment:\n      LOG: debug', { at: [-1.4, 0, 0], w: 3.2, h: 2.4, size: 0.23, paint: 'orange', hidden: true });
      k.doc('prod', 'compose.prod.yaml', 'services:\n  web:\n    restart: always\n    environment:\n      LOG: error', { at: [-1.4, 0, 0], w: 3.2, h: 2.4, size: 0.23, paint: 'red', hidden: true });
      k.doc('out', 'The result', 'services:\n  web:\n    image: shop\n    ports: ["80:80"]\n    environment:\n      LOG: info', { at: [3.6, 0, 0], w: 3.6, h: 2.8, size: 0.24, paint: 'green', hidden: true });
      k.doc('team', 'payments/compose.yaml', 'services:\n  pay:\n    image: pay\n  pay-db:\n    image: postgres', { at: [-1.4, 0, 0], w: 3.2, h: 2.4, size: 0.23, paint: 'plum', hidden: true });
    },
    steps: [
      {
        title: 'One app, several situations',
        text: 'On your laptop you want debug logs and your own build. On the server you want automatic restarts. Copying the whole file for each would soon drift apart.',
        run: (s) => s.tag('base', 'What is always the same', 'info', { at: 0.3 }),
      },
      {
        title: 'Merge: a second file on top',
        text: 'compose.override.yaml is picked up automatically. Its values replace or extend the base: single values are replaced, lists such as ports are combined.',
        code: file('compose.override.yaml', 'services:\n  web:\n    build: .\n    environment:\n      LOG: debug', 5),
        run: (s) => s.tag('base', '').show('dev', { from: 'drop' }).then().show('out', { from: 'rise' }).send(['base', 'out'], { shape: 'sheet', color: 'blue', dur: 0.8 }).send(['dev', 'out'], { shape: 'sheet', color: 'orange', dur: 0.8, at: 1.6 }).then().set('out', { text: 'services:\n  web:\n    image: shop\n    build: .\n    ports: ["80:80"]\n    environment:\n      LOG: debug', hl: 6 }, { dur: 0 }).tag('out', 'For development', 'good'),
      },
      {
        title: 'Choose files with -f',
        text: 'For production name the files yourself. The order matters: later files win. When you use -f, the override file is no longer added by itself.',
        code: sh('$ docker compose -f compose.yaml -f compose.prod.yaml up -d', 1),
        run: (s) => s.tag('out', '').hide('dev').then().show('prod', { from: 'drop' }).then().send(['prod', 'out'], { shape: 'sheet', color: 'red', dur: 0.8 }).then().set('out', { text: 'services:\n  web:\n    image: shop\n    ports: ["80:80"]\n    restart: always\n    environment:\n      LOG: error', hl: 4 }, { dur: 0 }).tag('out', 'For the server', 'good'),
      },
      {
        title: 'extends: borrow one service',
        text: 'With extends a service starts from the settings of another one, in the same file or elsewhere. Handy when several services share the same basics.',
        code: file('compose.yaml', 'services:\n  worker:\n    extends:\n      file: common.yaml\n      service: base-app\n    command: ["node", "worker.js"]', 3, 4, 5),
        run: (s) => s.tag('out', '').hide('prod').then().set('out', { text: 'services:\n  worker:\n    # from base-app\n    image: shop\n    environment: ...\n    # its own\n    command: node worker.js', hl: 3 }, { dur: 0 }).pulse('out').tag('out', 'Settings inherited', 'info'),
      },
      {
        title: 'include: bring in a whole app',
        text: 'include loads another Compose file as a unit, with its own folder and paths. Another team can look after its part, and you only refer to its services by name.',
        code: file('compose.yaml', 'include:\n  - ./payments/compose.yaml\nservices:\n  web:\n    image: shop\n    depends_on: [pay]', 1, 2, 6),
        run: (s) => s.tag('out', '').show('team', { from: 'drop' }).then().send(['team', 'out'], { shape: 'sheet', color: 'plum', dur: 0.8 }).send(['base', 'out'], { shape: 'sheet', color: 'blue', dur: 0.8 }).then().set('out', { text: 'services:\n  web:\n    depends_on: [pay]\n  pay:\n    image: pay\n  pay-db:\n    image: postgres', hl: 3 }, { dur: 0 }).tag('out', 'Two apps, one project', 'good'),
      },
    ],
    keep: [['compose.override.yaml', 'Added to compose.yaml automatically.'], ['docker compose -f A -f B up', 'Merge in this order, the last one wins.'], ['include:', 'Load another project\'s file as a unit.']],
    check: {
      q: 'compose.yaml publishes "8080:80" and the override file publishes "9000:90". What is the result?',
      options: ['Only 9000', 'Both ports', 'An error'],
      answer: 1,
      why: 'Lists of ports are combined. Single values, such as a command, would be replaced.',
    },
  },

  'compose-secrets': {
    summary: 'Secrets arrive as files under /run/secrets, and only in the services that ask for them.',
    view: { az: 13, el: 23 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [1.4, 0, 0], w: 11, d: 4.6 });
      k.file('pw', 'db_password.txt', { at: [-5.6, 0, 0.5], w: 1.6, h: 1.4, paint: 'red' });
      k.icon('lock', 'lock', { at: [-2.4, 0, 0.2], paint: 'yellow', s: 0.9, hidden: true });
      k.app('db', { at: [1, 0, 0], w: 3.4, d: 2.1, h: 1.9, text: 'db', proc: 'mysql', paint: 'green' });
      k.app('web', { at: [4.8, 0, 0], w: 3, d: 2.1, h: 1.9, text: 'web', proc: 'nginx' });
      k.file('s1', 'db_password', { in: 'db', at: [-1.05, 0.46, 0.45], w: 0.85, h: 0.75, paint: 'red', hidden: true });
      k.block('ev', 'PASSWORD=hunter2', { at: [1, 2.1, 0], w: 2.6, h: 0.5, d: 0.5, paint: 'red', hidden: true });
      k.file('cfg', 'nginx.conf', { at: [4.8, 0, 2.9], w: 1.3, h: 1, paint: 'sky', hidden: true });
      k.file('c1', 'nginx.conf', { in: 'web', at: [-0.85, 0.46, 0.45], w: 0.8, h: 0.75, paint: 'sky', hidden: true });
    },
    steps: [
      {
        title: 'Variables leak',
        text: 'A password in an environment variable shows up in docker inspect, is passed to every child process and tends to end up in logs and error reports.',
        code: file('compose.yaml', '  db:\n    image: mysql:8.4\n    environment:\n      MYSQL_ROOT_PASSWORD: hunter2     # readable by anyone with access', 4),
        run: (s) => s.start(['db', 'web']).show('ev', { from: 'drop', at: 0.3 }).then().tag('ev', 'Visible in inspect and logs', 'bad'),
      },
      {
        title: 'Name the secret',
        text: 'Define it at the bottom of the file. The value comes from a file on your machine, or from a variable of your shell. Keep that file out of Git.',
        code: file('compose.yaml', 'secrets:\n  db_password:\n    file: ./db_password.txt', 2, 3),
        run: (s) => s.tag('ev', '').hide('ev').then().show('lock', { from: 'rise' }).send(['pw', 'lock'], { shape: 'sheet', color: 'red', dur: 0.9, at: 0.7 }).then().tag('lock', 'db_password', 'info'),
      },
      {
        title: 'Hand it to one service',
        text: 'A service sees a secret only if it lists it. Inside, the value is a file: /run/secrets/db_password. The web service did not ask, so it gets nothing.',
        code: file('compose.yaml', '  db:\n    image: mysql:8.4\n    secrets:\n      - db_password', 3, 4),
        run: (s) => s.tag('lock', '').send(['lock', 's1'], { shape: 'sheet', color: 'red', dur: 1 }).then(-0.1).show('s1').then().tag('db', '/run/secrets/db_password', 'good').send(['web.p', 'lock'], { blocked: true, dur: 1, color: 'yellow' }).then().tag('web', 'Has no access', 'plain'),
      },
      {
        title: 'Tell the app where to look',
        text: 'Many official images accept a variable ending in _FILE. It holds the path, and the program reads the password from there.',
        code: file('compose.yaml', '  db:\n    image: mysql:8.4\n    environment:\n      MYSQL_ROOT_PASSWORD_FILE: /run/secrets/db_password\n    secrets:\n      - db_password', 4),
        run: (s) => s.tag(['web', 'db'], '').send(['s1', 'db.p'], { shape: 'sheet', color: 'red', dur: 0.7, arc: 0.4 }).then().pulse('db.p').tag('db.p', 'Reads the file', 'good'),
      },
      {
        title: 'configs: the same for settings',
        text: 'configs work alike but are meant for files that are not secret, such as an nginx configuration. You ship the image unchanged and add the file at start.',
        code: file('compose.yaml', 'services:\n  web:\n    image: nginx\n    configs:\n      - source: site\n        target: /etc/nginx/nginx.conf\nconfigs:\n  site:\n    file: ./nginx.conf', 4, 7),
        run: (s) => s.tag('db.p', '').show('cfg', { from: 'rise' }).then().send(['cfg', 'c1'], { shape: 'sheet', color: 'sky', dur: 0.9 }).then(-0.1).show('c1').then().tag('web', 'File added at start', 'info'),
      },
    ],
    keep: [['/run/secrets/NAME', 'Where a secret appears in the container.'], ['secrets: file / environment', 'Take the value from a file or a shell variable.'], ['..._FILE', 'Variables of official images that point to a secret file.']],
    check: {
      q: 'Your own app reads its password from the variable DB_PASSWORD. How do you move to secrets?',
      options: ['Put the secret into .env', 'Let the app read the file /run/secrets/db_password', 'Encrypt the variable'],
      answer: 1,
      why: 'Secrets are files. A small change in the app, or in its start script, is enough to read one.',
    },
  },

  'compose-hooks-and-jobs': {
    summary: 'Prepare before a service starts, act right after or before it stops, and run one-off or scheduled work.',
    view: { az: 12, el: 23 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [0, 0, 0.2], w: 13.4, d: 5.4 });
      k.app('i1', { at: [-5, 0, 0], w: 2.3, d: 1.7, text: 'migrate', proc: 'run', paint: 'orange', hidden: true });
      k.app('i2', { at: [-2.5, 0, 0], w: 2.3, d: 1.7, text: 'load data', proc: 'run', paint: 'orange', hidden: true });
      k.app('app', { at: [0.8, 0, 0], w: 3.4, d: 2.1, h: 1.9, text: 'app', proc: 'python', hidden: true });
      k.drum('db', 'db', { at: [-3.75, 0, 2.0], w: 1, h: 0.6 });
      k.process('h', 'hook', { in: 'app', at: [1.05, 0.44, 0.3], w: 0.9, h: 0.5, paint: 'plum', hidden: true });
      k.icon('clk', 'clock', { at: [4.6, 1.95, 0], paint: 'yellow', s: 0.8, hidden: true });
      k.app('job', { at: [4.6, 0, 0], w: 2.6, d: 1.8, text: 'backup', proc: 'dump', paint: 'plum', hidden: true });
    },
    steps: [
      {
        title: 'pre_start: init containers',
        text: 'Some work must be finished before the app starts, such as updating database tables. Each pre_start step runs in its own short-lived container, one after another.',
        code: file('compose.yaml', 'services:\n  app:\n    image: myapp\n    pre_start:\n      - command: ["./manage.py", "migrate"]\n      - command: ["./manage.py", "loaddata", "fixtures.json"]', 4, 5, 6),
        run: (s) => s.show('i1', { from: 'drop' }).then().start('i1').send(['i1.p', 'db'], { color: 'orange', dur: 0.8 }).then().stop('i1').tag('i1', 'Exited (0)', 'good').then().show('i2', { from: 'drop' }).then().start('i2').send(['i2.p', 'db'], { color: 'orange', dur: 0.8 }).then().stop('i2').tag('i2', 'Exited (0)', 'good').then().show('app', { from: 'rise' }).then().start('app'),
      },
      {
        title: 'If a step fails, nothing starts',
        text: 'A step that ends with an error stops the start of the service. You find out at once, and the app never runs against a half-prepared database.',
        code: sh('$ docker compose up -d\nservice "app": pre_start step failed with exit code 1', 1),
        run: (s) => s.tag(['i1', 'i2'], '').hide('app', { dur: 0.3 }).start('i2').then(0.3).stop('i2', { lamp: 'bad' }).tag('i2', 'Exited (1)', 'bad').then().tag('pc', '', 'plain'),
      },
      {
        title: 'post_start and pre_stop',
        text: 'These hooks run inside the service\'s own container: post_start shortly after it started, pre_stop before the stop signal is sent. They may run as another user, for example as root.',
        code: file('compose.yaml', '  app:\n    image: myapp\n    user: "1001"\n    post_start:\n      - command: ./register.sh\n        user: root\n    pre_stop:\n      - command: cp /data/app.db /data/app.db.bak', 4, 7),
        run: (s) => s.tag('i2', '').hide(['i1', 'i2']).show('app', { from: 'rise' }).then().start('app').then().show('h', { from: 'drop' }).set('h', { spin: 1 }).tag('h', 'Extra command in the container', 'info'),
      },
      {
        title: 'Jobs: work that runs once',
        text: 'A job runs to its end and is not kept alive like a service. You start it when you need it, and Docker keeps a record of the result.',
        code: file('compose.yaml', 'jobs:\n  backup:\n    image: postgres:18\n    command: ["sh", "-c", "pg_dump ... > /backups/shop.sql"]\n    triggers:\n      manual: true', 2, 6),
        run: (s) => s.tag('h', '').hide('h').show('job', { from: 'drop' }).then().start('job').send(['db', 'job.p'], { shape: 'box', color: 'green', dur: 1.1 }).then().stop('job').tag('job', 'Done, code 0', 'good'),
      },
      {
        title: 'On a schedule',
        text: 'A job can also carry a cron schedule, and Docker Engine starts it even when no terminal is open. Jobs are experimental: they need a recent Engine and Compose, and you have to switch on an extension in the daemon first.',
        code: file('compose.yaml', '# daemon.json needs: "extensions": { "enable": ["org.mobyproject.jobs.v0"] }\njobs:\n  backup:\n    image: postgres:18\n    command: ["sh", "-c", "pg_dump ... > /backups/shop.sql"]\n    triggers:\n      schedule:\n        - cron: "0 3 * * *"', 1, 8),
        run: (s) => s.tag('job', '').show('clk', { from: 'drop' }).tag('clk', 'Every night at 3', 'info').then().start('job').then(0.6).stop('job').then(0.4).start('job').then(0.6).stop('job'),
      },
    ],
    keep: [['pre_start:', 'Init containers that must succeed before the service starts.'], ['post_start: / pre_stop:', 'Commands inside the running service container.'], ['docker compose run JOB', 'Start a job by hand.']],
    check: {
      q: 'A migration must be complete before the app accepts requests. Where does it belong?',
      options: ['post_start', 'pre_start', 'A scheduled job'],
      answer: 1,
      why: 'Only pre_start is guaranteed to finish before the service starts. post_start has no fixed moment.',
    },
  },

  'compose-updates': {
    summary: 'up replaces only what changed. Scale a service with replicas, and add production settings in a second file.',
    view: { az: 11, el: 25 },
    scene: (k) => {
      k.host('pc', 'Production host', { at: [0, 0, 0], w: 13.6, d: 5 });
      k.app('px', { at: [-5.1, 0, 0], w: 2.4, d: 1.8, text: 'proxy', proc: 'nginx', paint: 'slate' });
      k.app('w1', { at: [-2.2, 0, 0], w: 2.4, d: 1.8, text: 'web-1', sub: '1.4', proc: 'node' });
      k.app('w1n', { at: [-2.2, 0, 0], w: 2.4, d: 1.8, text: 'web-1', sub: '1.5', proc: 'node', paint: 'orange', hidden: true });
      k.app('w2', { at: [0.4, 0, 0], w: 2.4, d: 1.8, text: 'web-2', sub: '1.5', proc: 'node', paint: 'orange', hidden: true });
      k.app('w3', { at: [3, 0, 0], w: 2.4, d: 1.8, text: 'web-3', sub: '1.5', proc: 'node', paint: 'orange', hidden: true });
      k.app('db', { at: [5.6, 0, 0], w: 2.2, d: 1.8, text: 'db', proc: 'postgres', paint: 'green' });
    },
    steps: [
      {
        title: 'Say what you want, again',
        text: 'Change the image tag in the file and run up once more. Compose compares the new file with the running containers.',
        code: file('compose.yaml', '  web:\n    image: shop:1.5     # was 1.4', 2),
        run: (s) => s.start(['px', 'w1', 'db']).then().tag('w1', 'File says 1.5', 'warn'),
      },
      {
        title: 'Only the difference is replaced',
        text: 'web is stopped and created again from the new image. The proxy and the database did not change, so they keep running.',
        code: sh('$ docker compose pull\n$ docker compose up -d\n Container shop-db-1      Running\n Container shop-proxy-1   Running\n Container shop-web-1     Started', 2, 5),
        run: (s) => s.tag('w1', '').stop('w1').then().hide('w1').then().show('w1n', { from: 'drop' }).then().start('w1n').tag('db', 'Untouched', 'good').tag('px', 'Untouched', 'good'),
      },
      {
        title: 'Update one service',
        text: 'To rebuild and replace a single service, name it. --no-deps leaves the services it depends on alone.',
        code: sh('$ docker compose build web\n$ docker compose up --no-deps -d web', 2),
        run: (s) => s.tag(['db', 'px'], '').pulse('w1n').tag('w1n', 'Only this one', 'info'),
      },
      {
        title: 'More copies',
        text: '--scale starts several containers of one service. Such a service cannot publish a fixed host port, because only one container can have it. A proxy in front shares out the requests.',
        code: sh('$ docker compose up -d --scale web=3', 1),
        run: (s) => s.tag('w1n', '').show(['w2', 'w3'], { from: 'drop', stagger: 0.25 }).then().start(['w2', 'w3']).stream(['px.p', 'w1n.p'], { count: 2 }).stream(['px.p', 'w2.p'], { count: 2 }).stream(['px.p', 'w3.p'], { count: 2 }),
      },
      {
        title: 'Settings for production',
        text: 'Keep server settings in a second file: a restart policy, other ports, no source code mounts, a log collector. With one host, Compose is a fine way to run in production. With several you need Swarm or Kubernetes.',
        code: sh('$ docker compose -f compose.yaml -f compose.production.yaml up -d', 1),
        run: (s) => s.tag('px', 'restart: always', 'info').tag('db', 'restart: always', 'info').stream(['px.p', 'w1n.p'], { count: 2 }).stream(['px.p', 'w2.p'], { count: 2 }).stream(['px.p', 'w3.p'], { count: 2 }),
      },
    ],
    keep: [['docker compose up -d', 'Apply changes in the file. Run it as often as you like.'], ['docker compose up -d --scale web=3', 'Several containers for one service.'], ['docker compose up -d --remove-orphans', 'Also remove services you deleted from the file.']],
    check: {
      q: 'You changed only an environment variable of web. What does "docker compose up -d" do?',
      options: ['Restarts everything', 'Recreates web and leaves the rest running', 'Nothing, because the image is the same'],
      answer: 1,
      why: 'Compose recreates each service whose configuration or image changed.',
    },
  },

  'compose-sharing': {
    summary: 'Publish a whole Compose app to a registry, or turn it into Kubernetes files.',
    view: { az: 13, el: 22 },
    scene: (k) => {
      k.doc('f', 'compose.yaml', 'services:\n  web:\n    image: me/web:1.5\n  db:\n    image: postgres:18', { at: [-5.6, 0, 0], w: 3.2, h: 2.4, size: 0.24, paint: 'plum' });
      k.registry('hub', 'Docker Hub', { at: [-0.8, 0, -0.4], w: 3.2 });
      k.host('b', 'Another machine', { at: [4.8, 0, 0], w: 6, d: 4 });
      k.app('web', { at: [3.4, 0, 0], w: 2.5, d: 1.8, text: 'web', proc: 'node', hidden: true });
      k.app('db', { at: [6.2, 0, 0], w: 2.5, d: 1.8, text: 'db', proc: 'postgres', paint: 'green', hidden: true });
      const m: [string, string][] = [['Deployment', 'blue'], ['Service', 'teal'], ['ConfigMap', 'yellow'], ['PersistentVolumeClaim', 'green']];
      m.forEach(([t, p], i) => k.block(`k${i}`, t, { at: [i % 2 ? 6.3 : 3.6, i < 2 ? 0 : 0.85, 0], w: 2.55, h: 0.75, d: 1.1, paint: p, hidden: true }));
    },
    steps: [
      {
        title: 'An app is more than one image',
        text: 'To run your app, others need the images and the Compose file that connects them. Sending the file around by mail gets old quickly.',
        run: (s) => s.tag('f', 'The missing piece', 'info', { at: 0.3 }).pulse('hub', { at: 0.6 }).tag('hub', 'Has the images', 'plain', { at: 0.8 }),
      },
      {
        title: 'Publish the Compose file',
        text: 'compose publish stores the application in a registry, next to your images. It warns you if it finds passwords or keys in the file.',
        code: sh('$ docker login\n$ docker compose publish username/my-compose-app:latest', 2),
        run: (s) => s.tag(['f', 'hub'], '').send(['f', 'hub'], { shape: 'sheet', color: 'plum', label: 'my-compose-app', dur: 1.2 }).then().pulse('hub').tag('hub', 'Images and Compose file', 'good'),
      },
      {
        title: 'Start it from anywhere',
        text: 'With an oci:// address Compose fetches the file from the registry and starts the app. Only do this with sources you trust, because a Compose file can ask for access to your machine.',
        code: sh('$ docker compose -f oci://docker.io/username/my-compose-app:latest up', 1),
        run: (s) => s.tag('hub', '').send(['hub', 'b'], { shape: 'sheet', color: 'plum', dur: 1.1 }).then().show(['web', 'db'], { from: 'drop', stagger: 0.25 }).then().start(['web', 'db']).stream(['web.p', 'db.p'], { count: 2 }),
      },
      {
        title: 'Compose Bridge: to Kubernetes',
        text: 'If your company runs Kubernetes, Compose Bridge translates the file. Services become Deployments, ports become Services, volumes become claims.',
        code: sh('$ docker compose bridge convert\nKubernetes resource web-deployment.yaml created\nKubernetes resource web-expose.yaml created', 1),
        run: (s) => s.hide(['web', 'db']).set('b', { text: 'Kubernetes cluster' }, { dur: 0, at: 0.3 }).then().send(['f', 'b'], { shape: 'sheet', color: 'plum', dur: 1.3 }).then().show(['k0', 'k1', 'k2', 'k3'], { from: 'drop', stagger: 0.2 }),
      },
      {
        title: 'Adapt the result',
        text: 'The generated files are a starting point. Apply them with kubectl, or change the templates that Compose Bridge uses so they follow your company\'s rules.',
        code: sh('$ kubectl apply -k out/overlays/desktop/', 1),
        run: (s) => s.pulse(['k0', 'k1', 'k2', 'k3'], { stagger: 0.12 }).tag('k2', 'Ready to adapt', 'good'),
      },
    ],
    keep: [['docker compose publish NAME:TAG', 'Store the app in a registry.'], ['docker compose -f oci://... up', 'Run an app from a registry.'], ['docker compose bridge convert', 'Create Kubernetes files.']],
    check: {
      q: 'What does docker compose publish upload?',
      options: ['Your database contents', 'The Compose application definition', 'The source code of your images'],
      answer: 1,
      why: 'It stores the Compose files as an OCI artifact. The images are referred to by name.',
    },
  },
};
