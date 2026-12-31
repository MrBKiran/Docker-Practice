import type { Lab } from '.';
import { all, box, need, port, ran, running, said } from './help';

export const labs: Lab[] = [
  {
    id: 'why-containers',
    intro: 'This host has no Node.js and no Python. Use both anyway, in two versions at once, without installing anything.',
    tasks: [
      { do: 'Check that Node.js is missing here: type node --version.', hint: 'Just node --version, without docker.', answer: 'node --version', check: (t) => need(t.did(/^node\b/), 'Type node --version.'), after: 'Command not found. An app that needs Node.js can’t run on this host by itself.' },
      { do: 'Run the same command in a container from node:24-alpine.', hint: 'docker run --rm node:24-alpine node --version', answer: 'docker run --rm node:24-alpine node --version', check: (t) => said(t, /^docker run .*node:24/, /v24/, 'Run node --version in a container from node:24-alpine.'), after: 'The container brought Node.js 24 with it. The host still has none.' },
      { do: 'Do the same with Python: python --version in python:3.14-alpine.', hint: 'docker run --rm python:3.14-alpine python --version', answer: 'docker run --rm python:3.14-alpine python --version', check: (t) => said(t, /^docker run .*python:3\.14/, /Python 3\.14/, 'Run python --version in a container from python:3.14-alpine.'), after: 'Two languages, nothing installed, nothing in each other’s way.' },
      { do: 'See which Linux a container brings: print /etc/os-release in a container from ubuntu:24.04, then in one from alpine:3.25.', hint: 'docker run --rm ubuntu:24.04 cat /etc/os-release', answer: 'docker run --rm ubuntu:24.04 cat /etc/os-release\ndocker run --rm alpine:3.25 cat /etc/os-release', check: (t) => all(said(t, /ubuntu/, /Ubuntu 24/, 'Start with ubuntu:24.04.'), said(t, /alpine/, /Alpine Linux/, 'Now the same with alpine:3.25.')), after: 'Each image has its own system files, whatever the host uses.' },
    ],
  },
  {
    id: 'containers-vs-vms',
    intro: 'Collect the evidence: containers bring their own system files, but they share the kernel of the host.',
    tasks: [
      { do: 'Print the version of the kernel on this host.', hint: 'The command is uname -r', answer: 'uname -r', check: (t) => ran(t, /^uname/, 'Type uname -r.'), after: 'Remember this number.' },
      { do: 'Print it in a container from alpine:3.25, and in one from debian:13-slim.', hint: 'docker run --rm alpine:3.25 uname -r', answer: 'docker run --rm alpine:3.25 uname -r\ndocker run --rm debian:13-slim uname -r', check: (t) => all(ran(t, /run .*alpine.* uname/, 'Start with alpine:3.25.'), ran(t, /run .*debian.* uname/, 'Now debian:13-slim.')), after: 'Three times the same kernel, although Alpine and Debian are different systems. A virtual machine would show a kernel of its own.' },
      { do: 'Start nginx:alpine as web in the background and list its processes from the host.', hint: 'docker run -d --name web nginx:alpine, then docker top web', answer: 'docker run -d --name web nginx:alpine\ndocker top web', check: (t) => all(running(t, 'web'), ran(t, /^docker (container )?top web/, 'Now list its processes with docker top web.')), after: 'The PIDs are those of the host. The web server is an ordinary process here, with walls around it.' },
      { do: 'Look at the same processes from inside the container.', hint: 'docker exec web ps', answer: 'docker exec web ps', check: (t) => ran(t, /exec .*web ps/, 'Run ps in the container.'), after: 'Inside, nginx is number 1 and sees nothing of the host. That’s the whole difference between a container and a normal program.' },
    ],
  },
  {
    id: 'architecture',
    intro: 'Meet the client, the daemon and the registry, and see who does what.',
    tasks: [
      { do: 'Show the version of both halves of Docker Engine.', hint: 'docker version, without dashes.', answer: 'docker version', check: (t) => ran(t, /^docker version/, 'Type docker version.'), after: 'Client is the command that you type. Server is the daemon that does the work. They can even run on two computers.' },
      { do: 'Ask the daemon about itself.', hint: 'docker info', answer: 'docker info', check: (t) => ran(t, /^docker (system )?info/, 'Type docker info.'), after: 'It counts its containers and images and tells you about the host. Everything is still at zero.' },
      { do: 'Let the daemon work: start redis:8-alpine as cache in the background.', hint: 'docker run -d --name cache redis:8-alpine', answer: 'docker run -d --name cache redis:8-alpine', check: (t) => running(t, 'cache'), after: 'The client sent one request. The daemon asked Docker Hub for the image, unpacked it and started the container.' },
      { do: 'Look at what the daemon has noted down. Show the events of the last ten minutes.', hint: 'docker events goes on forever unless you say until when: docker events --since 10m --until 0s', answer: 'docker events --since 10m --until 0s', check: (t) => need(t.did(/^docker (system )?events/), 'Type docker events --since 10m --until 0s.'), after: 'Pull, create, start: these are the steps behind one docker run. If your command is still waiting for more, stop it with Ctrl+C.' },
    ],
  },
  {
    id: 'first-run',
    intro: 'Watch what docker run does the first time, and what it skips the second time.',
    tasks: [
      { do: 'Run hello-world.', hint: 'docker run hello-world', answer: 'docker run hello-world', check: (t) => said(t, /^docker run/, /Hello from Docker/, 'Run the image hello-world.'), after: 'Read its message: it lists the steps that Docker just took.' },
      { do: 'Run it again and compare the output.', hint: 'The same command once more.', answer: 'docker run hello-world', check: (t) => said(t, /^docker run/, /Hello from Docker/, 'Run hello-world a second time.'), after: 'No download this time, because the image is already here.' },
      { do: 'Look for the two containers. docker ps alone won’t show them.', hint: 'They ended as soon as they had said hello. Add -a.', answer: 'docker ps -a', check: (t) => ran(t, /^docker (ps|container ls) .*(-a|--all)/, 'List all containers, with -a.'), after: 'Two containers from one image, both exited. A container lives as long as its main program runs.' },
      { do: 'Start nginx:alpine as web in the background, on port 8080. Then remove the two old containers.', hint: 'docker rm takes names or IDs. docker container prune removes all stopped ones at once.', answer: 'docker run -d --name web -p 8080:80 nginx:alpine\ndocker container prune -f', check: (t) => all(running(t, 'web'), need(port(t, 'web', 8080, 80), 'web isn’t at port 8080.'), need(!t.sim.engine.boxes.some((b) => !b.running), 'There are still stopped containers. Remove them.')), after: 'A web server doesn’t end by itself, so this container stays up.' },
    ],
  },
  {
    id: 'images-and-containers',
    intro: 'Start three containers from one image, change one of them and see that the others don’t notice.',
    tasks: [
      { do: 'Start three containers from nginx:alpine: one on port 8081, two on 8082 and three on 8083.', hint: 'You can type three commands, or use a loop: for i in 1 2 3; do … done. The names have to be one, two and three.', answer: 'docker run -d --name one -p 8081:80 nginx:alpine\ndocker run -d --name two -p 8082:80 nginx:alpine\ndocker run -d --name three -p 8083:80 nginx:alpine', check: (t) => all(running(t, 'one'), running(t, 'two'), running(t, 'three'), need(port(t, 'one', 8081) && port(t, 'two', 8082) && port(t, 'three', 8083), 'Check the ports: 8081, 8082 and 8083.')), after: 'The image was downloaded once and is stored once. All three share it.' },
      { do: 'Change the page in one: write “Hello from one” into /usr/share/nginx/html/index.html there.', hint: "docker exec one sh -c 'echo Hello from one > /usr/share/nginx/html/index.html'", answer: "docker exec one sh -c 'echo Hello from one > /usr/share/nginx/html/index.html'", check: (t) => need(/hello/i.test(box(t, 'one')?.fs.read('/usr/share/nginx/html/index.html') ?? '') && !/Welcome to nginx/.test(box(t, 'one')?.fs.read('/usr/share/nginx/html/index.html') ?? ''), 'The page in one is still the old one.'), after: 'That changed the writable layer of one.' },
      { do: 'Compare localhost:8081 with localhost:8082.', hint: 'Use curl or the Browser tab for both.', answer: 'curl localhost:8081\ncurl localhost:8082', check: (t) => need([8081, 8082].every((p) => t.opened.some((u) => u.includes(String(p))) || t.ran.some((r) => /^curl/.test(r.line) && r.line.includes(String(p)))), 'Open both pages.'), after: 'Only one shows your text. The image and the other containers are untouched.' },
      { do: 'Ask Docker what changed in the files of one.', hint: 'docker diff one', answer: 'docker diff one', check: (t) => ran(t, /^docker (container )?diff one/, 'Type docker diff one.'), after: 'C means changed and A means added. Everything on this list would be lost with the container.' },
      { do: 'Remove one and start it again. Then look at its page.', hint: 'docker rm -f one, then the first command again.', answer: 'docker rm -f one\ndocker run -d --name one -p 8081:80 nginx:alpine\ncurl localhost:8081', check: (t) => all(running(t, 'one'), need(/Welcome to nginx/.test(box(t, 'one')?.fs.read('/usr/share/nginx/html/index.html') ?? ''), 'This is still the old container.')), after: 'Fresh from the image. To make a change last, build it into an image instead.' },
    ],
  },
];
