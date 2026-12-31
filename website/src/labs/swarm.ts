import type { Lab } from '.';
import { all, has, need, ran, said, visited, type T } from './help';

const sw = (t: T) => t.sim.swarm;
const peer = (t: T, name: string) => sw(t)?.peers.find((p) => p.engine.hostname === name);
const service = (t: T, name: string) => sw(t)?.services.find((s) => s.name === name);
const alive = (t: T, name: string) => { const s = service(t, name); return s ? sw(t)!.alive(s).length : 0; };
const copies = (t: T, name: string, n: number) => (!service(t, name) ? `There is no service called ${name} yet.` : need(alive(t, name) === n && service(t, name)!.want.replicas === n, `${name} should run ${n} ${n === 1 ? 'task' : 'tasks'}. Right now it runs ${alive(t, name)}.`));
/** A command that names a host first, or one typed after `ssh` into it. */
const joined = (t: T, name: string) => need(peer(t, name), `${name} hasn’t joined yet.`);

const INIT = 'docker swarm init --advertise-addr 192.168.99.100';
const JOIN = (h: string) => `ssh ${h} docker swarm join --token $(docker swarm join-token -q worker) 192.168.99.100:2377`;
const READY = [INIT, JOIN('worker-1'), JOIN('worker-2')];

export const labs: Lab[] = [
  {
    id: 'swarm-nodes', hosts: 3,
    intro: 'You have three hosts: manager-1, worker-1 and worker-2. You are on manager-1. Turn them into one swarm.',
    tasks: [
      { do: 'Start a swarm on this host. Its address is 192.168.99.100.', hint: 'docker swarm init --advertise-addr 192.168.99.100', answer: INIT, check: (t) => need(sw(t), 'There is no swarm yet.'), after: 'This host is now a manager. It also printed the command that other hosts need to join.' },
      { do: 'Let worker-1 join as a worker.', hint: 'Copy the docker swarm join command from above, and write ssh worker-1 in front of it. If it’s gone, docker swarm join-token worker prints it again.', answer: JOIN('worker-1'), check: (t) => all(joined(t, 'worker-1'), need(peer(t, 'worker-1')?.role === 'worker', 'worker-1 joined as a manager. Use the token for workers.')), after: 'The long token is the ticket. There is one for workers and another for managers.' },
      { do: 'Let worker-2 join as well, and list all nodes.', hint: 'The same command with ssh worker-2, then docker node ls', answer: `${JOIN('worker-2')}\ndocker node ls`, check: (t) => all(joined(t, 'worker-2'), ran(t, /^docker node (ls|list)/, 'Now list the nodes with docker node ls.')), after: 'The star marks the host you are on. Leader means that this manager makes the decisions.' },
      { do: 'Try docker node ls on worker-1.', hint: 'ssh worker-1 docker node ls', answer: 'ssh worker-1 docker node ls', check: (t) => need(t.ran.some((r) => /docker node ls/.test(r.line) && r.code), 'Ask worker-1 for the list of nodes.'), after: 'Workers only run containers. Questions about the swarm go to a manager.' },
      { do: 'Make worker-1 a manager too.', hint: 'docker node promote worker-1', answer: 'docker node promote worker-1', check: (t) => need(peer(t, 'worker-1')?.role === 'manager', 'worker-1 is still a worker.'), after: 'It’s now listed as Reachable: a manager that stands ready to take over.' },
    ],
  },
  {
    id: 'swarm-services', hosts: 3, setup: READY,
    intro: 'The swarm is ready. Now you don’t start containers any more: you say what you want, and the swarm makes it happen.',
    tasks: [
      { do: 'Create a service called hello from alpine:3.25 that runs ping docker.com, with one replica.', hint: 'docker service create --replicas 1 --name hello alpine:3.25 ping docker.com', answer: 'docker service create --replicas 1 --name hello alpine:3.25 ping docker.com', check: (t) => copies(t, 'hello', 1), after: 'A replica is one copy. The swarm calls each copy a task, and every task is one container.' },
      { do: 'Find out on which node the task runs.', hint: 'docker service ps hello', answer: 'docker service ps hello', check: (t) => ran(t, /^docker service ps/, 'Ask with docker service ps hello.'), after: 'You didn’t choose the node. The manager did.' },
      { do: 'Ask for five copies.', hint: 'docker service scale hello=5', answer: 'docker service scale hello=5\ndocker service ps hello', check: (t) => copies(t, 'hello', 5), after: 'They are spread over the three hosts.' },
      { do: 'Break something: remove the container of hello that runs on this host, then look at the tasks again.', hint: 'docker rm -f $(docker ps -q), then docker service ps hello', answer: 'docker rm -f $(docker ps -q)\nsleep 6\ndocker service ps hello', check: (t) => all(need(t.did(/^docker (container )?(rm|kill|stop)/), 'Remove a container of hello on this host first.'), ran(t, /^docker service ps/, 'Now look at docker service ps hello.'), copies(t, 'hello', 5)), after: 'You asked for five, one was missing, so the swarm started a new one. It keeps comparing what you want with what is there.' },
      { do: 'Remove the service.', hint: 'docker service rm hello', answer: 'docker service rm hello', check: (t) => need(!service(t, 'hello'), 'hello is still there.'), after: 'Its containers disappear on all hosts.' },
    ],
  },
  {
    id: 'swarm-raft', hosts: 3, setup: [...READY, 'docker service create -d --name web --replicas 3 -p 8080:80 nginx:alpine'],
    intro: 'A service is running, but there is only one manager. If it fails, nobody is in charge. Fix that, then switch hosts off and see what the swarm survives.',
    tasks: [
      { do: 'Promote both workers, so that there are three managers.', hint: 'docker node promote worker-1 worker-2', answer: 'docker node promote worker-1 worker-2\ndocker node ls', check: (t) => need(sw(t)!.managers().length === 3, 'There should be three managers.'), after: 'All three now keep the same record of the swarm. A decision counts when more than half of them agree.' },
      { do: 'Switch worker-1 off, then list the nodes.', hint: 'poweroff worker-1, then docker node ls. poweroff belongs to this practice page.', answer: 'poweroff worker-1\ndocker node ls', check: (t) => all(need(!peer(t, 'worker-1')?.up, 'worker-1 is still on.'), ran(t, /^docker node ls/, 'Now list the nodes.')), after: 'Two of three managers are left. That’s more than half, so everything goes on.' },
      { do: 'Prove it: scale web to 4.', hint: 'docker service scale web=4', answer: 'docker service scale web=4', check: (t) => copies(t, 'web', 4), after: 'The task from worker-1 was also started again elsewhere.' },
      { do: 'Switch worker-2 off as well, and try to scale web to 5.', hint: 'poweroff worker-2, then docker service scale web=5', answer: 'poweroff worker-2\ndocker service scale web=5', check: (t) => all(need(!peer(t, 'worker-2')?.up, 'worker-2 is still on.'), need(t.ran.some((r) => /^docker service/.test(r.line) && r.code), 'Now try to change the service.')), after: 'One of three isn’t a majority, so nobody may decide. The Raft page has the rule: with N managers, the swarm survives losing (N-1)/2 of them.' },
      { do: 'Check whether the page still answers at localhost:8080.', hint: 'curl localhost:8080', answer: 'curl localhost:8080', check: (t) => visited(t, /:8080/, 'Open localhost:8080.'), after: 'It does. Containers go on running without a leader. Only changes and repairs have to wait.' },
      { do: 'Switch worker-1 back on, and scale web to 5.', hint: 'poweron worker-1, then docker service scale web=5', answer: 'poweron worker-1\ndocker service scale web=5', check: (t) => all(need(peer(t, 'worker-1')?.up, 'worker-1 is still off.'), copies(t, 'web', 5)), after: 'Two of three agree again. That’s also why you want 3 or 5 managers: a fourth one adds no safety.' },
    ],
  },
  {
    id: 'swarm-rolling-updates', hosts: 3, setup: READY,
    intro: 'Replace a running service with a new version, a few copies at a time, and take it back when it’s broken.',
    tasks: [
      { do: 'Create the service web from nginx:latest with 4 replicas. It should update 2 tasks at a time and wait 5 seconds in between.', hint: '--update-parallelism 2 --update-delay 5s', answer: 'docker service create --name web --replicas 4 --update-parallelism 2 --update-delay 5s nginx:latest', check: (t) => all(copies(t, 'web', 4), need(service(t, 'web')?.want.update.parallelism === 2, 'Two tasks at a time: --update-parallelism 2'), need(service(t, 'web')?.want.update.delay === 5000, 'Wait five seconds in between: --update-delay 5s')), after: 'These settings belong to the service. You don’t repeat them at each update.' },
      { do: 'Update web to the smaller nginx:alpine and watch the bars.', hint: 'docker service update --image nginx:alpine web', answer: 'docker service update --image nginx:alpine web', check: (t) => all(need(service(t, 'web')?.want.image === 'nginx:alpine', 'web still has the old image.'), copies(t, 'web', 4)), after: 'Two were stopped and replaced, then the next two. The others kept answering.' },
      { do: 'Look at what was replaced.', hint: 'docker service ps web', answer: 'docker service ps web', check: (t) => ran(t, /^docker service ps/, 'Show the tasks of web.'), after: 'The old tasks are listed below the new ones, as Shutdown.' },
      { do: 'Now make a mistake: update to nginx:nope, which doesn’t exist.', hint: 'docker service update --image nginx:nope web', answer: 'docker service update --image nginx:nope web', check: (t) => all(need(service(t, 'web')?.want.image === 'nginx:nope', 'Update web to nginx:nope.'), need(alive(t, 'web') >= 2, 'No task is left. Something else went wrong.')), after: 'The update stopped at the first failure. Tasks that weren’t touched yet are still running.' },
      { do: 'Go back to the version before.', hint: 'docker service rollback web', answer: 'docker service rollback web', check: (t) => all(need(service(t, 'web')?.want.image === 'nginx:alpine', 'web isn’t back at nginx:alpine yet.'), copies(t, 'web', 4)), after: 'With --update-failure-action rollback, the swarm does this by itself.' },
    ],
  },
  {
    id: 'swarm-ingress', hosts: 3, setup: READY,
    intro: 'Publish one port, and every host of the swarm answers there, even one that doesn’t run the service.',
    tasks: [
      { do: 'Create the service my-web from traefik/whoami with 2 replicas, and publish port 8080 to its port 80.', hint: '--publish published=8080,target=80', answer: 'docker service create --name my-web --replicas 2 --publish published=8080,target=80 traefik/whoami', check: (t) => all(copies(t, 'my-web', 2), need(service(t, 'my-web')?.want.ports.some((p) => p.host === 8080 && p.port === 80), 'Port 8080 should lead to port 80.')), after: 'Two tasks, three hosts. So one host has none.' },
      { do: 'Find the host without a task, and open port 8080 there. For example worker-2:8080.', hint: 'docker service ps my-web shows the nodes. curl worker-2:8080 works from here.', answer: 'docker service ps my-web\ncurl worker-2:8080', check: (t) => { const s = service(t, 'my-web'); const busy = s ? sw(t)!.alive(s).map((x) => x.peer!.engine) : []; const idle = sw(t)!.peers.filter((p) => !busy.includes(p.engine)).map((p) => p.engine); return need([...t.opened, ...t.ran.filter((r) => /^curl/.test(r.line) && !r.code).map((r) => r.line)].some((u) => idle.some((e) => u.includes(`${e.hostname}:8080`) || u.includes(`${e.address99}:8080`) || (e === t.sim.engine && /localhost:8080|127\.0\.0\.1:8080/.test(u)))), `Open port 8080 of the host that has no task${idle[0] ? `. It’s ${idle[0].hostname}` : ''}.`); }, after: 'It answers all the same. Every node takes the request and hands it to a task somewhere. This is the routing mesh.' },
      { do: 'Ask the same address four times, and compare the names.', hint: 'curl -s localhost:8080 | grep Hostname', answer: 'for i in 1 2 3 4; do curl -s localhost:8080 | grep Hostname; done', check: (t) => { const n = new Set(t.ran.flatMap((r) => r.out.match(/Hostname: \w+/g) ?? [])); return need(n.size > 1, 'You need answers from two different containers. Ask a few times.'); }, after: 'The answers take turns between the tasks.' },
      { do: 'Publish a second port, 9090, for the running service.', hint: 'docker service update --publish-add published=9090,target=80 my-web', answer: 'docker service update --publish-add published=9090,target=80 my-web', check: (t) => all(need(service(t, 'my-web')?.want.ports.some((p) => p.host === 9090), 'Port 9090 isn’t published yet.'), copies(t, 'my-web', 2)), after: 'With mode=host at the end of --publish, you’d go around the mesh: then only hosts with a task answer.' },
    ],
  },
  {
    id: 'overlay-networks', hosts: 3, setup: READY,
    intro: 'Containers on different hosts can’t see each other on a bridge network. An overlay network spans all hosts.',
    tasks: [
      { do: 'Create an overlay network called back that ordinary containers may join too.', hint: 'docker network create -d overlay --attachable back', answer: 'docker network create -d overlay --attachable back', check: (t) => { const n = sw(t)!.nets.find((x) => x.name === 'back'); return all(need(n, 'There is no overlay network called back yet.'), need(n?.attachable, 'back exists without --attachable. Remove it and create it again.')); }, after: 'Without --attachable, only services can use it.' },
      { do: 'Create the service db from redis:8-alpine on this network. Pin it to worker-1 with --constraint node.hostname==worker-1.', hint: 'docker service create --name db --network back --constraint node.hostname==worker-1 redis:8-alpine', answer: 'docker service create --name db --network back --constraint node.hostname==worker-1 redis:8-alpine', check: (t) => all(copies(t, 'db', 1), need(service(t, 'db')?.want.nets.some((n) => n.name === 'back'), 'db isn’t on the network back.'), need(sw(t)!.alive(service(t, 'db')!)[0]?.peer?.engine.hostname === 'worker-1', 'db should run on worker-1.')), after: 'A constraint limits the nodes that may run a task.' },
      { do: 'From this host, start a container on back that asks db for an answer by name.', hint: 'docker run --rm --network back redis:8-alpine redis-cli -h db ping', answer: 'docker run --rm --network back redis:8-alpine redis-cli -h db ping', check: (t) => said(t, /^docker run .*--net(work)?[ =]back/, /PONG/, 'You should get PONG from db.'), after: 'The container runs on manager-1 and the database on worker-1. The overlay network carried the packets between the hosts.' },
      { do: 'Create an encrypted overlay network called safe.', hint: 'docker network create --opt encrypted -d overlay safe', answer: 'docker network create --opt encrypted -d overlay safe', check: (t) => all(need(sw(t)!.nets.some((n) => n.name === 'safe'), 'There is no overlay network called safe yet.'), need(t.did(/network create .*encrypted/), 'Add --opt encrypted.')), after: 'Everything the swarm itself says is always encrypted. Your containers’ own traffic between hosts only is when you ask for it, because it costs speed.' },
    ],
  },
  {
    id: 'swarm-secrets', hosts: 3, setup: READY,
    intro: 'Give a password to the containers that need it, and to nobody else. Then change it without touching the image.',
    files: { 'index.html': '<!doctype html>\n<title>Shop</title>\n<h1>Open from 9 to 5</h1>\n' },
    tasks: [
      { do: 'Store a password as the secret db_pw_v1.', hint: 'printf "correct-horse" | docker secret create db_pw_v1 -', answer: 'printf "correct-horse" | docker secret create db_pw_v1 -', check: (t) => need(sw(t)!.secrets.some((s) => s.name === 'db_pw_v1'), 'There is no secret called db_pw_v1 yet.'), after: 'The managers keep it encrypted. From now on, nobody can read it back with docker secret inspect.' },
      { do: 'Create the service db from redis:8-alpine that gets this secret. Keep it on this host, so you can look inside: --constraint node.hostname==manager-1', hint: '--secret db_pw_v1', answer: 'docker service create --name db --secret db_pw_v1 --constraint node.hostname==manager-1 redis:8-alpine', check: (t) => all(copies(t, 'db', 1), need(service(t, 'db')?.want.secrets.some((s) => s.name === 'db_pw_v1'), 'db doesn’t get the secret yet.')), after: 'Only nodes that run a task of db ever receive it.' },
      { do: 'Read the secret inside the container of db.', hint: 'docker exec $(docker ps -q -f name=db) cat /run/secrets/db_pw_v1', answer: 'docker exec $(docker ps -q -f name=db) cat /run/secrets/db_pw_v1', check: (t) => said(t, /exec .*\/run\/secrets/, /\S/, 'Read the file /run/secrets/db_pw_v1 in the container.'), after: 'It’s a file in memory, never on a disk.' },
      { do: 'Change the password: create db_pw_v2, then swap the two in one update. The app should keep finding it under the name db_pw.', hint: 'docker service update --secret-rm db_pw_v1 --secret-add source=db_pw_v2,target=db_pw db', answer: 'printf "battery-staple" | docker secret create db_pw_v2 -\ndocker service update --secret-rm db_pw_v1 --secret-add source=db_pw_v2,target=db_pw db', check: (t) => all(need(sw(t)!.secrets.some((s) => s.name === 'db_pw_v2'), 'There is no secret called db_pw_v2 yet.'), need(service(t, 'db')?.want.secrets.length === 1 && service(t, 'db')?.want.secrets[0].name === 'db_pw_v2', 'db should have db_pw_v2 only.'), copies(t, 'db', 1)), after: 'A secret can’t be changed, only replaced. A version in the name keeps that easy.' },
      { do: 'For things that aren’t secret there are configs. Store index.html as the config page, and create the service web from nginx:alpine that shows it at port 8080.', hint: 'docker config create page index.html, then --config source=page,target=/usr/share/nginx/html/index.html', answer: 'docker config create page index.html\ndocker service create --name web --config source=page,target=/usr/share/nginx/html/index.html -p 8080:80 nginx:alpine\ncurl localhost:8080', check: (t) => all(need(sw(t)!.configs.some((s) => s.name === 'page'), 'There is no config called page yet.'), copies(t, 'web', 1), visited(t, /:8080/, 'Now open localhost:8080.')), after: 'One file reached the right host by itself, with no image to build and no folder to copy.' },
    ],
  },
  {
    id: 'swarm-stacks', hosts: 3, setup: READY,
    intro: 'Describe a whole app in one Compose file and hand it to the swarm. Then take a host out for repairs without a break.',
    files: { 'compose.yaml': 'services:\n  web:\n    image: nginx:alpine\n    ports:\n      - "8080:80"\n    deploy:\n      replicas: 3\n  db:\n    image: redis:8-alpine\n' },
    tasks: [
      { do: 'Deploy the file as the stack shop.', hint: 'docker stack deploy -c compose.yaml shop', answer: 'docker stack deploy -c compose.yaml shop', check: (t) => all(need(service(t, 'shop_web') && service(t, 'shop_db'), 'The stack shop isn’t there yet.')), after: 'The same file as for docker compose. The part under deploy is for the swarm.' },
      { do: 'Look at its services until web shows 3/3.', hint: 'docker stack services shop', answer: 'sleep 5\ndocker stack services shop', check: (t) => all(ran(t, /^docker (stack services|service ls)/, 'Type docker stack services shop.'), copies(t, 'shop_web', 3)), after: 'A stack is a name in front of everything that belongs together.' },
      { do: 'worker-1 needs repairs. Set it to drain, and see where the tasks of web went.', hint: 'docker node update --availability drain worker-1, then docker service ps shop_web', answer: 'docker node update --availability drain worker-1\nsleep 5\ndocker service ps shop_web', check: (t) => all(need(peer(t, 'worker-1')?.availability === 'drain', 'worker-1 isn’t drained yet.'), need(!sw(t)!.tasks.some((x) => x.peer?.engine.hostname === 'worker-1' && x.desired === 'Running'), 'Some tasks are still on worker-1. Give it a moment.'), copies(t, 'shop_web', 3)), after: 'The tasks moved to the other hosts. Now you could switch worker-1 off.' },
      { do: 'Bring worker-1 back.', hint: 'docker node update --availability active worker-1', answer: 'docker node update --availability active worker-1', check: (t) => need(peer(t, 'worker-1')?.availability === 'active', 'worker-1 isn’t active yet.'), after: 'It’s empty for now. The swarm doesn’t move running tasks, but new ones can go there.' },
      { do: 'Change replicas to 5 in compose.yaml and deploy again.', hint: 'Edit the file, then run the same docker stack deploy.', answer: "sed -i 's/replicas: 3/replicas: 5/' compose.yaml\ndocker stack deploy -c compose.yaml shop\nsleep 5", check: (t) => all(has(t, 'compose.yaml', /replicas:\s*5/, 'compose.yaml still has another number.'), copies(t, 'shop_web', 5)), after: 'You never say how to get there. You change the file, and the swarm does the difference.' },
      { do: 'Remove the stack.', hint: 'docker stack rm shop', answer: 'docker stack rm shop', check: (t) => need(!sw(t)!.services.some((s) => s.stack === 'shop'), 'The stack shop is still there.'), after: 'Services and networks are gone, on all hosts.' },
    ],
  },
];
