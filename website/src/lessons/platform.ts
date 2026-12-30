import { file, sh, type LessonDef } from '../engine/script';

export const lessons: Record<string, LessonDef> = {
  'docker-hub': {
    summary: 'Anyone can upload to Docker Hub. Badges tell you whose images you can rely on, and there are limits for downloads.',
    view: { az: 12, el: 23 },
    scene: (k) => {
      k.registry('hub', 'Docker Hub', { at: [-4.6, 0, -0.6], w: 3.2 });
      const b = (id: string, t: string, x: number, p: string) => k.block(id, t, { at: [x, 0, 0], w: 2.2, h: 0.9, d: 1.4, paint: p, hidden: true });
      b('i1', 'nginx', -1, 'blue'); b('i2', 'dhi.io/nginx', 1.6, 'green'); b('i3', 'grafana/grafana', 4.2, 'teal'); b('i4', 'xx99/nginx', 6.8, 'steel');
      k.icon('s1', 'check', { at: [-1, 1, 0], s: 0.6, paint: 'green', hidden: true });
      k.icon('s2', 'shield', { at: [1.6, 1, 0], s: 0.6, paint: 'green', hidden: true });
      k.icon('s3', 'check', { at: [4.2, 1, 0], s: 0.6, paint: 'green', hidden: true });
      k.icon('s4', 'bug', { at: [6.8, 1, 0], s: 0.6, paint: 'red', hidden: true });
      k.gauge('g', 'pulls', { at: [-6.9, 0, 0.6], h: 1.9, paint: 'yellow', hidden: true });
    },
    steps: [
      {
        title: 'Millions of images, any author',
        text: 'Docker Hub is the default place for docker pull. Everybody with an account can publish there. A familiar name in the title says nothing about who made it.',
        code: sh('$ docker search nginx', 1),
        run: (s) => s.show(['i1', 'i2', 'i3', 'i4'], { from: 'drop', stagger: 0.2 }).then().tag('i4', 'Who is that?', 'warn'),
      },
      {
        title: 'Official images',
        text: 'Docker Official Images have no user name in front: nginx, postgres, python. They are reviewed, documented and updated regularly. Start here.',
        code: sh('$ docker pull nginx      # short for docker.io/library/nginx', 1),
        run: (s) => s.tag('i4', '').show('s1', { from: 'drop' }).then().tag('s1', 'Official', 'good'),
      },
      {
        title: 'Three more trusted groups',
        text: 'Hardened Images contain only what is needed. Verified Publisher images come from checked companies. Sponsored open source marks projects that Docker supports. Look for the badge on the page.',
        run: (s) => s.tag('s1', '').show(['s2', 's3'], { from: 'drop', stagger: 0.2 }).then().tag('s2', 'Hardened', 'good').tag('s3', 'Verified Publisher', 'good'),
      },
      {
        title: 'Everything else: look twice',
        text: 'Without a badge, check who publishes it, when it was last updated and whether the Dockerfile is public. A foreign image runs foreign code on your machine.',
        code: sh('$ docker scout quickview xx99/nginx', 1),
        run: (s) => s.tag(['s2', 's3'], '').show('s4', { from: 'pop' }).set('i4', { color: 'orange' }).then().tag('s4', 'Check first', 'bad'),
      },
      {
        title: 'Download limits',
        text: 'Without signing in you get 100 pulls in 6 hours for each internet address. With a free account it is 200, with a paid plan there is no limit. Build servers reach this quickly, so sign in there too.',
        code: sh('$ docker login\n$ docker pull postgres:18', 1),
        run: (s) => s.tag('s4', '').show('g', { from: 'rise' }).set('g', { v: 0.95 }, { dur: 1.2, at: 0.4 }).then().tag('g', '100 pulls', 'warn'),
      },
    ],
    keep: [['nginx', 'No name in front: a Docker Official Image.'], ['Badge', 'Official, Hardened, Verified Publisher or Sponsored OSS.'], ['docker login', 'Raises the limit for downloads.']],
    check: {
      q: 'Your pipeline suddenly fails with "too many requests" when pulling. What is the simplest fix?',
      options: ['Use another tag', 'Sign in to Docker Hub in the pipeline', 'Restart Docker'],
      answer: 1,
      why: 'Without a sign-in all jobs behind one internet address share the same 100 pulls.',
    },
  },

  'testcontainers': {
    summary: 'Tests against a real database instead of an imitation. The test starts a container, uses it and throws it away.',
    view: { az: 13, el: 23 },
    scene: (k) => {
      k.doc('t', 'order.test.js', 'start postgres\nconnect\nsave an order\nread it back\nstop', { at: [-5, 0, 0], w: 3, h: 2.2, size: 0.26, paint: 'plum' });
      k.host('h', 'Docker', { at: [2.2, 0, 0], w: 9, d: 4.6 });
      k.app('db', { at: [0.4, 0, -0.1], w: 3.4, d: 2, text: 'postgres', proc: 'postgres', paint: 'green', hidden: true });
      k.port('p', '49153', { at: [-1.85, 0, -0.1], ry: -Math.PI / 2, s: 0.85, hidden: true });
      k.app('ry', { at: [4.8, 0, -0.1], w: 2.4, d: 1.7, text: 'ryuk', proc: 'cleanup', paint: 'slate', hidden: true });
      k.icon('ok', 'check', { at: [-5, 2.4, 0], paint: 'green', s: 0.8, hidden: true });
    },
    steps: [
      {
        title: 'Imitations lie',
        text: 'Tests often use a fake database in memory. It accepts things that the real one refuses, so the error only shows up in production.',
        run: (s) => s.tag('t', 'Tested against a fake', 'warn', { at: 0.4 }),
      },
      {
        title: 'The test starts a container',
        text: 'Testcontainers is a library for Java, Go, Node.js, Python and others. Your test code asks for a PostgreSQL, and the library starts it through Docker and waits until it is ready.',
        code: file('order.test.js', 'import { PostgreSqlContainer } from "@testcontainers/postgresql";\n\nconst db = await new PostgreSqlContainer("postgres:18").start();', 3),
        run: (s) => s.tag('t', '').set('t', { hl: 0 }, { dur: 0.1 }).send(['t', 'h'], { shape: 'sheet', dur: 0.7 }).then().show('db', { from: 'drop' }).then().start('db').tag('db', 'Real PostgreSQL', 'good'),
      },
      {
        title: 'A free port each time',
        text: 'The container gets a random free port, and the library tells you which. So several tests can run side by side without getting in each other\'s way.',
        code: file('order.test.js', 'const client = new Client({ connectionString: db.getConnectionUri() });\nawait client.connect();', 1),
        run: (s) => s.tag('db', '').set('t', { hl: 1 }, { dur: 0.2 }).show('p', { from: 'rise' }).then().tag('p', 'Random port', 'info').send(['t', 'p', 'db.p'], { dur: 1 }),
      },
      {
        title: 'Test the real thing',
        text: 'Now your code talks to exactly the version you use in production. The same works for Redis, Kafka, browsers or your own image.',
        run: (s) => s.tag('p', '').set('t', { hl: 2 }, { dur: 0.1 }).send(['t', 'p', 'db.p'], { dur: 0.9, label: 'INSERT' }).then().set('t', { hl: 3 }, { dur: 0.1 }).send(['db.p', 'p', 't'], { dur: 0.9, color: 'green', label: '1 row' }).then().show('ok', { from: 'drop' }).tag('ok', 'Test passed', 'good'),
      },
      {
        title: 'Clean at the end',
        text: 'stop removes the container. If the test crashes before that, a small helper container called Ryuk clears up. In a pipeline you only need a machine with Docker.',
        code: file('order.test.js', 'await client.end();\nawait db.stop();', 2),
        run: (s) => s.tag('ok', '').set('t', { hl: 4 }, { dur: 0.2 }).show('ry', { from: 'drop' }).then().start('ry').send(['ry.p', 'db'], { dur: 0.7, color: 'slate' }).then().stop('db').then().hide(['db', 'p']).tag('ry', 'Nothing is left', 'good'),
      },
    ],
    keep: [['Testcontainers', 'Library that starts containers from your test code.'], ['getConnectionUri()', 'Address with the random port.'], ['Ryuk', 'Helper that removes forgotten containers.']],
    check: {
      q: 'Why does Testcontainers use a random port?',
      options: ['For security', 'So that tests can run at the same time without conflicts', 'Docker doesn\'t allow fixed ones'],
      answer: 1,
      why: 'Two tests with the same fixed port would block each other. The library tells your code which one it got.',
    },
  },

  'build-cloud': {
    summary: 'Build Cloud runs your builds on Docker\'s machines. Offload also runs your containers there. The commands stay the same.',
    view: { az: 12, el: 24 },
    scene: (k) => {
      k.host('pc', 'Your laptop', { at: [-4.6, 0, 0], w: 5, d: 4.2 });
      k.terminal('t', { at: [-5.7, 0, 0], text: '$ docker\n  buildx build', w: 2 });
      k.gauge('g', 'cpu', { at: [-3.3, 0, 0.6], paint: 'red', h: 1.8, v: 0.1 });
      k.zone('cl', 'Docker cloud', { at: [3.6, 0, 0], w: 8, d: 5, paint: 'sky', hidden: true });
      k.server('b1', 'amd64', { at: [1.2, 0, -0.7], hidden: true });
      k.server('b2', 'arm64', { at: [3, 0, -0.7], hidden: true });
      k.drum('ca', 'cache', { at: [2.1, 0, 1.4], w: 1.4, h: 0.7, paint: 'yellow', hidden: true });
      k.app('sb', { at: [5.7, 0.05, -0.2], w: 2.9, d: 1.9, text: 'shop', proc: 'node', hidden: true });
      k.block('im', 'shop:1.5', { at: [-3.4, 0, 1.6], w: 1.8, h: 0.45, d: 0.7, paint: 'blue', hidden: true });
    },
    steps: [
      {
        title: 'The laptop groans',
        text: 'Large builds take all of your computer\'s power. Building for another processor is even slower, because it has to be emulated.',
        code: sh('$ docker buildx build --platform linux/amd64,linux/arm64 -t me/shop:1.5 .', 1),
        run: (s) => s.set('g', { v: 1 }, { dur: 1.2 }).then().tag('g', 'Busy for minutes', 'bad'),
      },
      {
        title: 'Build in the cloud',
        text: 'Docker Build Cloud is a builder like any other, but it runs on Docker\'s machines. You need a paid plan or the trial. Create the builder on Docker\'s website first, then connect to it.',
        code: sh('$ docker buildx create --driver cloud myorg/default', 1),
        run: (s) => s.tag('g', '').set('g', { v: 0.08 }, { dur: 0.5 }).show('cl').then().show(['b1', 'b2'], { from: 'drop', stagger: 0.2 }).tag('b1', 'cloud driver', 'info'),
      },
      {
        title: 'Real machines for both platforms',
        text: 'The cloud has an amd64 and an arm64 machine, so nothing is emulated. Your files travel there encrypted, and the image comes back or goes to a registry.',
        code: sh('$ docker buildx build --builder cloud-myorg-default \\\n    --platform linux/amd64,linux/arm64 -t me/shop:1.5 --push .', 1),
        run: (s) => s.tag('b1', '').send(['t', 'b1'], { shape: 'box', color: 'sand', dur: 1.1 }).send(['t', 'b2'], { shape: 'box', color: 'sand', dur: 1.2 }).then().set(['b1', 'b2'], { glow: 0.35 }).then(0.3).send(['b1', 'im'], { shape: 'box', color: 'blue', dur: 1 }).then(-0.1).show('im', { from: 'pop' }),
      },
      {
        title: 'One cache for the team',
        text: 'The cache is in the cloud too. If a colleague or the pipeline has already built a step, you get the result at once.',
        run: (s) => s.show('ca', { from: 'rise' }).then().stream(['ca', 'b1'], { shape: 'box', color: 'yellow', count: 1, dur: 1.6 }).stream(['ca', 'b2'], { shape: 'box', color: 'yellow', count: 1, dur: 1.6 }).tag('ca', 'Shared by everyone', 'good'),
      },
      {
        title: 'Offload: run containers there too',
        text: 'Docker Offload gives you a cloud sandbox for running containers. Your docker commands then work there, and ports and files are passed through. It is a paid service, billed by time.',
        code: sh('$ docker offload create            # switches your context to the cloud\n$ docker run -d -p 3000:3000 me/shop:1.5\n$ docker --cloud run --rm hello-world       # only this one command', 1, 3),
        run: (s) => s.tag('ca', '').show('sb', { from: 'drop' }).then().start('sb').stream(['t', 'sb.p'], { count: 2, dur: 2.4 }).tag('sb', 'Runs in the cloud', 'info'),
      },
    ],
    keep: [['docker buildx create --driver cloud ORG/NAME', 'Connect to a cloud builder.'], ['docker offload create', 'Use a cloud sandbox for all commands.'], ['docker --cloud ...', 'Run one command in the cloud.']],
    check: {
      q: 'What is the difference between Build Cloud and Offload?',
      options: ['None', 'Build Cloud only builds images, Offload also runs containers', 'Offload is only for Windows'],
      answer: 1,
      why: 'Build Cloud is a remote builder. Offload moves the running of containers to the cloud as well.',
    },
  },

  'model-runner': {
    summary: 'Docker Model Runner downloads and runs AI models on your own computer, with commands you already know.',
    view: { az: 13, el: 23 },
    scene: (k) => {
      k.registry('hub', 'Docker Hub: ai/', { at: [-6, 0, -0.6], w: 2.9 });
      k.host('pc', 'Your computer', { at: [1.8, 0, 0], w: 10, d: 4.8 });
      k.block('m', 'smollm2', { at: [-1.4, 0, 0], w: 2, h: 1.1, d: 1.4, paint: 'plum', hidden: true });
      k.block('mr', 'Model Runner', { at: [-1.4, 0, 0], w: 2.6, h: 0.35, d: 2, paint: 'yellow' });
      k.chip('g', 'GPU', { at: [1.2, 0, -1.1], w: 1.4 });
      k.app('app', { at: [4.4, 0, 0], w: 3.4, d: 2, text: 'chat-app', proc: 'node', hidden: true });
    },
    steps: [
      {
        title: 'A model is a file with numbers',
        text: 'A language model consists of millions or billions of numbers. To use it you need a program that calculates with them. Model Runner is that program, and it treats models much like images.',
        run: (s) => s.pulse('mr').tag('mr', 'Runs models for you', 'info', { at: 0.4 }),
      },
      {
        title: 'Pull a model',
        text: 'Models are kept in registries, on Docker Hub under ai/. You can also get them from Hugging Face. In Docker Desktop, switch Model Runner on under Settings, AI first.',
        code: sh('$ docker model pull ai/smollm2\n$ docker model ls', 1),
        run: (s) => s.tag('mr', '').send(['hub', 'mr'], { shape: 'box', color: 'plum', dur: 1.2, label: 'ai/smollm2' }).then().move('m', { y: 0.35 }, { dur: 0.01 }).show('m', { from: 'drop' }),
      },
      {
        title: 'Talk to it',
        text: 'run answers one question, or opens a chat if you give none. Everything stays on your computer. With a suitable graphics card it is much faster.',
        code: sh('$ docker model run ai/smollm2 "Give me a fact about whales."', 1),
        run: (s) => s.set('g', { glow: 0.4 }).stream(['m', 'g'], { color: 'plum', count: 2, dur: 1.2 }).tag('m', 'Stays on your computer', 'good'),
      },
      {
        title: 'For your programs: an API',
        text: 'Model Runner speaks the same language as the OpenAI API, so many libraries work after you change the address. Containers in Docker Desktop reach it at model-runner.docker.internal.',
        code: sh('$ curl http://model-runner.docker.internal/engines/v1/chat/completions \\\n    -H "Content-Type: application/json" \\\n    -d \'{"model":"ai/smollm2","messages":[{"role":"user","content":"Hello"}]}\'', 1),
        run: (s) => s.tag('m', '').show('app', { from: 'drop' }).then().start('app').stream(['app.p', 'm'], { count: 1, dur: 2, label: 'question' }).stream(['m', 'app.p'], { count: 1, dur: 2.4, color: 'plum' }),
      },
      {
        title: 'In Compose',
        text: 'List the model in the Compose file and give it to a service. Compose downloads it, starts it and passes the address to your container in a variable.',
        code: file('compose.yaml', 'services:\n  chat-app:\n    image: my-chat-app\n    models:\n      - llm\nmodels:\n  llm:\n    model: ai/smollm2', 4, 6, 8),
        run: (s) => s.stream(['app.p', 'm'], { count: 1, dur: 2 }).tag('app', 'Gets LLM_URL and LLM_MODEL', 'good'),
      },
    ],
    keep: [['docker model pull ai/NAME', 'Download a model.'], ['docker model run ai/NAME', 'Ask or chat.'], ['models: in Compose', 'Give a model to a service.']],
    check: {
      q: 'You use Model Runner for a private document. Where is the text processed?',
      options: ['On Docker\'s servers', 'On your own computer', 'At OpenAI'],
      answer: 1,
      why: 'Model Runner works locally. Only the interface looks like the one of OpenAI.',
    },
  },

  'sandboxes': {
    summary: 'An AI agent that writes code also runs commands. A sandbox gives it a small computer of its own, where it can\'t harm yours.',
    view: { az: 13, el: 23 },
    scene: (k) => {
      k.host('pc', 'Your computer', { at: [0, 0, 0], w: 13, d: 5.4 });
      k.folder('home', 'your files', { at: [-5.2, 0, -1], w: 1.6 });
      k.folder('proj', 'project', { at: [-2.9, 0, 0.8], w: 1.6, paint: 'blue' });
      k.zone('vm', 'sandbox (microVM)', { at: [2.4, 0, 0], w: 5, d: 4.6, paint: 'orange', hidden: true });
      k.agent('ag', 'agent', { at: [1.4, 0.05, 0.7] });
      k.daemon('d', { at: [3.5, 0.05, -0.4], w: 1.8, hidden: true });
      k.wall('px', 'proxy', { at: [5.6, 0, 0], ry: Math.PI / 2, w: 3.6, h: 1.9, paint: 'yellow', hidden: true });
      k.icon('key', 'key', { at: [5.6, 1.95, 0], s: 0.6, paint: 'yellow', hidden: true });
      k.server('net', 'internet', { at: [8, 0, 0] });
    },
    steps: [
      {
        title: 'An agent with full access',
        text: 'A coding agent installs packages, deletes files and starts programs. On your computer it can do all that you can. One mistake, or one manipulated web page, is enough.',
        run: (s) => s.send(['ag', 'home'], { color: 'red', dur: 1 }).then().set('home', { color: 'red' }, { dur: 0.3 }).tag('home', 'Within reach', 'bad'),
      },
      {
        title: 'A small computer of its own',
        text: 'Docker Sandboxes puts the agent into a light virtual machine. It has its own kernel, files and network. That is a stronger wall than a container. You use a separate program called sbx.',
        code: sh('$ sbx run --name my-sandbox codex', 1),
        run: (s) => s.tag('home', '').set('home', { color: 'sand' }).show('vm').then().tag('vm', 'Own kernel', 'good').send(['ag', 'home'], { color: 'red', blocked: true, dur: 1 }),
      },
      {
        title: 'It sees only the project',
        text: 'The folder you start it in is shared, so you can follow the changes in your editor. The agent can change or delete files there, so keep them in Git. With --clone it works on a copy.',
        code: sh('$ sbx run --clone codex .\n$ git diff', 1),
        run: (s) => s.tag('vm', '').stream(['ag', 'proj'], { shape: 'sheet', color: 'white', count: 2, dur: 1.8 }).tag('proj', 'Shared', 'info'),
      },
      {
        title: 'Its own Docker',
        text: 'Inside the sandbox runs a separate Docker daemon. The agent can build images and start containers without seeing yours. Remove the sandbox and they are gone.',
        code: sh('$ sbx ls\n$ sbx rm my-sandbox', 1, 2),
        run: (s) => s.tag('proj', '').show('d', { from: 'drop' }).then().stream(['ag', 'd'], { count: 1, dur: 1.4 }).tag('d', 'Not your daemon', 'good'),
      },
      {
        title: 'Everything out goes through a gate',
        text: 'A proxy checks each connection against your rules. It also adds keys to requests on the way out, so the agent can use a service without ever seeing the key.',
        code: sh('$ sbx policy allow network registry.npmjs.org\n$ sbx policy log', 1),
        run: (s) => s.tag('d', '').show('px', { from: 'rise' }).show('key', { from: 'drop', at: 0.4 }).then().send(['ag', 'px', 'net'], { color: 'green', dur: 1.3, label: 'npmjs.org' }).then().send(['ag', 'px'], { color: 'red', dur: 0.9, blocked: true, label: 'unknown' }).then().tag('px', 'Only what you allow', 'good'),
      },
    ],
    keep: [['sbx run AGENT', 'Start an agent in a sandbox for this folder.'], ['--clone', 'Let it work on a copy.'], ['sbx policy allow network HOST', 'Allow a destination.'], ['sbx rm NAME', 'Remove the sandbox.']],
    check: {
      q: 'Why does a sandbox use a small virtual machine and not just a container?',
      options: ['It is faster', 'It has its own kernel, so the wall is stronger', 'Containers have no network'],
      answer: 1,
      why: 'Containers share the kernel of the host. For code that nobody has read, a separate kernel is safer.',
    },
  },

  'mcp-toolkit': {
    summary: 'MCP connects AI programs with tools. Docker runs these tools in containers and gives all your programs one way in.',
    view: { az: 12, el: 24 },
    scene: (k) => {
      k.block('c1', 'VS Code', { at: [-5.6, 1.8, 0], w: 1.9, h: 0.8, d: 1, paint: 'blue' });
      k.block('c2', 'Cursor', { at: [-5.6, 0.9, 0], w: 1.9, h: 0.8, d: 1, paint: 'slate' });
      k.block('c3', 'Zed', { at: [-5.6, 0, 0], w: 1.9, h: 0.8, d: 1, paint: 'teal' });
      k.host('h', 'Docker', { at: [3, 0, 0], w: 12.4, d: 4.4 });
      k.block('gw', 'MCP Gateway', { at: [-1.7, 0, 0], w: 2.2, h: 1.1, d: 2.4, paint: 'yellow', hidden: true });
      const c = (id: string, t: string, x: number, z: number, p: string) => k.app(id, { at: [x, 0, z], w: 2.6, d: 1.7, text: t, paint: p, hidden: true });
      c('s1', 'github', 1.7, 0, 'plum'); c('s2', 'playwright', 4.7, 0, 'green'); c('s3', 'postgres', 7.7, 0, 'orange');
      k.icon('key', 'key', { at: [-1.7, 1.2, 0], s: 0.65, paint: 'yellow', hidden: true });
    },
    steps: [
      {
        title: 'AI programs need tools',
        text: 'An assistant can only write text unless it has tools: read a GitHub issue, open a web page, ask a database. MCP, the Model Context Protocol, is a common plug for such tools.',
        run: (s) => s.pulse(['c1', 'c2', 'c3'], { stagger: 0.2 }).tag('c2', 'All by hand', 'warn', { at: 0.5 }),
      },
      {
        title: 'Tools from a catalog',
        text: 'The usual way is to install each tool server on your computer and trust it. Docker\'s catalog offers more than 300 checked servers as container images, so they run separated from your system.',
        code: sh('$ docker mcp catalog server ls mcp/docker-mcp-catalog', 1),
        run: (s) => s.tag('c2', '').show(['s1', 's2', 's3'], { from: 'drop', stagger: 0.25 }).then().start(['s1', 's2', 's3']).tag('s2', 'Each in its container', 'good'),
      },
      {
        title: 'One gateway',
        text: 'Programs don\'t connect to every server. They talk to the MCP Gateway, which starts the right container and passes the request on.',
        code: sh('$ docker mcp client connect vscode --profile web-dev', 1),
        run: (s) => s.tag('s2', '').show('gw', { from: 'rise' }).then().stream(['c1', 'gw', 's1'], { count: 1, dur: 2.2 }).stream(['c2', 'gw', 's2'], { count: 1, dur: 2.6, color: 'green' }).stream(['c3', 'gw', 's3'], { count: 1, dur: 2.4, color: 'sky' }),
      },
      {
        title: 'Profiles',
        text: 'A profile is a named set of servers. web-dev gets GitHub and a browser, backend gets the database. Give an assistant only the tools it needs for the job.',
        code: sh('$ docker mcp profile create --name web-dev\n$ docker mcp profile server ls --filter profile=web-dev', 1),
        run: (s) => s.set('s3', { o: 0.25 }, { dur: 0.5 }).then().tag('s1', 'web-dev', 'info').tag('s2', 'web-dev', 'info').stream(['c1', 'gw', 's1'], { count: 1, dur: 2.2 }).stream(['c1', 'gw', 's2'], { count: 1, dur: 2.6 }),
      },
      {
        title: 'Keys and care',
        text: 'The gateway also looks after sign-ins, so keys aren\'t scattered over the settings of many programs. A tool can still do what you allow it, so read what it asks for before you add it.',
        run: (s) => s.tag(['s1', 's2'], '').show('key', { from: 'drop' }).then().tag('key', 'Keys in one place', 'good'),
      },
    ],
    keep: [['MCP', 'Common plug between AI programs and tools.'], ['docker mcp profile create', 'Make a named set of servers.'], ['docker mcp client connect', 'Connect a program to a profile.']],
    check: {
      q: 'What is the advantage of running an MCP server in a container?',
      options: ['It gets smarter', 'Its code is separated from your computer', 'It needs no internet'],
      answer: 1,
      why: 'A tool server is foreign code. In a container it sees only what you give it.',
    },
  },

  'organization-controls': {
    summary: 'In a company, administrators can decide centrally what Docker Desktop may do on every computer.',
    view: { az: 12, el: 35 },
    scene: (k) => {
      k.block('ad', 'Administrator', { at: [-6, 0, 0], w: 2.4, h: 1, d: 1.3, paint: 'plum' });
      for (let i = 0; i < 3; i++) k.host(`p${i + 1}`, `Developer ${i + 1}`, { at: [-1.6, 0, -3.5 + i * 3.5], w: 4, d: 2.1 });
      for (let i = 0; i < 3; i++) k.terminal(`t${i + 1}`, { at: [-2.3, 0, -3.5 + i * 3.5], w: 1.4, text: '$ docker' });
      for (let i = 0; i < 3; i++) k.icon(`l${i + 1}`, 'lock', { at: [-0.3, 0.05, -3.5 + i * 3.5], s: 0.7, paint: 'yellow', hidden: true });
      k.registry('r1', 'Company registry', { at: [3.6, 0, -1.2], w: 2.8 });
      k.registry('r2', 'Unknown registry', { at: [7.4, 0, -1.2], w: 2.8 });
    },
    steps: [
      {
        title: 'Hundreds of computers',
        text: 'Each developer has Docker Desktop and could switch off protections or load images from anywhere. A company wants the same rules for all. The functions here need a Docker Business subscription.',
        run: (s) => s.send(['r2', 't2'], { shape: 'box', color: 'red', dur: 1.1 }).then().tag('t2', 'From anywhere', 'warn'),
      },
      {
        title: 'Lock the settings',
        text: 'Settings Management sets values for all computers and can lock them, so nobody changes them back. Everyone has to sign in, or the rules wouldn\'t apply.',
        code: file('admin-settings.json', '{\n  "configurationFileVersion": 2,\n  "enhancedContainerIsolation": { "locked": true, "value": true }\n}', 3),
        run: (s) => s.tag('t2', '').send(['ad', 't1'], { shape: 'sheet', dur: 0.8 }).send(['ad', 't2'], { shape: 'sheet', dur: 0.8 }).send(['ad', 't3'], { shape: 'sheet', dur: 0.8 }).then().show(['l1', 'l2', 'l3'], { from: 'drop', stagger: 0.15 }).tag('l1', 'Set and locked', 'good'),
      },
      {
        title: 'Which registries, which images',
        text: 'Registry Access Management allows only the registries on a list. Image Access Management decides which kinds of images from Docker Hub are allowed, for example only official ones and your own.',
        run: (s) => s.tag('l1', '').send(['t1', 'r1'], { color: 'green', dur: 1 }).send(['t3', 'r2'], { color: 'red', dur: 1, blocked: true }).then().tag('r1', 'Allowed', 'good').tag('r2', 'Blocked', 'bad').set('r2', { o: 0.4 }, { dur: 0.4 }),
      },
      {
        title: 'Enhanced Container Isolation',
        text: 'All containers run in a user namespace, so root inside is a normal user outside. This holds even for --privileged. Developers work as before and mostly don\'t notice.',
        code: sh('$ docker run --rm alpine cat /proc/self/uid_map\n         0     100000      65536', 2),
        run: (s) => s.tag(['r1', 'r2'], '').set(['l1', 'l2', 'l3'], { color: 'green' }, { dur: 0.4 }).then().tag('l2', 'Root inside is 100000 outside', 'good'),
      },
      {
        title: 'Containers without internet',
        text: 'Air-gapped containers limit where containers may connect to, for example only to the company network. Together these rules keep a bad image from causing much harm.',
        run: (s) => s.tag('l2', '').send(['p3', [9, 1.5, 3.6]], { blocked: true, color: 'red', dur: 1 }).then().stream(['t1', 'r1'], { color: 'green', count: 1, dur: 2 }).stream(['t2', 'r1'], { color: 'green', count: 1, dur: 2.3 }).tag('r1', 'Only inside the company', 'info'),
      },
    ],
    keep: [['Settings Management', 'Set and lock settings for all.'], ['Registry and Image Access Management', 'Which sources are allowed.'], ['Enhanced Container Isolation', 'Root in containers has no power outside.']],
    check: {
      q: 'Why must developers sign in for these rules to apply?',
      options: ['To count downloads', 'Docker Desktop learns from the account which organization\'s rules hold', 'To get updates'],
      answer: 1,
      why: 'Without a sign-in Docker Desktop doesn\'t know which company the computer belongs to. So companies enforce it.',
    },
  },
};
