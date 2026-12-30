import { file, sh, type LessonDef } from '../engine/script';

export const lessons: Record<string, LessonDef> = {
  'bridge-network': {
    summary: 'Every container gets its own network card and address. A bridge on the host connects them, like a switch.',
    view: { az: 14, el: 34 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [0, 0, 0], w: 11, d: 5.6 });
      k.bridge('br', 'docker0   172.17.0.1', { at: [0, 0, -1.3], w: 4.4, d: 1 });
      k.app('a', { at: [-3.4, 0, 1.1], w: 3, d: 1.9, text: 'a', sub: '172.17.0.2', proc: 'app', hidden: true });
      k.app('b', { at: [3.4, 0, 1.1], w: 3, d: 1.9, text: 'b', sub: '172.17.0.3', proc: 'app', paint: 'blue', hidden: true });
      k.wire('wa', ['a', 'top'], ['br', 'top'], { arc: 0.4, r: 0.06, v: 0, hidden: true });
      k.wire('wb', ['b', 'top'], ['br', 'top'], { arc: 0.4, r: 0.06, v: 0, hidden: true });
      k.port('eth', 'eth0', { at: [0, 0, -2.75], s: 0.9, paint: 'white' });
      k.zone('net', 'Internet', { at: [0, 0, -5.2], w: 6, d: 2, paint: 'plum' });
    },
    steps: [
      {
        title: 'A switch made of software',
        text: 'When the Docker daemon starts on Linux it creates a virtual switch called docker0. Containers that don\'t ask for another network are plugged into it. This is the default bridge network.',
        code: sh('$ docker network ls\nNETWORK ID     NAME      DRIVER    SCOPE\n1f2b3c4d5e6f   bridge    bridge    local\n2a3b4c5d6e7f   host      host      local\n3b4c5d6e7f8a   none      null      local', 3),
        run: (s) => s.pulse('br', { at: 0.3 }).tag('br', 'Virtual switch', 'info', { at: 0.5 }),
      },
      {
        title: 'Each container gets a cable',
        text: 'Docker creates a pair of virtual network cards: one end in the container, seen there as eth0, the other end in the bridge. The container also gets an address from the bridge\'s range.',
        code: sh('$ docker run -d --name a nginx\n$ docker run -d --name b nginx'),
        run: (s) => { s.tag('br', ''); for (const [c, w, t] of [['a', 'wa', 0], ['b', 'wb', 0.7]] as const) s.at(t).show(c, { from: 'rise' }).set(w, { s: 1 }, { dur: 0.01, at: t + 0.5 }).set(w, { v: 1 }, { dur: 0.6, at: t + 0.5 }).start(c, { at: t + 0.9 }); s.then().tag('a', 'Own card, own address', 'info'); },
      },
      {
        title: 'They can reach each other',
        text: 'On the default bridge containers talk by address. a sends a packet, the bridge looks up which cable leads to 172.17.0.3 and passes it on.',
        code: sh('$ docker exec a curl -s http://172.17.0.3\n<title>Welcome to nginx!</title>', 1),
        run: (s) => s.tag('a', '').stream(['a.p', 'wa', ['wb', 'rev'], 'b.p'], { count: 3, dur: 2.6, arc: 0.3 }).pulse('br', { at: 0.6 }),
      },
      {
        title: 'And the internet',
        text: 'Packets for the outside leave through the host\'s own network card. On the way the host replaces the container\'s private address with its own. This is called masquerading.',
        code: sh('$ docker run --rm busybox ping -c1 docker.com', 1),
        run: (s) => s.stream(['a.p', 'wa', 'eth', 'net'], { count: 2, dur: 2.4, arc: 0.3, label: 'from 172.17.0.2' }).tag('eth', 'Leaves with the host\'s address', 'info', { at: 1 }),
      },
      {
        title: 'Nobody gets in uninvited',
        text: 'Other machines cannot open connections to these private addresses. That needs a published port. The host itself can reach the containers directly.',
        run: (s) => s.tag('eth', '').send(['net', 'eth'], { blocked: true, color: 'plum', label: 'to 172.17.0.2', dur: 1.2 }).then().tag('eth', 'No way in without -p', 'good'),
      },
    ],
    keep: [['docker network ls', 'List networks.'], ['docker network inspect bridge', 'Address range and connected containers.'], ['docker inspect NAME', 'Shows the address of one container.']],
    check: {
      q: 'Two containers run on the default bridge. How can one reach the other?',
      options: ['By its container name', 'By its IP address', 'Not at all'],
      answer: 1,
      why: 'Name lookup does not work on the default bridge. The next lesson shows networks where it does.',
    },
  },

  'container-dns': {
    summary: 'On a network you create yourself, containers find each other by name.',
    view: { az: 13, el: 26 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [0, 0, 0], w: 11.4, d: 5.4 });
      k.zone('n', 'app-net', { at: [0, 0, 0.2], w: 10.6, d: 4.4, paint: 'teal', hidden: true });
      k.app('web', { at: [-3.3, 0.06, 0.7], w: 3.1, d: 1.9, text: 'web', sub: '172.18.0.2', proc: 'node' });
      k.app('db', { at: [3.3, 0.06, 0.7], w: 3.1, d: 1.9, text: 'db', sub: '172.18.0.3', proc: 'postgres', paint: 'green' });
      k.block('dns', 'DNS', { at: [0, 0.06, -1.1], w: 2.4, h: 0.8, d: 1, paint: 'yellow', sub: '127.0.0.11', hidden: true });
      k.app('db2', { at: [3.3, 0.06, 0.7], w: 3.1, d: 1.9, text: 'db', sub: '172.18.0.7', proc: 'postgres', paint: 'green', hidden: true });
    },
    steps: [
      {
        title: 'Addresses are not reliable',
        text: 'A container can get a different address each time it is created. An app that has 172.17.0.3 written in its settings breaks as soon as the database is replaced.',
        code: sh('$ docker exec web ping db\nping: db: Temporary failure in name resolution', 1),
        run: (s) => s.start(['web', 'db']).then().send(['web.p', [0, 1.9, 0.7]], { blocked: true, label: 'db?', dur: 1 }).then().tag('web', 'Who is db?', 'bad'),
      },
      {
        title: 'Create your own network',
        text: 'A network you define comes with a built-in name service. Every container on it is registered there under its name.',
        code: sh('$ docker network create app-net\n$ docker run -d --name db --network app-net -e POSTGRES_PASSWORD=example postgres:18\n$ docker run -d --name web --network app-net my-web', 1),
        run: (s) => s.tag('web', '').show('n').then().show('dns', { from: 'drop' }).then().send(['db', 'dns'], { label: 'db', color: 'green', dur: 0.8 }).send(['web', 'dns'], { label: 'web', color: 'red', dur: 0.8, at: 1.6 }).then().tag('dns', 'Knows every name', 'info'),
      },
      {
        title: 'Ask for a name',
        text: 'web asks the name service at 127.0.0.11 for "db" and gets the current address. Your app does this without knowing, just by using db as the host name.',
        code: file('settings', 'DATABASE_URL=postgres://user:pass@db:5432/shop', 1),
        run: (s) => s.tag('dns', '').send(['web.p', 'dns'], { label: 'where is db?', dur: 1 }).then().send(['dns', 'web.p'], { label: '172.18.0.3', color: 'white', dur: 1 }).then().stream(['web.p', 'db.p'], { count: 3, color: 'yellow' }),
      },
      {
        title: 'Replace the database',
        text: 'The new container has another address, but the same name. The name service is updated and web finds it again without any change.',
        code: sh('$ docker rm -f db\n$ docker run -d --name db --network app-net -e POSTGRES_PASSWORD=example postgres:18'),
        run: (s) => s.hide('db').then().show('db2', { from: 'drop' }).then().start('db2').send(['db2', 'dns'], { label: 'db is now .7', color: 'green', dur: 0.9 }).then().stream(['web.p', 'db2.p'], { count: 3 }).tag('db2', 'New address, same name', 'good'),
      },
      {
        title: 'Join and leave at any time',
        text: 'A running container can be connected to a network or taken off it, and can have extra names there. Prefer your own networks over the default bridge for everything you build.',
        code: sh('$ docker network connect --alias cache app-net redis\n$ docker network disconnect app-net redis', 1),
        run: (s) => s.tag('db2', '').pulse('n').tag('n', '', 'plain').tag('dns', 'Names and aliases', 'info').stream(['web.p', 'db2.p'], { count: 3 }),
      },
    ],
    keep: [['docker network create NAME', 'Your own bridge network with name lookup.'], ['--network NAME', 'Join it when starting a container.'], ['docker network connect NET NAME', 'Join later.']],
    check: {
      q: 'web cannot find the host name "db". Both containers run. What is the most likely cause?',
      options: ['They are not on the same user-defined network', 'Port 5432 is not published', 'The image has no DNS client'],
      answer: 0,
      why: 'Containers on one user-defined network find each other by name and need no published ports between them.',
    },
  },

  'network-isolation': {
    summary: 'Containers on different networks cannot talk to each other. Use that to keep the database away from the front door.',
    view: { az: 12, el: 30 },
    scene: (k) => {
      k.host('pc', 'Docker host', { at: [0.6, 0, 0], w: 13, d: 5.4 });
      k.zone('front', 'frontend', { at: [-2.3, 0, 0], w: 6.6, d: 4.4, paint: 'sky' });
      k.zone('back', 'backend', { at: [3.6, 0, 0], w: 6.2, d: 4.4, paint: 'green' });
      k.app('proxy', { at: [-3.9, 0.06, 0], w: 2.8, d: 1.9, text: 'proxy', proc: 'nginx' });
      k.app('api', { at: [0.7, 0.06, 0], w: 2.8, d: 1.9, text: 'api', proc: 'node', paint: 'blue' });
      k.app('db', { at: [5, 0.06, 0], w: 2.8, d: 1.9, text: 'db', proc: 'postgres', paint: 'green' });
      k.browser('u', { at: [-8, 0, 0.4], w: 2.2, h: 1.5, sub: 'shop.example', text: ' Shop' });
      k.port('p', '443', { at: [-5.85, 0, 0], ry: -Math.PI / 2, s: 0.9 });
      k.icon('bug', 'bug', { in: 'proxy', at: [-0.9, 0.5, 0.2], s: 0.6, paint: 'red', hidden: true });
    },
    steps: [
      {
        title: 'One network for everything',
        text: 'If all containers share a network, any of them can open a connection to the database, including the one that faces the internet.',
        run: (s) => s.start(['proxy', 'api', 'db']).then().stream(['proxy.p', 'db.p'], { count: 2, color: 'red', dur: 2.2 }).tag('db', 'Everyone can knock', 'warn'),
      },
      {
        title: 'Two networks',
        text: 'Create one network for what faces the outside and one for what stays inside. The proxy joins only the first, the database only the second.',
        code: sh('$ docker network create frontend\n$ docker network create --internal backend', 1, 2),
        run: (s) => s.tag('db', '').pulse('front').pulse('back', { at: 0.6 }).tag('proxy', 'Only frontend', 'info', { at: 0.6 }).tag('db', 'Only backend', 'info', { at: 1.2 }),
      },
      {
        title: 'The api stands in both',
        text: 'A container can be connected to several networks and gets a network card in each. Only the api can reach both sides.',
        code: sh('$ docker run -d --name api --network frontend --network backend my-api', 1),
        run: (s) => s.tag(['proxy', 'db'], '').stream(['u', 'p', 'proxy.p'], { count: 2, dur: 2 }).stream(['proxy.p', 'api.p'], { count: 2, dur: 1.8 }).stream(['api.p', 'db.p'], { count: 2, dur: 1.8, color: 'green' }).tag('api', 'In both networks', 'good'),
      },
      {
        title: 'A break-in stays small',
        text: 'Suppose someone takes over the proxy. From there the database cannot be reached: the name is unknown and packets between the two networks are dropped.',
        code: sh('$ docker exec proxy ping db\nping: bad address \'db\'', 1),
        run: (s) => s.tag('api', '').show('bug', { from: 'drop' }).then().send(['bug', [2.6, 1.8, 0]], { blocked: true, color: 'red', dur: 1.2 }).then().tag('proxy', 'Taken over', 'bad').tag('db', 'Out of reach', 'good'),
      },
      {
        title: '--internal closes the way out',
        text: 'A network created with --internal has no route to the outside. The database can answer the api, but it cannot send your data to a server on the internet.',
        code: sh('$ docker network create --internal backend', 1),
        run: (s) => s.tag(['proxy', 'db'], '').hide('bug').send(['db', [7.6, 1.6, 0]], { blocked: true, color: 'green', label: 'to the internet', dur: 1.2 }).then().tag('back', '', 'plain').tag('db', 'Answers the api only', 'good'),
      },
    ],
    keep: [['--network A --network B', 'Connect one container to two networks.'], ['docker network create --internal NAME', 'A network without a way out.']],
    check: {
      q: 'proxy is on "frontend" and db on "backend". How can proxy get data from db?',
      options: ['Directly by name', 'Only through a container that is on both networks', 'Only if db publishes port 5432'],
      answer: 1,
      why: 'That container, here the api, decides what may be asked. Publishing the port would open the database to the outside.',
    },
  },

  'port-publishing-nat': {
    summary: 'Publishing a port writes firewall and address translation rules on the host. Know which doors that opens.',
    view: { az: 16, el: 22 },
    scene: (k) => {
      k.host('pc', 'Docker host   203.0.113.10', { at: [1.6, 0, 0], w: 10, d: 4.8 });
      k.server('ext', 'Client', { at: [-6, 0, 0], paint: 'plum' });
      k.wall('fw', 'Host firewall', { at: [-3.1, 0, 0], ry: Math.PI / 2, w: 4.6, h: 2.2, paint: 'red' });
      k.block('nat', 'Address translation', { at: [0, 0, 0], w: 2.6, h: 1, d: 1.6, paint: 'yellow', sub: '8080 to 172.17.0.2:80' });
      k.app('web', { at: [4.4, 0, 0], w: 3.2, d: 2, text: 'web', sub: '172.17.0.2', proc: 'nginx', pid: 'port 80' });
      k.port('d', '8080', { at: [-3.1, 0, 0], ry: -Math.PI / 2, hidden: true });
      k.block('ufw', 'ufw rule: deny 8080', { at: [-1.4, 0, 1.9], w: 2.6, h: 0.5, d: 0.5, paint: 'slate', hidden: true });
    },
    steps: [
      {
        title: 'A packet arrives',
        text: 'A client connects to port 8080 of the host. The packet carries the host\'s address as its destination, because the container\'s private address is unknown outside.',
        code: sh('$ docker run -d --name web -p 8080:80 nginx', 1),
        run: (s) => s.start('web').show('d', { from: 'rise' }).then().send(['ext', 'd'], { label: 'to 203.0.113.10:8080', dur: 1.3 }),
      },
      {
        title: 'The address is rewritten',
        text: 'A rule that Docker added to the host\'s firewall changes the destination to the container\'s address and port. This is network address translation, NAT.',
        code: sh('$ sudo iptables -t nat -L DOCKER -n\nDNAT  tcp  --  0.0.0.0/0  0.0.0.0/0  tcp dpt:8080 to:172.17.0.2:80', 2),
        run: (s) => s.send(['d', 'nat'], { label: '203.0.113.10:8080', dur: 1 }).then().pulse('nat').then(-0.4).send(['nat', 'web.p'], { label: '172.17.0.2:80', color: 'green', dur: 1.1 }).then().tag('web', 'Sees a normal request', 'good'),
      },
      {
        title: 'Answers are translated back',
        text: 'The reply passes the same place in the other direction and leaves with the host\'s address. The client never learns that a container was involved.',
        run: (s) => s.tag('web', '').stream(['ext', 'd', 'nat', 'web.p'], { count: 2, dur: 3, arc: 0.4 }).stream(['web.p', 'nat', 'd', 'ext'], { count: 2, dur: 3, arc: 0.9, color: 'white' }),
      },
      {
        title: 'A trap with ufw',
        text: 'Docker sends published traffic to containers before it reaches the rules that ufw manages. A port you "blocked" in ufw can still be open to the world.',
        code: sh('$ sudo ufw deny 8080        # does not stop published ports\n$ curl http://203.0.113.10:8080\n<title>Welcome to nginx!</title>', 1),
        run: (s) => s.show('ufw', { from: 'rise' }).then().stream(['ext', 'd', 'nat', 'web.p'], { count: 2, dur: 2.6, arc: 0.5 }).tag('ufw', 'Never asked', 'bad'),
      },
      {
        title: 'Publish only where needed',
        text: 'Bind to 127.0.0.1 when only this machine needs the port, and put public traffic through one proxy. Rules of your own belong in the DOCKER-USER chain, which Docker checks first when it uses iptables.',
        code: sh('$ docker run -d -p 127.0.0.1:8080:80 nginx\n$ sudo iptables -I DOCKER-USER -i eth0 ! -s 192.0.2.0/24 -j DROP', 1, 2),
        run: (s) => s.tag('ufw', '').hide('ufw').set('d', { text: 'local' }, { dur: 0 }).send(['ext', [-3.3, 1.4, 0]], { blocked: true, dur: 1.1, label: 'to :8080' }).then().tag('d', 'Closed to the outside', 'good'),
      },
    ],
    keep: [['-p 8080:80', 'Open to every address of the host.'], ['-p 127.0.0.1:8080:80', 'Open only to this machine.'], ['DOCKER-USER', 'The iptables chain for your own rules.']],
    check: {
      q: 'You run a database with -p 5432:5432 on a cloud server and block 5432 with ufw. Is it protected?',
      options: ['Yes, ufw blocks it', 'No, published ports bypass ufw rules', 'Only if the database has a password'],
      answer: 1,
      why: 'Do not publish the port at all. Containers on the same network can reach the database without it.',
    },
  },

  'host-and-none-networks': {
    summary: 'A container can use the host\'s network directly, have no network at all, or share the one of another container.',
    view: { az: 12, el: 25 },
    scene: (k) => {
      k.host('pc', 'Docker host   192.168.1.20', { at: [0, 0, 0], w: 13.4, d: 5 });
      k.app('h', { at: [-4.7, 0, 0.3], w: 3, d: 1.9, text: 'host', proc: 'nginx', pid: 'port 80', hidden: true });
      k.app('n', { at: [-0.6, 0, 0.3], w: 3, d: 1.9, text: 'none', proc: 'job', paint: 'slate', hidden: true });
      k.app('a', { at: [3, 0, 0.3], w: 2.6, d: 1.9, text: 'api', proc: 'api', paint: 'blue', hidden: true });
      k.app('b', { at: [5.4, 0, 0.3], w: 2, d: 1.9, text: 'debug', proc: 'sh', paint: 'plum', hidden: true });
      k.port('eth', 'eth0', { at: [-4.7, 0, -1.9], paint: 'white' });
      k.port('sh', 'eth0', { at: [4.2, 0, -1.9], paint: 'white', hidden: true });
      k.wire('wh', ['h', 'top'], ['eth', 'top'], { arc: 0.3, r: 0.06, v: 0, hidden: true });
      k.wire('wa', ['a', 'top'], ['sh', 'top'], { arc: 0.3, r: 0.06, v: 0, hidden: true });
      k.wire('wb', ['b', 'top'], ['sh', 'top'], { arc: 0.3, r: 0.06, v: 0, hidden: true });
      k.wall('w', '', { at: [-0.6, 0, 1.5], w: 3.4, h: 1.1, paint: 'red', hidden: true });
    },
    steps: [
      {
        title: 'host: no separation',
        text: 'With --network host the container uses the host\'s network card as if it were an ordinary program there. No own address, no translation, and nothing to publish.',
        code: sh('$ docker run -d --network host nginx\n$ curl http://localhost:80', 1),
        run: (s) => s.show('h', { from: 'rise' }).then().set('wh', { s: 1 }, { dur: 0.01 }).set('wh', { v: 1 }).then().start('h').stream(['eth', ['wh', 'rev'], 'h.p'], { count: 2, dur: 1.8 }).tag('h', 'Port 80 of the host', 'info'),
      },
      {
        title: 'When to use it',
        text: 'It saves the translation work and suits programs that need many ports. The price: port conflicts are back, and the container can see everything on the host\'s network. -p has no effect here.',
        code: sh('$ docker run -d --network host -p 8080:80 nginx\nWARNING: Published ports are discarded when using host network mode', 2),
        run: (s) => s.tag('h', 'Fast, but not isolated', 'warn').stream(['eth', ['wh', 'rev'], 'h.p'], { count: 3, dur: 1.2 }),
      },
      {
        title: 'none: cut off',
        text: 'With --network none the container has only its own loopback interface. It suits jobs that process files and should never call out.',
        code: sh('$ docker run --rm --network none alpine ip addr\n1: lo: <LOOPBACK,UP,LOWER_UP>\n    inet 127.0.0.1/8 scope host lo', 1),
        run: (s) => s.tag('h', '').show('n', { from: 'rise' }).show('w', { at: 0.5 }).then().start('n').then().send(['n.p', [-0.6, 1.9, 1.3]], { blocked: true, dur: 0.9, arc: 0.4 }).then().tag('n', 'No way in or out', 'good'),
      },
      {
        title: 'container: share a network',
        text: 'A container can move into the network of another one. Both then have the same address and reach each other on localhost. It is a handy way to debug an image that contains no tools.',
        code: sh('$ docker run -d --name api my-api\n$ docker run --rm -it --network container:api nicolaka/netshoot\n# curl localhost:3000', 2),
        run: (s) => s.tag('n', '').show(['a', 'sh'], { from: 'rise' }).set('wa', { s: 1 }, { dur: 0.01, at: 0.5 }).set('wa', { v: 1 }, { at: 0.5 }).start('a', { at: 0.8 }).then().show('b', { from: 'drop' }).set('wb', { s: 1 }, { dur: 0.01, at: 1.9 }).set('wb', { v: 1 }, { at: 1.9 }).then().start('b').stream(['b.p', 'a.p'], { count: 2, label: 'localhost:3000', dur: 1.8 }).tag('sh', 'One network for two', 'info'),
      },
      {
        title: 'Which one to choose',
        text: 'A bridge network of your own is right for almost everything. host is for special performance or port needs, none for work that must stay offline.',
        run: (s) => s.tag('sh', '').tag('h', 'Special cases', 'plain').tag('n', 'Offline jobs', 'plain').tag('a', 'Debugging', 'plain'),
      },
    ],
    keep: [['--network host', 'Use the host\'s network directly.'], ['--network none', 'Only loopback.'], ['--network container:NAME', 'Share another container\'s network.']],
    check: {
      q: 'You start two nginx containers with --network host. What happens to the second?',
      options: ['It gets another port automatically', 'It fails, because port 80 is already in use', 'It replaces the first'],
      answer: 1,
      why: 'Without a network of its own, a container competes for ports with every program on the host.',
    },
  },

  'macvlan-ipvlan': {
    summary: 'Macvlan and ipvlan put containers straight onto your physical network, with addresses from your router\'s range.',
    view: { az: 14, el: 26 },
    scene: (k) => {
      k.zone('lan', 'Office network   192.168.1.0/24', { at: [0, 0, 0], w: 14, d: 6, paint: 'sand' });
      k.bridge('sw', 'Switch', { at: [0, 0.06, -1.8], w: 3.4, d: 0.9 });
      k.server('pr', 'Printer', { at: [-5.4, 0.06, 0.4], h: 1.1, paint: 'steel' });
      k.server('pcx', 'PC', { at: [-3.6, 0.06, 0.4], h: 1.4, paint: 'steel' });
      k.host('pc', 'Docker host   .20', { at: [2.6, 0.56, 0.8], w: 7, d: 2.6 });
      k.app('c1', { at: [0.9, 0.56, 0.8], w: 2.6, d: 1.7, text: 'dns', proc: 'dns', hidden: true });
      k.app('c2', { at: [4.2, 0.56, 0.8], w: 2.6, d: 1.7, text: 'legacy', proc: 'app', paint: 'blue', hidden: true });
      k.wire('w0', ['pr', 'top'], ['sw', 'top'], { arc: 0.4 });
      k.wire('w1', ['pcx', 'top'], ['sw', 'top'], { arc: 0.4 });
      k.wire('w2', ['c1', 'top'], ['sw', 'top'], { arc: 0.4, paint: 'red', v: 0, hidden: true });
      k.wire('w3', ['c2', 'top'], ['sw', 'top'], { arc: 0.4, paint: 'blue', v: 0, hidden: true });
    },
    steps: [
      {
        title: 'Behind the host',
        text: 'Normally devices in your network see only the Docker host. Containers hide behind it with private addresses. Some old programs or network tools need to be a real device on the network.',
        run: (s) => s.tag('pc', '', 'plain').show('c1', { from: 'rise' }).then().start('c1').tag('c1', 'Hidden from the network', 'plain'),
      },
      {
        title: 'macvlan: its own network card',
        text: 'With macvlan each container gets its own hardware address and an address from your network. To the switch and the router it looks like one more machine plugged in.',
        code: sh('$ docker network create -d macvlan \\\n    --subnet=192.168.1.0/24 --gateway=192.168.1.1 \\\n    -o parent=eth0 lan', 1, 3),
        run: (s) => s.tag('c1', '').set('w2', { s: 1 }, { dur: 0.01 }).set('w2', { v: 1 }, { dur: 0.8 }).then().tag('c1', '192.168.1.50', 'good'),
      },
      {
        title: 'Reachable like any device',
        text: 'Other machines talk to the container directly, on any port, without publishing. One surprise: the Docker host itself cannot reach its own macvlan containers this way.',
        code: sh('$ docker run -d --network lan --ip 192.168.1.50 --name dns my-dns', 1),
        run: (s) => s.stream(['pcx', 'w1', ['w2', 'rev'], 'c1.p'], { count: 3, dur: 2.6 }),
      },
      {
        title: 'ipvlan: one card, many addresses',
        text: 'Some switches and most cloud networks refuse several hardware addresses behind one plug. ipvlan gives containers their own IP addresses but shares the host\'s hardware address.',
        code: sh('$ docker network create -d ipvlan \\\n    --subnet=192.168.1.0/24 --gateway=192.168.1.1 \\\n    -o parent=eth0 lan2', 1),
        run: (s) => s.tag('c1', '').show('c2', { from: 'rise' }).set('w3', { s: 1 }, { dur: 0.01, at: 0.6 }).set('w3', { v: 1 }, { dur: 0.8, at: 0.6 }).then().start('c2').tag('c2', '192.168.1.51, host\'s card', 'good'),
      },
      {
        title: 'Think twice',
        text: 'You now manage addresses by hand and must keep them clear of your router\'s own range. If port mapping on a bridge network can do the job, use that.',
        run: (s) => s.tag('c2', '').tag('sw', 'Reserve the addresses you hand out', 'warn').stream(['pcx', 'w1', ['w2', 'rev'], 'c1.p'], { count: 2, dur: 2.6 }).stream(['pr', 'w0', ['w3', 'rev'], 'c2.p'], { count: 2, dur: 2.6, color: 'sky' }),
      },
    ],
    keep: [['-d macvlan -o parent=eth0', 'Containers with their own hardware address.'], ['-d ipvlan -o parent=eth0', 'Own IP address, shared hardware address.'], ['--ip-range', 'Limit which addresses Docker hands out.']],
    check: {
      q: 'A container must appear in your office network with its own IP, but the switch allows only one hardware address per plug. What do you use?',
      options: ['bridge', 'macvlan', 'ipvlan'],
      answer: 2,
      why: 'ipvlan shares the host\'s hardware address, so the switch sees a single device.',
    },
  },
};
