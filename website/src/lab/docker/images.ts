// The images this page can pull. Their settings, layers and sizes were read
// from the real images with `docker image inspect` and `docker history`. The
// files inside are the few that a lab looks at.

import catalog from './catalog.json';
import { Files } from '../core/files';
import { parseSize } from './util';

export interface Health { test: string[]; interval: number; timeout: number; retries: number; start: number; }
export interface Config { env: string[]; cmd: string[]; entry: string[]; dir: string; user: string; ports: string[]; volumes: string[]; stop: string; labels: Record<string, string>; health?: Health; shell?: string[]; onbuild?: string[]; }
export interface History { by: string; size: number; at: number; comment?: string; layer?: string; }
export interface Image { id: string; tags: string[]; config: Config; history: History[]; layers: string[]; files: Files; disk: number; content: number; created: number; digest: string; arch: string; built?: boolean; tagged?: number; }

interface Entry { id: string; disk: string; content: string; created: string; env: string[]; cmd: string[]; entry: string[]; dir: string; user: string; ports: string[]; volumes: string[]; stop: string; labels: Record<string, string>; layers: string[]; history: [string, number][]; }
const CATALOG = catalog as unknown as Record<string, Entry>;
const ELF = '\u007fELF';

const BUSY = 'ash cat chmod chown cp date df echo grep hostname kill ln ls mkdir mount mv ping ps pwd rm sed sh sleep stat sync tar touch true false uname printenv'.split(' ');
const BUSY_USR = '[ awk basename cut du env expr find free head id nc nohup nproc nslookup printf seq sort tail tee test top tr uniq vi wc wget which whoami xargs yes getent'.split(' ');
const DEB = 'bash cat chmod chown cp date df echo grep hostname ln ls mkdir mv pwd rm sed sh sleep stat tar touch true false uname printenv apt-get apt [ awk basename cut du env expr find head id nohup nproc printf seq sort tail tee test tr uniq wc which whoami xargs yes getent mount'.split(' ');

function system(kind: 'alpine' | 'debian' | 'ubuntu' | 'busybox' | 'none', version = ''): Record<string, string> {
  const f: Record<string, string> = {};
  if (kind === 'none') return f;
  for (const d of ['bin', 'dev', 'etc', 'home', 'lib', 'mnt', 'opt', 'proc', 'root', 'run', 'sbin', 'srv', 'sys', 'tmp', 'usr', 'var', 'usr/local/bin', 'usr/bin', 'usr/sbin', 'var/log', 'var/lib', 'etc/apk']) if (d !== 'etc/apk' || kind === 'alpine') f[`/${d}/`] = '';
  if (kind === 'debian' || kind === 'ubuntu') { for (const b of DEB) f[`/usr/bin/${b}`] = ELF; f['/bin/sh'] = ELF; f['/bin/bash'] = ELF; } else { for (const b of BUSY) f[`/bin/${b}`] = ELF; for (const b of BUSY_USR) f[`/usr/bin/${b}`] = ELF; f['/sbin/ip'] = ELF; }
  if (kind === 'alpine') { f['/sbin/apk'] = ELF; f['/etc/alpine-release'] = `${version}\n`; f['/usr/sbin/adduser'] = f['/usr/sbin/addgroup'] = ELF; const v = version.split('.').slice(0, 2).join('.'); f['/etc/os-release'] = `NAME="Alpine Linux"\nID=alpine\nVERSION_ID=${version}\nPRETTY_NAME="Alpine Linux v${v}"\nHOME_URL="https://alpinelinux.org/"\nBUG_REPORT_URL="https://gitlab.alpinelinux.org/alpine/aports/-/issues"\n`; }
  if (kind === 'debian') { f['/usr/sbin/useradd'] = f['/usr/sbin/groupadd'] = ELF; f['/etc/os-release'] = 'PRETTY_NAME="Debian GNU/Linux 13 (trixie)"\nNAME="Debian GNU/Linux"\nVERSION_ID="13"\nVERSION="13 (trixie)"\nVERSION_CODENAME=trixie\nID=debian\nHOME_URL="https://www.debian.org/"\nSUPPORT_URL="https://www.debian.org/support"\nBUG_REPORT_URL="https://bugs.debian.org/"\n'; }
  if (kind === 'ubuntu') { f['/usr/sbin/useradd'] = f['/usr/sbin/groupadd'] = ELF; f['/etc/os-release'] = 'PRETTY_NAME="Ubuntu 24.04.5 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nVERSION="24.04.5 LTS (Noble Numbat)"\nVERSION_CODENAME=noble\nID=ubuntu\nID_LIKE=debian\nHOME_URL="https://www.ubuntu.com/"\n'; }
  const users = ['root:x:0:0:root:/root:/bin/sh', 'nobody:x:65534:65534:nobody:/:/sbin/nologin'];
  f['/etc/passwd'] = `${users.join('\n')}\n`;
  if (kind !== 'busybox') f['/etc/motd'] = 'Welcome!\n';
  return f;
}
const user = (f: Record<string, string>, name: string, id: number, home = `/home/${name}`) => { f['/etc/passwd'] += `${name}:x:${id}:${id}::${home}:/bin/sh\n`; };

export const NGINX_PAGE = `<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
<style>
html { color-scheme: light dark; }
body { width: 35em; margin: 0 auto;
font-family: Tahoma, Verdana, Arial, sans-serif; }
</style>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, nginx is successfully installed and working.
Further configuration is required for the web server, reverse proxy, 
API gateway, load balancer, content cache, or other features.</p>

<p><em>Thank you for using nginx.</em></p>
</body>
</html>
`;

function content(ref: string): [Record<string, string>, [string, string][]] {
  const owners: [string, string][] = [];
  const [name] = ref.split(':');
  if (name === 'hello-world') return [{ '/hello': ELF }, owners];
  if (name === 'traefik/whoami') return [{ '/whoami': ELF, '/etc/ssl/certs/ca-certificates.crt': '' }, owners];
  if (name === 'busybox') return [system('busybox'), owners];
  if (name === 'ubuntu') return [system('ubuntu'), owners];
  if (name === 'debian') return [system('debian'), owners];
  const deb = ref === 'nginx:latest' || ref.endsWith('-slim');
  const f = system(deb ? 'debian' : 'alpine', name === 'nginx' ? '3.24.4' : name === 'redis' ? '3.23.8' : '3.25.1');
  if (name === 'nginx') { f['/usr/sbin/nginx'] = ELF; f['/usr/bin/curl'] = ELF; f['/docker-entrypoint.sh'] = '#!/bin/sh\n'; f['/usr/share/nginx/html/index.html'] = NGINX_PAGE; f['/usr/share/nginx/html/50x.html'] = '<!DOCTYPE html>\n<html>\n<head>\n<title>Error</title>\n</head>\n<body>\n<h1>An error occurred.</h1>\n</body>\n</html>\n'; f['/etc/nginx/nginx.conf'] = 'user  nginx;\nworker_processes  auto;\n\nevents {\n    worker_connections  1024;\n}\n\nhttp {\n    include       /etc/nginx/mime.types;\n    include /etc/nginx/conf.d/*.conf;\n}\n'; f['/etc/nginx/conf.d/default.conf'] = 'server {\n    listen       80;\n    server_name  localhost;\n\n    location / {\n        root   /usr/share/nginx/html;\n        index  index.html index.htm;\n    }\n}\n'; f['/var/cache/nginx/'] = ''; f['/var/log/nginx/access.log'] = ''; user(f, 'nginx', 101, '/var/cache/nginx'); }
  if (name === 'redis') { f['/usr/local/bin/redis-server'] = f['/usr/local/bin/redis-cli'] = ELF; f['/usr/local/bin/docker-entrypoint.sh'] = '#!/bin/sh\n'; f['/data/'] = ''; user(f, 'redis', 999); owners.push(['/data', 'redis']); }
  if (name === 'postgres') { for (const b of ['postgres', 'psql', 'pg_isready', 'pg_dump', 'initdb']) f[`/usr/local/bin/${b}`] = ELF; f['/usr/bin/bash'] = ELF; f['/usr/local/bin/docker-entrypoint.sh'] = '#!/usr/bin/env bash\n'; f['/docker-entrypoint-initdb.d/'] = ''; f['/var/lib/postgresql/'] = ''; user(f, 'postgres', 70, '/var/lib/postgresql'); owners.push(['/var/lib/postgresql', 'postgres']); }
  if (name === 'node') { for (const b of ['node', 'npm', 'npx', 'yarn']) f[`/usr/local/bin/${b}`] = ELF; f['/usr/local/bin/docker-entrypoint.sh'] = '#!/bin/sh\n'; f['/home/node/'] = ''; user(f, 'node', 1000); owners.push(['/home/node', 'node']); }
  if (name === 'python') { for (const b of ['python', 'python3', 'pip', 'pip3']) f[`/usr/local/bin/${b}`] = ELF; f['/usr/local/lib/python3.14/site-packages/'] = ''; }
  if (name === 'golang') { f['/usr/local/go/bin/go'] = ELF; f['/go/src/'] = f['/go/bin/'] = ''; }
  if (name === 'registry') { f['/bin/registry'] = ELF; f['/entrypoint.sh'] = '#!/bin/sh\n'; f['/etc/distribution/config.yml'] = 'version: 0.1\nstorage:\n  filesystem:\n    rootdirectory: /var/lib/registry\nhttp:\n  addr: :5000\n'; f['/var/lib/registry/'] = ''; }
  if (name === 'httpd') { f['/usr/local/bin/httpd-foreground'] = '#!/bin/sh\n'; f['/usr/local/apache2/bin/httpd'] = ELF; f['/usr/local/apache2/htdocs/index.html'] = '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01//EN" "http://www.w3.org/TR/html4/strict.dtd">\n<html>\n<head>\n<title>It works! Apache httpd</title>\n</head>\n<body>\n<p>It works!</p>\n</body>\n</html>\n'; }
  if (name === 'curlimages/curl') { f['/usr/bin/curl'] = ELF; f['/entrypoint.sh'] = '#!/bin/sh\n'; user(f, 'curl_user', 100); f['/home/curl_user/'] = ''; owners.push(['/home/curl_user', 'curl_user']); }
  return [f, owners];
}

export const HUB = Object.keys(CATALOG);
/** Names the hub knows, so a wrong tag and a wrong name get different answers. */
export const hubHas = (name: string) => HUB.some((r) => r.split(':')[0] === name);
export const hubTags = (name: string) => HUB.filter((r) => r.split(':')[0] === name).map((r) => r.split(':')[1]);

/** A fresh copy of a hub image. Tags a lab may use that share an image point to it. */
const SAME: Record<string, string> = { 'alpine:latest': 'alpine:3.25', 'alpine:3': 'alpine:3.25', 'postgres:18': 'postgres:18-alpine', 'postgres:latest': 'postgres:18-alpine', 'redis:latest': 'redis:8-alpine', 'redis:8': 'redis:8-alpine', 'redis:alpine': 'redis:8-alpine', 'node:24': 'node:24-alpine', 'node:latest': 'node:24-alpine', 'node:lts-alpine': 'node:24-alpine', 'node:alpine': 'node:24-alpine', 'python:3.14': 'python:3.14-slim', 'python:latest': 'python:3.14-slim', 'python:alpine': 'python:3.14-alpine', 'registry:latest': 'registry:3', 'golang:alpine': 'golang:1.27-alpine', 'golang:1.27': 'golang:1.27-alpine', 'golang:latest': 'golang:1.27-alpine', 'ubuntu:latest': 'ubuntu:24.04', 'httpd:latest': 'httpd:alpine', 'debian:latest': 'debian:13-slim', 'debian:13': 'debian:13-slim', 'nginx:stable-alpine': 'nginx:alpine', 'nginx:mainline-alpine': 'nginx:alpine' };
export function hubImage(short: string): Image | null {
  const ref = SAME[short] ?? short; const e = CATALOG[ref];
  if (!e) return null;
  const [files, owners] = content(ref);
  const fs = new Files(files); for (const [p, u] of owners) fs.chown(p, u);
  let k = 0; const at = Date.parse(e.created);
  return {
    id: e.id, digest: `sha256:${e.id}`, tags: [], arch: 'amd64', disk: parseSize(e.disk), content: parseSize(e.content), created: at, layers: e.layers,
    config: { env: [...e.env], cmd: [...e.cmd], entry: [...e.entry], dir: e.dir || '/', user: e.user, ports: [...e.ports], volumes: [...e.volumes], stop: e.stop, labels: { ...e.labels } },
    history: e.history.map(([by, n]) => ({ by, size: n, at, comment: by.startsWith('#') || by.includes('(nop)') ? '' : 'buildkit.dockerfile.v0', layer: n ? e.layers[k++] : undefined })), files: fs,
  };
}
