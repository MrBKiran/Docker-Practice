import { file, sh, type Kit, type LessonDef } from '../engine/script';

// Three machines side by side: the setting for most Swarm lessons.
const nodes = (k: Kit, names: [string, string, string], d = 4.2) => {
  names.forEach((t, i) => k.host(`h${i + 1}`, t, { at: [(i - 1) * 4.6, 0, 0], w: 4.2, d }));
};

export const lessons: Record<string, LessonDef> = {
  'swarm-nodes': {
    summary: 'Swarm mode joins several Docker hosts into one. Managers decide, workers run the containers.',
    view: { az: 11, el: 27 },
    scene: (k) => {
      nodes(k, ['host 1', 'host 2', 'host 3']);
      k.daemon('d1', { at: [-4.6, 0, -0.7], w: 1.9 });
      k.daemon('d2', { at: [0, 0, -0.7], w: 1.9 });
      k.daemon('d3', { at: [4.6, 0, -0.7], w: 1.9 });
      k.icon('st', 'star', { at: [-4.6, 1.95, -0.7], paint: 'yellow', s: 0.75, hidden: true });
      k.wire('w2', ['d1', 'right'], ['d2', 'left'], { r: 0.07, paint: 'teal', arc: 0.1, v: 0, hidden: true });
      k.wire('w3', ['d1', 'top'], ['d3', 'top'], { r: 0.07, paint: 'teal', arc: 0.25, v: 0, hidden: true });
      k.app('c1', { at: [0, 0, 1.05], w: 2.3, d: 1.3, h: 1.1, text: 'web.1', hidden: true });
      k.app('c2', { at: [4.6, 0, 1.05], w: 2.3, d: 1.3, h: 1.1, text: 'web.2', hidden: true });
    },
    steps: [
      {
        title: 'One host is not enough',
        text: 'A single machine can fail, and it has limited power. Three separate Docker hosts don\'t help by themselves, because you would have to look after each one by hand.',
        run: (s) => s.pulse(['d1', 'd2', 'd3'], { stagger: 0.2 }).tag('d2', 'Knows nothing of the others', 'warn', { at: 0.5 }),
      },
      {
        title: 'Start a swarm',
        text: 'swarm init turns a host into the first manager. It prints a command with a token, which other machines use to join. Swarm mode is part of Docker Engine, there is nothing to install.',
        code: sh('$ docker swarm init --advertise-addr 192.168.99.100\nSwarm initialized: current node is now a manager.\n\n    docker swarm join --token SWMTKN-1-49nj1... 192.168.99.100:2377', 1),
        run: (s) => s.tag('d2', '').show('st', { from: 'drop' }).set('h1', { text: 'manager' }).then().tag('st', 'First manager', 'info'),
      },
      {
        title: 'Workers join',
        text: 'Run the printed command on the other machines. Connections between nodes are encrypted. Keep the token safe, because whoever has it can join.',
        code: sh('$ docker swarm join --token SWMTKN-1-49nj1... 192.168.99.100:2377\nThis node joined a swarm as a worker.', 1),
        run: (s) => s.tag('st', '').set(['w2', 'w3'], { s: 1 }, { dur: 0.01 }).set(['w2', 'w3'], { v: 1 }, { dur: 0.8 }).set('h2', { text: 'worker 1' }, { at: 0.8 }).set('h3', { text: 'worker 2' }, { at: 0.8 }).then().tag('d2', 'Joined', 'good').tag('d3', 'Joined', 'good'),
      },
      {
        title: 'Managers decide, workers work',
        text: 'You give your orders to a manager only. It chooses a node for each container and watches the result. Managers run containers as well, unless you tell them not to.',
        code: sh('$ docker service create --name web --replicas 2 nginx', 1),
        run: (s) => s.tag(['d2', 'd3'], '').send(['d1', 'd2'], { shape: 'sheet', dur: 0.8 }).send(['d1', 'd3'], { shape: 'sheet', dur: 0.8 }).then().show(['c1', 'c2'], { from: 'drop' }).then().start(['c1', 'c2']),
      },
      {
        title: 'See the members',
        text: 'node ls lists all machines with their state. A worker can be promoted to manager and the other way round.',
        code: sh('$ docker node ls\nHOSTNAME    STATUS   AVAILABILITY   MANAGER STATUS\nmanager *   Ready    Active         Leader\nworker1     Ready    Active\nworker2     Ready    Active\n$ docker node promote worker1', 1, 6),
        run: (s) => s.tag('d1', 'Leader', 'info').tag('d2', 'Ready', 'good').tag('d3', 'Ready', 'good'),
      },
    ],
    keep: [['docker swarm init', 'Start a swarm on this machine.'], ['docker swarm join --token ...', 'Add a machine.'], ['docker node ls', 'List the members.'], ['docker swarm join-token worker', 'Show the join command again.']],
    check: {
      q: 'On which machine do you run docker service create?',
      options: ['On any worker', 'On a manager', 'On every node'],
      answer: 1,
      why: 'Only managers accept commands for the swarm. Workers only carry them out.',
    },
  },

  'swarm-services': {
    summary: 'You no longer start containers, you describe a wish: three copies of this image. The swarm makes it true and keeps it that way.',
    view: { az: 11, el: 27 },
    scene: (k) => {
      nodes(k, ['manager', 'worker 1', 'worker 2']);
      k.doc('w', 'Service web', 'image: nginx\nreplicas: 3', { at: [-7.8, 0, -0.4], w: 2.2, h: 1.4, size: 0.25, paint: 'yellow' });
      const c = (id: string, t: string, x: number, z: number, p = 'red') => k.app(id, { at: [x, 0, z], w: 2.6, d: 1.4, h: 1.2, text: t, paint: p, hidden: true });
      c('t1', 'web.1', -4.6, -0.9); c('t2', 'web.2', 0, -0.9); c('t3', 'web.3', 4.6, -0.9); c('t3b', 'web.3', 0, 0.95);
      c('g1', 'agent', -4.6, 0.95, 'plum'); c('g3', 'agent', 4.6, 0.95, 'plum');
    },
    steps: [
      {
        title: 'Describe a service',
        text: 'A service says which image to run and how many copies you want. The manager writes this down as the desired state.',
        code: sh('$ docker service create --name web --replicas 3 nginx', 1),
        run: (s) => s.send(['w', 'h1'], { shape: 'sheet', dur: 0.8 }).then().set('w', { hl: 1 }, { dur: 0.3 }).tag('w', 'Desired state', 'info'),
      },
      {
        title: 'Tasks are places to fill',
        text: 'The manager makes three tasks and spreads them over the nodes. Each task becomes exactly one container.',
        code: sh('$ docker service ps web\nNAME    IMAGE   NODE      DESIRED STATE   CURRENT STATE\nweb.1   nginx   manager   Running         Running 9 seconds ago\nweb.2   nginx   worker1   Running         Running 9 seconds ago\nweb.3   nginx   worker2   Running         Running 9 seconds ago', 1),
        run: (s) => s.tag('w', '').show(['t1', 't2', 't3'], { from: 'drop', stagger: 0.25 }).then().start(['t1', 't2', 't3']).tag('t2', '3 of 3', 'good'),
      },
      {
        title: 'A machine fails',
        text: 'worker 2 goes down. The manager counts only two copies where three are wanted, and starts a new task on a machine that still runs. Nobody has to get up at night.',
        run: (s) => s.tag('t2', '').set(['h3', 't3'], { o: 0.3 }, { dur: 0.5 }).stop('t3', { lamp: 'bad' }).tag('t3', 'Machine is gone', 'bad').then(0.3).show('t3b', { from: 'drop' }).then().start('t3b').tag('t3b', 'Replacement', 'good'),
      },
      {
        title: 'Change the number',
        text: 'scale changes the wish, and the swarm adds or removes containers until it fits.',
        code: sh('$ docker service scale web=5\n$ docker service ls\nNAME   MODE         REPLICAS   IMAGE\nweb    replicated   5/5        nginx:latest', 1, 4),
        run: (s) => s.tag(['t3', 't3b'], '').set(['h3', 't3'], { o: 1 }, { dur: 0.4 }).start('t3').set('w', { text: 'image: nginx\nreplicas: 5' }).set('g1', { text: 'web.4', color: 'red' }).set('g3', { text: 'web.5', color: 'red' }).then().show(['g1', 'g3'], { from: 'drop', stagger: 0.2 }).then().start(['g1', 'g3']).tag('w', '5 of 5', 'good'),
      },
      {
        title: 'Global: one on each machine',
        text: 'Some programs belong on every node exactly once, such as a tool that collects logs. A global service does that, also for machines that join later.',
        code: sh('$ docker service create --name agent --mode global my-log-agent', 1),
        run: (s) => s.tag('w', '').hide(['t3b', 'g1', 'g3'], { dur: 0.3 }).then().set('g1', { text: 'agent', color: 'plum' }).set('g3', { text: 'agent', color: 'plum' }).set('t3b', { text: 'agent', color: 'plum' }).then().show(['g1', 't3b', 'g3'], { from: 'drop', stagger: 0.15 }).then().start(['g1', 't3b', 'g3']).tag('t3b', 'One on each node', 'info'),
      },
    ],
    keep: [['docker service create --replicas 3', 'Describe a service.'], ['docker service ps NAME', 'Where its tasks run.'], ['docker service scale NAME=5', 'Change the number.'], ['--mode global', 'One task on each node.']],
    check: {
      q: 'You remove a service\'s container with docker rm -f. What happens?',
      options: ['The service has one copy less', 'The swarm starts a new one', 'The service stops'],
      answer: 1,
      why: 'The desired state still says three. To have fewer, scale the service.',
    },
  },

  'swarm-raft': {
    summary: 'Several managers share one truth. As long as more than half of them agree, the swarm can be managed.',
    view: { az: 11, el: 26 },
    scene: (k) => {
      nodes(k, ['manager 1', 'manager 2', 'manager 3'], 3.6);
      for (let i = 1; i <= 3; i++) {
        k.daemon(`d${i}`, { at: [(i - 2) * 4.6 - 0.9, 0, 0], w: 1.7 });
        k.drum(`s${i}`, 'state', { at: [(i - 2) * 4.6 + 1, 0, 0.1], w: 1.1, h: 0.8, paint: 'teal' });
      }
      k.icon('st', 'star', { at: [-5.5, 1.85, 0], paint: 'yellow', s: 0.75 });
      k.host('hw', 'worker', { at: [8.9, 0, 0], w: 3.6, d: 3.6 });
      k.app('w', { at: [8.9, 0, 0], w: 2.6, d: 1.6, text: 'web', proc: 'nginx' });
    },
    steps: [
      {
        title: 'One leader, several copies',
        text: 'With several managers, one is the leader and makes the decisions. Every manager keeps a full copy of the state: services, nodes, networks and secrets.',
        run: (s) => s.start('w').tag('st', 'Leader', 'info').pulse(['s1', 's2', 's3'], { stagger: 0.2 }),
      },
      {
        title: 'A change needs a majority',
        text: 'The leader sends each change to the others. It counts only when more than half have stored it. This method is called Raft.',
        code: sh('$ docker service scale web=3', 1),
        run: (s) => s.tag('st', '').send(['d1', 's2'], { shape: 'sheet', dur: 0.8 }).send(['d1', 's3'], { shape: 'sheet', dur: 0.9 }).then().set(['s1', 's2', 's3'], { color: 'green' }, { dur: 0.3, stagger: 0.15 }).then().tag('s2', '3 of 3 agree', 'good'),
      },
      {
        title: 'The leader fails',
        text: 'If the leader is gone, the others choose a new one within seconds. Two of three are still a majority, so work goes on.',
        run: (s) => s.tag('s2', '').set(['h1', 'd1', 's1'], { o: 0.25 }, { dur: 0.5 }).tag('d1', 'Gone', 'bad').then().move('st', { x: -0.9 }, { dur: 0.8, hop: 0.8 }).then().tag('st', 'New leader', 'good'),
      },
      {
        title: 'No majority left',
        text: 'If a second manager fails, one of three can\'t decide anything. Running containers carry on, but you can\'t change anything and nothing is replaced any more.',
        code: sh('$ docker node ls\nError response from daemon: rpc error: ... The swarm does not have a leader.', 2),
        run: (s) => s.tag(['d1', 'st'], '').set(['h3', 'd3', 's3'], { o: 0.25 }, { dur: 0.5 }).hide('st').then().tag('d2', '1 of 3, can\'t decide', 'bad').tag('w', 'Keeps running', 'good'),
      },
      {
        title: 'How many managers?',
        text: 'Take an odd number. Three survive the loss of one, five the loss of two. A fourth adds nothing, because then three must agree. Spread them over different locations, and don\'t use more than seven.',
        run: (s) => s.tag(['d2', 'w'], '').set(['h1', 'd1', 's1', 'h3', 'd3', 's3'], { o: 1 }, { dur: 0.5 }).show('st', { from: 'drop' }).then().tag('d2', '3 managers: 1 may fail', 'good'),
      },
    ],
    keep: [['Majority (quorum)', 'More than half of the managers must be reachable.'], ['3 managers', 'One may fail.'], ['5 managers', 'Two may fail.']],
    check: {
      q: 'You have two managers. How many may fail?',
      options: ['One', 'None', 'Both'],
      answer: 1,
      why: 'More than half of two is two. Two managers are no safer than one. Take three.',
    },
  },

  'swarm-rolling-updates': {
    summary: 'A new version replaces the old one container by container. If it fails, the swarm stops or goes back.',
    view: { az: 11, el: 25 },
    scene: (k) => {
      k.host('h', 'Service web, 4 replicas', { at: [0, 0, 0], w: 13, d: 4.2 });
      for (let i = 0; i < 4; i++) {
        const x = -4.65 + i * 3.1;
        k.app(`o${i + 1}`, { at: [x, 0, 0], w: 2.6, d: 1.8, text: `web.${i + 1}`, sub: '1.0', proc: 'node' });
        k.app(`n${i + 1}`, { at: [x, 0, 0], w: 2.6, d: 1.8, text: `web.${i + 1}`, sub: '1.1', proc: 'node', paint: 'green', hidden: true });
      }
    },
    steps: [
      {
        title: 'Four copies of the old version',
        text: 'If you stopped all of them and then started the new ones, nobody could use your site in between.',
        code: sh('$ docker service create --name web --replicas 4 \\\n    --update-delay 10s me/shop:1.0', 2),
        run: (s) => s.start(['o1', 'o2', 'o3', 'o4'], { stagger: 0.1 }).stream([[-6.8, 2.2, 1.6], 'o1.p'], { count: 1, dur: 1.8 }).stream([[-6.8, 2.2, 1.6], 'o3.p'], { count: 1, dur: 2 }),
      },
      {
        title: 'One after the other',
        text: 'Give the service a new image. The swarm replaces one task, waits until it runs, pauses for the delay you set and takes the next.',
        code: sh('$ docker service update --image me/shop:1.1 web', 1),
        run: (s) => s.stop('o1').then().hide('o1').then(0).show('n1', { from: 'drop' }).then().start('n1').then(0.3).stop('o2').then().hide('o2').then(0).show('n2', { from: 'drop' }).then().start('n2').tag('n2', 'Now 10 s pause', 'info').tag('o3', 'Still serving', 'good'),
      },
      {
        title: 'More at once, or new before old',
        text: 'update-parallelism sets how many are replaced together. With start-first the new container starts before the old one stops, so you always have full strength.',
        code: sh('$ docker service update --update-parallelism 2 --update-order start-first web', 1),
        run: (s) => s.tag(['n2', 'o3'], '').stop(['o3', 'o4']).then().hide(['o3', 'o4']).then(0).show(['n3', 'n4'], { from: 'drop' }).then().start(['n3', 'n4']).tag('n3', 'Two at once', 'info'),
      },
      {
        title: 'A bad version',
        text: 'If a new task fails, the update pauses by default, so most copies stay on the good version. With the failure action rollback the swarm goes back by itself. A health check tells it what counts as failed.',
        run: (s) => s.tag('n3', '').hide('n1', { dur: 0.2 }).then(0).show('o1', { from: 'drop' }).set('o1', { sub: '1.2', color: 'orange' }).then().stop('o1', { lamp: 'bad' }).tag('o1', 'Version 1.2 crashes', 'bad').then().tag('n3', 'Update paused', 'warn'),
      },
      {
        title: 'Go back by hand',
        text: 'rollback returns to the settings before the last update, not only to the old image.',
        code: sh('$ docker service rollback web\n$ docker service ps web        # shows old and new tasks', 1),
        run: (s) => s.tag(['o1', 'n3'], '').hide('o1').then().show('n1', { from: 'drop' }).then().start('n1').tag('n1', 'Back on 1.1', 'good'),
      },
    ],
    keep: [['docker service update --image', 'Start a rolling update.'], ['--update-delay, --update-parallelism', 'Pause and number per round.'], ['--update-failure-action rollback', 'Go back by itself.'], ['docker service rollback', 'Go back by hand.']],
    check: {
      q: 'What happens by default if a task fails during an update?',
      options: ['The update carries on', 'The update is paused', 'The service is deleted'],
      answer: 1,
      why: 'The remaining tasks stay on the old version. You can choose continue or rollback instead.',
    },
  },

  'swarm-ingress': {
    summary: 'A published port is open on every node, no matter where the containers run. The routing mesh finds the way.',
    view: { az: 11, el: 27 },
    scene: (k) => {
      nodes(k, ['node 1', 'node 2', 'node 3'], 4.6);
      for (let i = 1; i <= 3; i++) k.port(`p${i}`, '8080', { at: [(i - 2) * 4.6, 0, 1.75], s: 0.85 });
      k.zone('m', 'ingress network', { at: [0, 0.02, -1.0], w: 13, d: 2.2, paint: 'teal' });
      k.app('a', { at: [-4.6, 0.06, -1], w: 2.4, d: 1.5, text: 'web.1', proc: 'nginx' });
      k.app('b', { at: [0, 0.06, -1], w: 2.4, d: 1.5, text: 'web.2', proc: 'nginx' });
      k.block('lb', 'load balancer', { at: [0, 0, 4.6], w: 2.8, h: 0.8, d: 1, paint: 'yellow', hidden: true });
    },
    steps: [
      {
        title: 'Publish once',
        text: 'The service has two containers, on node 1 and node 2. Port 8080 is nevertheless opened on all three nodes.',
        code: sh('$ docker service create --name web --replicas 2 \\\n    --publish published=8080,target=80 nginx', 2),
        run: (s) => s.start(['a', 'b']).pulse(['p1', 'p2', 'p3'], { stagger: 0.2 }).tag('p3', 'Open here too', 'info', { at: 0.6 }),
      },
      {
        title: 'Any node answers',
        text: 'A request to node 3, which has no container, is passed through the ingress network to one that has. The visitor notices nothing.',
        code: sh('$ curl http://node3:8080\n<h1>Welcome to nginx!</h1>', 1),
        run: (s) => s.tag('p3', '').stream([[4.6, 1.6, 4], 'p3', 'b.p'], { count: 2, dur: 2.4, label: 'node3:8080' }),
      },
      {
        title: 'Shared out evenly',
        text: 'Several requests are spread over all containers of the service, wherever they came in.',
        run: (s) => s.stream([[-4.6, 1.6, 4], 'p1', 'a.p'], { count: 1, dur: 2 }).stream([[-4.6, 1.6, 4], 'p1', 'b.p'], { count: 1, dur: 2.6, color: 'sky' }).stream([[4.6, 1.6, 4], 'p3', 'a.p'], { count: 1, dur: 3, color: 'green' }),
      },
      {
        title: 'A load balancer in front',
        text: 'Visitors need one address. Put a load balancer before the nodes. It doesn\'t need to know where containers run, only which nodes are alive.',
        run: (s) => s.show('lb', { from: 'rise' }).then().stream(['lb', 'p1', 'a.p'], { count: 1, dur: 2.2 }).stream(['lb', 'p2', 'b.p'], { count: 1, dur: 2.2 }).stream(['lb', 'p3', 'b.p'], { count: 1, dur: 2.6 }).tag('lb', 'One address for visitors', 'good'),
      },
      {
        title: 'Without the mesh',
        text: 'With mode=host the port is opened only on nodes that run a task, and the container sees the visitor\'s real address. Good for a proxy that runs on each node.',
        code: sh('$ docker service create --name proxy --mode global \\\n    --publish mode=host,published=80,target=80 nginx', 2),
        run: (s) => s.tag('lb', '').hide(['m', 'p3']).set(['p1', 'p2'], { text: '80' }).then().tag('p2', 'Straight to its own container', 'info').stream(['lb', 'p1', 'a.p'], { count: 1, dur: 2 }).stream(['lb', 'p2', 'b.p'], { count: 1, dur: 2 }),
      },
    ],
    keep: [['--publish published=8080,target=80', 'Open the port on all nodes.'], ['7946 TCP/UDP, 4789 UDP', 'Ports that must be open between nodes.'], ['mode=host', 'Bypass the routing mesh.']],
    check: {
      q: 'A service has one replica on node 1. You open node2:8080. What happens?',
      options: ['Connection refused', 'You get the answer from node 1', 'A new container starts on node 2'],
      answer: 1,
      why: 'All nodes take part in the routing mesh and pass the request on.',
    },
  },

  'overlay-networks': {
    summary: 'An overlay network connects containers on different machines as if they were on one.',
    view: { az: 11, el: 25 },
    scene: (k) => {
      k.host('h1', 'host 1  192.168.1.10', { at: [-3.6, 0, 0], w: 6, d: 4.4 });
      k.host('h2', 'host 2  192.168.1.11', { at: [3.6, 0, 0], w: 6, d: 4.4 });
      k.zone('ov', 'overlay "shop"', { at: [0, 0.03, -0.5], w: 12, d: 2.8, paint: 'plum', hidden: true });
      k.app('a', { at: [-3.8, 0.08, -0.4], w: 3, d: 1.9, text: 'api', proc: 'node' });
      k.app('b', { at: [3.8, 0.08, -0.4], w: 3, d: 1.9, text: 'db', proc: 'postgres', paint: 'green' });
      k.block('n1', 'eth0', { at: [-1.7, 0, 1.6], w: 1.1, h: 0.45, d: 0.6, paint: 'slate' });
      k.block('n2', 'eth0', { at: [1.7, 0, 1.6], w: 1.1, h: 0.45, d: 0.6, paint: 'slate' });
      k.wire('cb', ['n1', 'right'], ['n2', 'left'], { r: 0.08, paint: 'slate', arc: 0.02 });
      k.icon('l', 'lock', { at: [0, 0.45, 1.6], paint: 'yellow', s: 0.7, hidden: true });
    },
    steps: [
      {
        title: 'A bridge ends at the machine',
        text: 'Containers on a normal Docker network can reach each other only on the same host. api on host 1 finds no db on host 2.',
        run: (s) => s.start(['a', 'b']).send(['a.p', 'b.p'], { blocked: true, color: 'red', dur: 1.1, label: 'db:5432' }).then().tag('a', 'Host name not found', 'bad'),
      },
      {
        title: 'Lay one network over both',
        text: 'Create a network with the overlay driver on a manager. It appears on each node where it is needed. The hosts have to be part of a swarm.',
        code: sh('$ docker network create -d overlay shop\n$ docker service create --name db --network shop postgres:18\n$ docker service create --name api --network shop me/api', 1),
        run: (s) => s.tag('a', '').show('ov').then().tag('ov', 'One network, two machines', 'info'),
      },
      {
        title: 'Names work everywhere',
        text: 'api reaches the database as db, exactly as on a single machine. The name leads to the service, not to a particular container.',
        run: (s) => s.tag('ov', '').stream(['a.p', 'b.p'], { count: 3, dur: 2, color: 'green', label: 'db:5432' }),
      },
      {
        title: 'Parcels in parcels',
        text: 'Docker packs each message into another one, addressed from host to host, and unpacks it at the other end. This is called VXLAN and uses UDP port 4789.',
        run: (s) => s.stream(['a.p', 'n1', 'n2', 'b.p'], { shape: 'box', color: 'plum', count: 1, dur: 2.8, label: '.10 to .11' }).tag('cb', 'UDP 4789', 'plain'),
      },
      {
        title: 'Encrypted, and for single containers',
        text: 'Control messages are always encrypted. Your data is only with --opt encrypted, which costs some speed. With --attachable, containers from docker run can join too.',
        code: sh('$ docker network create -d overlay --opt encrypted --attachable shop\n$ docker run -it --rm --network shop alpine sh', 1),
        run: (s) => s.tag('cb', '').show('l', { from: 'drop' }).then().tag('l', '--opt encrypted', 'good').stream(['a.p', 'n1', 'n2', 'b.p'], { shape: 'box', color: 'yellow', count: 1, dur: 2.6 }),
      },
    ],
    keep: [['docker network create -d overlay', 'Network across machines.'], ['--opt encrypted', 'Encrypt the data as well.'], ['--attachable', 'Allow containers outside services.']],
    check: {
      q: 'Services on two hosts can\'t reach each other over an overlay network. What do you check first?',
      options: ['Whether ports 7946 and 4789 are open between the hosts', 'Whether the images have the same size', 'Whether port 80 is published'],
      answer: 0,
      why: 'Without these ports nodes can\'t exchange addresses or data. Publishing is only for traffic from outside.',
    },
  },

  'swarm-secrets': {
    summary: 'The swarm stores passwords encrypted and hands them only to the containers that need them.',
    view: { az: 11, el: 26 },
    scene: (k) => {
      nodes(k, ['manager', 'worker 1', 'worker 2'], 4);
      k.file('pw', 'password', { at: [-8, 0, 0.4], w: 1.3, h: 1.3, paint: 'red' });
      k.daemon('d', { at: [-5.5, 0, 0], w: 1.7 });
      k.icon('lk', 'lock', { at: [-3.4, 0, 0.2], paint: 'yellow', s: 0.9, hidden: true });
      k.app('db', { at: [0, 0, 0], w: 3, d: 1.9, h: 1.7, text: 'db', proc: 'mysql', paint: 'green' });
      k.app('web', { at: [4.6, 0, 0], w: 3, d: 1.9, h: 1.7, text: 'web', proc: 'nginx' });
      k.file('s', 'db_pass', { in: 'db', at: [-0.95, 0.46, 0.4], w: 0.8, h: 0.75, paint: 'red', hidden: true });
      k.file('c', 'site.conf', { in: 'web', at: [-0.95, 0.46, 0.4], w: 0.8, h: 0.75, paint: 'sky', hidden: true });
    },
    steps: [
      {
        title: 'Give it to the swarm once',
        text: 'secret create reads the value and sends it to a manager over an encrypted connection. The dash means: read from standard input, so it doesn\'t end up in a file.',
        code: sh('$ openssl rand -base64 20 | docker secret create db_pass -', 1),
        run: (s) => s.start(['db', 'web']).send(['pw', 'd'], { shape: 'sheet', color: 'red', dur: 0.9 }).then().show('lk', { from: 'pop' }).tag('lk', 'Stored encrypted', 'good'),
      },
      {
        title: 'Nobody can read it back',
        text: 'You can list secrets and see when they were created, but not their content. All managers hold a copy, in the encrypted state of the swarm.',
        code: sh('$ docker secret ls\nID             NAME      CREATED          UPDATED\nxb2k9...       db_pass   10 seconds ago   10 seconds ago', 1),
        run: (s) => s.tag('lk', '').pulse('lk').send(['lk', 'pw'], { blocked: true, color: 'red', dur: 0.8 }).then().tag('lk', 'Name yes, content no', 'info'),
      },
      {
        title: 'Only for one service',
        text: 'A service gets a secret only if you say so. Docker sends it only to nodes that run a task of this service. There it appears as a file in memory, never on disk.',
        code: sh('$ docker service create --name db --secret db_pass \\\n    -e MYSQL_ROOT_PASSWORD_FILE=/run/secrets/db_pass mysql:8.4', 1, 2),
        run: (s) => s.tag('lk', '').send(['lk', 's'], { shape: 'sheet', color: 'red', dur: 1 }).then(-0.1).show('s').tag('db', '/run/secrets/db_pass', 'good').tag('web', 'Gets nothing', 'plain'),
      },
      {
        title: 'Change a password',
        text: 'A secret can\'t be edited. Create a second one, then swap them in the service. With target the file keeps its name, so the program notices nothing.',
        code: sh('$ docker secret create db_pass_v2 ./new.txt\n$ docker service update --secret-rm db_pass \\\n    --secret-add source=db_pass_v2,target=db_pass db', 2, 3),
        run: (s) => s.tag(['db', 'web'], '').hide('s').then().set('s', { color: 'orange' }).send(['lk', 's'], { shape: 'sheet', color: 'orange', dur: 0.9 }).then(-0.1).show('s').tag('db', 'New value, same name', 'good'),
      },
      {
        title: 'Configs for the rest',
        text: 'For files that aren\'t secret, such as a web server configuration, there are configs. They work the same way and can be placed anywhere in the container.',
        code: sh('$ docker config create site.conf ./site.conf\n$ docker service update \\\n    --config-add source=site.conf,target=/etc/nginx/conf.d/site.conf web', 1, 3),
        run: (s) => s.tag('db', '').send(['d', 'c'], { shape: 'sheet', color: 'sky', dur: 1.1 }).then(-0.1).show('c').tag('web', 'Config, not secret', 'info'),
      },
    ],
    keep: [['docker secret create NAME -', 'Store a value from standard input.'], ['--secret NAME', 'Give it to a service.'], ['/run/secrets/NAME', 'Where it appears.'], ['docker config create', 'The same for files that aren\'t secret.']],
    check: {
      q: 'Which nodes receive a secret?',
      options: ['All nodes', 'Managers, and workers that run a task which needs it', 'Only the leader'],
      answer: 1,
      why: 'A worker without such a task never sees it, not even encrypted.',
    },
  },

  'swarm-stacks': {
    summary: 'A stack puts a whole app on the swarm from one file. And before you repair a machine, you empty it first.',
    view: { az: 11, el: 27 },
    scene: (k) => {
      nodes(k, ['manager', 'worker 1', 'worker 2'], 4.4);
      k.doc('f', 'compose.yaml', 'services:\n  web:\n    image: me/web\n    deploy:\n      replicas: 2\n  db: ...', { at: [-8.2, 0, 0], w: 2.6, h: 2.1, size: 0.22, paint: 'plum' });
      const c = (id: string, t: string, x: number, z: number, p = 'red') => k.app(id, { at: [x, 0, z], w: 2.5, d: 1.35, h: 1.15, text: t, paint: p, hidden: true });
      c('w1', 'web.1', 0, -0.95); c('w2', 'web.2', 4.6, -0.95); c('db', 'db.1', -4.6, -0.95, 'green'); c('w3', 'web.2', -4.6, 0.95);
      k.icon('gear', 'gear', { at: [4.6, 0.1, 0.9], paint: 'slate', s: 0.9, hidden: true });
    },
    steps: [
      {
        title: 'The familiar file',
        text: 'A stack is described like a Compose app, with a deploy part for the swarm. Note that docker stack still uses the older version 3 of the format, so some newer Compose options don\'t work.',
        code: file('compose.yaml', 'version: "3.8"\nservices:\n  web:\n    image: me/web:1.5\n    ports: ["80:3000"]\n    deploy:\n      replicas: 2\n      update_config:\n        order: start-first\n        failure_action: rollback\n  db:\n    image: postgres:18', 6, 7, 10),
        run: (s) => s.set('f', { hl: 3 }, { dur: 0.1 }).then(0.3).set('f', { hl: 4 }, { dur: 0.3 }).tag('f', 'Has a deploy part', 'info'),
      },
      {
        title: 'Images must be in a registry',
        text: 'Each node pulls its images itself. The swarm ignores build in the file. So build and push first.',
        code: sh('$ docker compose build && docker compose push', 1),
        run: (s) => s.tag('f', '').set('f', { hl: 2 }, { dur: 0.2 }).pulse(['h1', 'h2', 'h3'], { stagger: 0.2 }).tag('f', 'Must be pushed', 'warn'),
      },
      {
        title: 'Deploy the stack',
        text: 'One command creates networks and services. Run it again after a change and only the difference is applied, as a rolling update.',
        code: sh('$ docker stack deploy --compose-file compose.yaml shop\n$ docker stack services shop', 1),
        run: (s) => s.tag('f', '').set('f', { hl: -1 }, { dur: 0 }).send(['f', 'h1'], { shape: 'sheet', dur: 0.8 }).then().show(['db', 'w1', 'w2'], { from: 'drop', stagger: 0.2 }).then().start(['db', 'w1', 'w2']),
      },
      {
        title: 'Empty a machine first',
        text: 'worker 2 needs an update. Set it to drain: it gets no new tasks, and its containers are stopped and started elsewhere. A database without shared storage would lose its data that way, so tie it to one node.',
        code: sh('$ docker node update --availability drain worker2\n$ docker node ls', 1),
        run: (s) => s.stop('w2').tag('w2', 'drain', 'warn').then().hide('w2').tag('w2', '').show('w3', { from: 'drop' }).then().start('w3').show('gear', { from: 'drop' }).set('gear', { spin: 1 }).tag('w3', 'Moved here', 'good'),
      },
      {
        title: 'Back into service',
        text: 'Afterwards set the node to active. The swarm doesn\'t move running containers back, but uses the machine again for new tasks and updates. stack rm removes the whole app.',
        code: sh('$ docker node update --availability active worker2\n$ docker service update --force shop_web     # spread the tasks again\n$ docker stack rm shop', 1, 2),
        run: (s) => s.tag('w3', '').hide('gear').then().hide('w3').show('w2', { from: 'drop', at: 0.5 }).then().start('w2').tag('w2', 'Active again', 'good'),
      },
    ],
    keep: [['docker stack deploy -c FILE NAME', 'Deploy or update a whole app.'], ['docker node update --availability drain', 'Empty a machine.'], ['docker stack rm NAME', 'Remove the app.']],
    check: {
      q: 'Your compose.yaml only has "build: ." for web. What does docker stack deploy do?',
      options: ['Builds the image on each node', 'It can\'t: a stack needs an image from a registry', 'Builds it on the manager'],
      answer: 1,
      why: 'Stacks ignore build. Add an image name, build and push it first.',
    },
  },
};
