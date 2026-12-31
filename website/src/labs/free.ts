import type { Lab } from '.';

export const labs: Lab[] = [
  {
    id: 'free', title: 'Practice terminal', docs: ['/reference/cli/docker/'],
    intro: 'An empty Docker host to try anything on. A small web page and its Dockerfile are in your folder to start from.',
    files: {
      'site/index.html': '<!doctype html>\n<title>My page</title>\n<h1>Hello from my image</h1>\n<p>Change this text, build again and reload.</p>\n',
      'site/Dockerfile': 'FROM nginx:alpine\nCOPY index.html /usr/share/nginx/html/\n',
    },
    tasks: [],
  },
  {
    id: 'free-swarm', title: 'Practice swarm', hosts: 3, docs: ['/engine/swarm/swarm-tutorial/'],
    intro: 'Three empty hosts called manager-1, worker-1 and worker-2. Start a swarm with docker swarm init, then add the others with ssh worker-1 and the join command it prints. poweroff worker-1 switches a host off.',
    tasks: [],
  },
];
