import type { Lab } from '.';
import { all, box, env, gone, need, port, ran, running, said, visited } from './help';

const stopped = (b: { running: boolean } | undefined, say: string) => need(b && !b.running, say);

export const labs: Lab[] = [
  {
    id: 'container-lifecycle',
    intro: 'Take one container through every state it can be in, and watch its lamp.',
    tasks: [
      { do: 'Create a container called web from nginx:alpine without starting it.', hint: 'docker create takes the same options as docker run.', answer: 'docker create --name web nginx:alpine', check: (t) => need(box(t, 'web'), 'There is no container called web yet.'), after: 'It exists, but nothing runs in it. docker ps -a would call it Created.' },
      { do: 'Start it.', hint: 'docker start takes the name.', answer: 'docker start web', check: (t) => running(t, 'web'), after: 'create and start together are what docker run does.' },
      { do: 'Freeze it with docker pause, then list the containers.', hint: 'docker pause web, then docker ps', answer: 'docker pause web\ndocker ps', check: (t) => all(need(box(t, 'web')?.state === 'paused', 'web isn’t paused.'), ran(t, /^docker (ps|container ls)/, 'Now look at its status with docker ps.')), after: 'Its processes stand still in memory. They don’t use the processor, and they don’t answer.' },
      { do: 'Let it go on.', hint: 'The opposite of pause is unpause.', answer: 'docker unpause web', check: (t) => need(box(t, 'web')?.state === 'running', 'web is still paused.'), after: 'It continues exactly where it was.' },
      { do: 'Stop it, and find its exit code in the list of all containers.', hint: 'docker stop web, then docker ps -a', answer: 'docker stop web\ndocker ps -a', check: (t) => all(stopped(box(t, 'web'), 'web is still running.'), ran(t, /^docker (ps|container ls) .*(-a|--all)/, 'Now list all containers, with -a.')), after: 'Exited (0) means that the program ended by itself, without an error, after Docker asked it to.' },
      { do: 'Remove it.', hint: 'docker rm web works without -f now, because it’s stopped.', answer: 'docker rm web', check: (t) => gone(t, 'web'), after: 'Created, running, paused, exited, removed: that’s the whole life of a container.' },
    ],
  },
  {
    id: 'exec-and-attach',
    intro: 'Run a container in front of you, then behind you, and step inside it.',
    tasks: [
      { do: 'Start nginx:alpine as front, without -d. Look at its output, then stop it with Ctrl+C.', hint: 'docker run --name front nginx:alpine. Ctrl+C or the Stop button ends it.', answer: 'docker run --name front nginx:alpine', stop: 6, check: (t) => all(need(box(t, 'front'), 'There is no container called front yet.'), stopped(box(t, 'front'), 'front is still running. Press Ctrl+C.')), after: 'In the foreground your terminal belongs to the container. Ctrl+C sent a stop signal to nginx.' },
      { do: 'Start another one called back, in the background this time.', hint: 'Add -d.', answer: 'docker run -d --name back nginx:alpine', check: (t) => running(t, 'back'), after: 'You got the ID and your terminal back. The output isn’t lost: docker logs back shows it.' },
      { do: 'Run one command in back: list the files in /etc/nginx.', hint: 'docker exec back ls /etc/nginx', answer: 'docker exec back ls /etc/nginx', check: (t) => ran(t, /exec .*back .*ls .*\/etc\/nginx/, 'List /etc/nginx in back with docker exec.'), after: 'exec starts an extra process in a container that is already running.' },
      { do: 'Open a shell in back. Type hostname in it, then leave it with exit.', hint: 'docker exec -it back sh. The prompt changes, because you’re inside now.', answer: 'docker exec -it back sh\nhostname\nexit', check: (t) => all(need(t.ran.some((r) => /^docker (container )?exec .*back (sh|\/bin\/sh)/.test(r.line)), 'Open a shell with docker exec -it back sh.'), ran(t, /^hostname/, 'Type hostname inside the container.'), need(t.ran.some((r) => /^exit/.test(r.line)), 'Leave the shell with exit.')), after: '-i passes on what you type and -t gives you a real terminal. The host name was the ID of the container.' },
      { do: 'Check that back is still running.', hint: 'docker ps', answer: 'docker ps', check: (t) => all(running(t, 'back'), ran(t, /^docker (ps|container ls)/, 'List the running containers.')), after: 'You left the shell, not the container. Only the end of its main process ends a container.' },
    ],
  },
  {
    id: 'publish-ports',
    intro: 'Publish ports in every way that Docker offers.',
    tasks: [
      { do: 'Start nginx:alpine as web with port 8080 of the host leading to port 80, and open the page.', hint: 'docker run -d --name web -p 8080:80 nginx:alpine', answer: 'docker run -d --name web -p 8080:80 nginx:alpine\ncurl localhost:8080', check: (t) => all(running(t, 'web'), need(port(t, 'web', 8080, 80), 'web isn’t at port 8080.'), visited(t, /:8080/, 'Now open localhost:8080.')), after: 'Host port on the left, container port on the right.' },
      { do: 'Look at the ports in docker ps.', hint: 'The column is called PORTS.', answer: 'docker ps', check: (t) => ran(t, /^docker (ps|container ls)/, 'List the containers.'), after: '0.0.0.0 means every network address of this host. So others on your network can open the page too.' },
      { do: 'Start private from the same image on port 8081, but only for this computer.', hint: 'Put the address 127.0.0.1 in front: -p 127.0.0.1:8081:80', answer: 'docker run -d --name private -p 127.0.0.1:8081:80 nginx:alpine', check: (t) => all(running(t, 'private'), need(box(t, 'private')?.ports.some((p) => p.host === 8081 && p.ip === '127.0.0.1'), 'private is open to everybody. Remove it and use -p 127.0.0.1:8081:80.')), after: 'Good for databases and test servers that nobody else should see.' },
      { do: 'Let Docker choose a free port: start any from the same image with -P, and ask where it ended up.', hint: 'docker run -d --name any -P nginx:alpine, then docker port any', answer: 'docker run -d --name any -P nginx:alpine\ndocker port any', check: (t) => all(running(t, 'any'), need(box(t, 'any')?.ports.length, 'any has no port. Use the capital -P.'), ran(t, /^docker (container )?port any/, 'Ask for its port with docker port any.')), after: 'Capital -P publishes every port that the image declares with EXPOSE.' },
    ],
  },
  {
    id: 'environment-variables',
    intro: 'Give containers their settings from outside. Your folder has a file called db.env.',
    files: { 'db.env': 'POSTGRES_USER=shop\nPOSTGRES_PASSWORD=example\nPOSTGRES_DB=orders\n' },
    tasks: [
      { do: 'Start postgres:18-alpine as db in the background, without any setting. Then find out why it doesn’t stay up.', hint: 'docker run -d --name db postgres:18-alpine, then docker logs db', answer: 'docker run -d --name db postgres:18-alpine\ndocker logs db', check: (t) => all(need(box(t, 'db'), 'There is no container called db yet.'), ran(t, /^docker (container )?logs .*db/, 'Read what it said with docker logs db.')), after: 'The image refuses to start without a password, and says which variable it wants.' },
      { do: 'Remove it and start it again with POSTGRES_PASSWORD set to anything.', hint: 'docker rm db, then add -e POSTGRES_PASSWORD=example to docker run.', answer: 'docker rm db\ndocker run -d --name db -e POSTGRES_PASSWORD=example postgres:18-alpine', check: (t) => all(running(t, 'db'), need(env(t, 'db', 'POSTGRES_PASSWORD'), 'The variable POSTGRES_PASSWORD is missing.')), after: '-e sets one variable. The same image now runs with your setting.' },
      { do: 'Three settings are easier in a file. Start db2 with everything from db.env.', hint: 'docker run -d --name db2 --env-file db.env postgres:18-alpine', answer: 'docker run -d --name db2 --env-file db.env postgres:18-alpine', check: (t) => all(running(t, 'db2'), need(env(t, 'db2', 'POSTGRES_DB') === 'orders', 'db2 doesn’t have the settings from db.env.')), after: 'One line for each variable, name and value, with no quotes.' },
      { do: 'Print the variables that db2 sees.', hint: 'docker exec db2 printenv, or env.', answer: 'docker exec db2 printenv', check: (t) => ran(t, /exec .*db2 .*(env|printenv)/, 'Print them with docker exec db2 printenv.'), after: 'The password is in there too. Anyone who may use Docker on this host can read it, which is why secrets have better places later in this course.' },
    ],
  },
  {
    id: 'logs-and-inspect',
    intro: 'A web server called web is running, and something has been asking it for pages. Find out what is going on.',
    setup: ['docker run -d --name web -p 8080:80 nginx:alpine', 'curl localhost:8080', 'curl localhost:8080/missing.html', 'curl localhost:8080'],
    tasks: [
      { do: 'Show the last three lines of its logs.', hint: 'docker logs --tail 3 web', answer: 'docker logs --tail 3 web', check: (t) => ran(t, /^docker (container )?logs .*(--tail|-n)/, 'Use docker logs with --tail.'), after: 'One request got a 404: somebody asked for missing.html.' },
      { do: 'Follow the logs live, and open localhost:8080 in the Browser tab meanwhile. Stop with Ctrl+C.', hint: 'docker logs -f web', answer: 'docker logs -f web', stop: 5, check: (t) => need(t.did(/^docker (container )?logs .*(-f|--follow)/), 'Follow the logs with docker logs -f web, and press Ctrl+C when you’re done.'), after: '-f keeps the connection open, so new lines appear as they are written.' },
      { do: 'Find the IP address of web on its network.', hint: "docker inspect prints everything about a container. This picks the address: docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' web", answer: "docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' web", check: (t) => said(t, /inspect/, /172\.\d+\.\d+\.\d+/, 'Inspect web and look for IPAddress.'), after: 'inspect answers nearly every question about a container. -f picks out one part.' },
      { do: 'See how much memory and processor it uses right now.', hint: 'docker stats refreshes forever. --no-stream shows it once.', answer: 'docker stats --no-stream', check: (t) => need(t.did(/^docker (container )?stats/), 'Use docker stats --no-stream.'), after: 'A small web server needs only a few megabytes.' },
      { do: 'Copy its configuration /etc/nginx/nginx.conf into your folder.', hint: 'docker cp web:/etc/nginx/nginx.conf . works in both directions.', answer: 'docker cp web:/etc/nginx/nginx.conf .', check: (t) => need(t.fs.isFile(`${t.home}/nginx.conf`), 'There is no nginx.conf in your folder yet.'), after: 'Open it in the Files tab if you like. docker cp also works with stopped containers.' },
    ],
  },
  {
    id: 'stop-signals',
    intro: 'Find out why some containers stop at once and others keep you waiting for ten seconds.',
    tasks: [
      { do: 'Start nginx:alpine as web in the background, and stop it.', hint: 'docker run -d --name web nginx:alpine, then docker stop web', answer: 'docker run -d --name web nginx:alpine\ndocker stop web', check: (t) => stopped(box(t, 'web'), 'web should be stopped.'), after: 'That was quick. Docker sent a signal, nginx finished its work and ended with code 0.' },
      { do: "Start a stubborn one: docker run -d --name loop alpine:3.25 sh -c 'while true; do sleep 1; done'. Stop it, and count the seconds.", hint: 'docker stop loop. Be patient.', answer: "docker run -d --name loop alpine:3.25 sh -c 'while true; do sleep 1; done'\ndocker stop loop", check: (t) => stopped(box(t, 'loop'), 'loop should be stopped.'), after: 'A shell that runs as process 1 ignores the stop signal. Docker waits ten seconds and then kills it.' },
      { do: 'Compare the two exit codes.', hint: 'docker ps -a shows them in the STATUS column.', answer: 'docker ps -a', check: (t) => ran(t, /^docker (ps .*(-a|--all)|container ls .*(-a|--all)|(container )?inspect)/, 'List all containers, with -a.'), after: '0 is a clean end. 137 is 128 plus 9, the number of the kill signal.' },
      { do: 'Start the loop again as loop2, this time with a trap that catches the signal: trap "exit 0" TERM; at the front. Then stop it.', hint: `docker run -d --name loop2 alpine:3.25 sh -c 'trap "exit 0" TERM; while true; do sleep 1; done'`, answer: `docker run -d --name loop2 alpine:3.25 sh -c 'trap "exit 0" TERM; while true; do sleep 1; done'\ndocker stop loop2`, check: (t) => all(stopped(box(t, 'loop2'), 'loop2 should be stopped.'), need(box(t, 'loop2')?.code === 0, 'loop2 was killed. Check the trap in the command.')), after: 'Now it ends in about a second. Real apps do the same: they listen for SIGTERM, finish and leave.' },
    ],
  },
  {
    id: 'restart-policies',
    intro: 'Tell Docker what to do when a container stops by itself.',
    tasks: [
      { do: "Start a program that crashes after two seconds, without a policy: docker run -d --name crash alpine:3.25 sh -c 'sleep 2; exit 1'. Wait a little and look at it with docker ps -a.", hint: 'sleep 3 in the terminal waits for you.', answer: "docker run -d --name crash alpine:3.25 sh -c 'sleep 2; exit 1'\nsleep 3\ndocker ps -a", check: (t) => all(need(box(t, 'crash'), 'There is no container called crash yet.'), stopped(box(t, 'crash'), 'It hasn’t crashed yet. Give it two seconds.'), ran(t, /^docker (ps|container ls) .*(-a|--all)/, 'Look at it with docker ps -a.')), after: 'It stays down. By default Docker doesn’t restart anything.' },
      { do: 'Start the same program as retry with --restart on-failure:3. Wait until Docker gives up.', hint: "docker run -d --name retry --restart on-failure:3 alpine:3.25 sh -c 'sleep 2; exit 1'", answer: "docker run -d --name retry --restart on-failure:3 alpine:3.25 sh -c 'sleep 2; exit 1'\nsleep 12", check: (t) => all(need(box(t, 'retry')?.spec.policy.name === 'on-failure', 'Start retry with --restart on-failure:3.'), need((box(t, 'retry')?.restarts ?? 0) >= 3 && !box(t, 'retry')?.running && box(t, 'retry')?.state === 'exited', 'Docker is still trying. Give it a few seconds.')), after: 'Three tries, each after a longer pause, and then it stopped trying.' },
      { do: 'Start nginx:alpine as web with --restart unless-stopped, and stop it by hand.', hint: 'docker run -d --name web --restart unless-stopped nginx:alpine, then docker stop web', answer: 'docker run -d --name web --restart unless-stopped nginx:alpine\ndocker stop web', check: (t) => all(need(box(t, 'web')?.spec.policy.name === 'unless-stopped', 'web needs --restart unless-stopped.'), stopped(box(t, 'web'), 'web should be stopped.')), after: 'It stays stopped, because you stopped it. After a crash or a restart of the host it would come back by itself.' },
      { do: 'Change the policy of web to always, without making a new container.', hint: 'docker update can change a few settings of an existing container.', answer: 'docker update --restart always web', check: (t) => need(box(t, 'web')?.spec.policy.name === 'always', 'The policy of web is still the old one.'), after: 'Most settings are fixed when a container is created. The restart policy and the limits are the exceptions.' },
    ],
  },
  {
    id: 'clean-up',
    intro: 'This host is full of leftovers: stopped containers, unused images and forgotten volumes. Tidy it up without touching web.',
    setup: ['docker run -d --name web -v web-data:/usr/share/nginx/html nginx:alpine', 'docker run --name old1 alpine:3.25 true', 'docker run --name old2 hello-world', 'docker run --name old3 -v /data redis:8-alpine true', 'docker volume create forgotten', 'docker network create unused', 'docker pull python:3.14-alpine'],
    tasks: [
      { do: 'See how much space Docker uses, and how much you could get back.', hint: 'docker system df', answer: 'docker system df', check: (t) => ran(t, /^docker system df/, 'Type docker system df.'), after: 'RECLAIMABLE is what nobody needs at the moment.' },
      { do: 'Remove all stopped containers with one command.', hint: 'docker container prune asks before it deletes. Answer y, or add -f.', answer: 'docker container prune -f', check: (t) => all(need(!t.sim.engine.boxes.some((b) => !b.running), 'There are still stopped containers.'), running(t, 'web')), after: 'web is still there, because it’s running.' },
      { do: 'Remove every image that no container uses.', hint: 'docker image prune alone only removes images without a name. Add -a for all unused ones.', answer: 'docker image prune -a -f', check: (t) => need(t.sim.engine.images.length === 1, 'There are still images that nobody uses.'), after: 'Only nginx:alpine is left, because web needs it. The others can be pulled again at any time.' },
      { do: 'Remove the unused volumes, forgotten among them. Look at the list first, because volumes hold data.', hint: 'docker volume ls, then docker volume prune -a. Without -a only the unnamed ones go.', answer: 'docker volume ls\ndocker volume prune -a -f', check: (t) => all(need(!t.sim.engine.vols.some((v) => v.name === 'forgotten'), 'The volume forgotten is still there.'), need(t.sim.engine.vols.some((v) => v.name === 'web-data'), 'web-data is gone, and web needed it. Start the lab again.')), after: 'web-data was in use, so Docker kept it.' },
      { do: 'Remove the unused network as well, and check the space once more.', hint: 'docker network prune, then docker system df', answer: 'docker network prune -f\ndocker system df', check: (t) => all(need(!t.sim.engine.nets.some((n) => n.name === 'unused'), 'The network unused is still there.'), ran(t, /^docker system df/, 'Now check the space again.')), after: 'docker system prune does most of this in one go. It leaves volumes alone unless you ask for them.' },
    ],
  },
];
