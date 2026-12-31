import type { Lab } from '.';
import { all, has, image, need, ran, said, write } from './help';

const built = (r: { line: string; code: number }) => /^docker (buildx |image )?build/.test(r.line) && !r.code;

export const labs: Lab[] = [
  {
    id: 'build-mounts',
    intro: 'This app installs two packages. Every time the list changes, all of them are downloaded again. Give the build a folder that survives.',
    files: { 'app.py': "print('ready')\n", 'requirements.txt': 'flask\nredis\n', Dockerfile: 'FROM python:3.14-alpine\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install -r requirements.txt\nCOPY . .\nCMD ["python", "app.py"]\n' },
    tasks: [
      { do: 'Build the image app. Add --progress plain, so that you can read what pip does.', hint: 'docker build --progress plain -t app .', answer: 'docker build --progress plain -t app .', check: (t) => all(need(image(t, 'app'), 'There is no image called app yet.'), need(t.ran.some((r) => built(r) && /progress[= ]plain/.test(r.line)), 'Build it with --progress plain.')), after: 'Look for the lines with Downloading: both packages came over the network.' },
      { do: 'Add the line requests to requirements.txt and build again. Count the downloads.', hint: 'echo requests >> requirements.txt', answer: 'echo requests >> requirements.txt\ndocker build --progress plain -t app .', check: (t) => all(has(t, 'requirements.txt', /^requests/m, 'requirements.txt has no line requests yet.'), need(t.ran.some((r) => built(r) && /Collecting requests/.test(r.out)), 'Now build again with --progress plain.')), after: 'One new line, three downloads. The layer was thrown away as a whole.' },
      { do: 'Give the RUN line a cache mount for /root/.cache/pip, the folder where pip keeps its downloads. Build.', hint: 'RUN --mount=type=cache,target=/root/.cache/pip pip install -r requirements.txt', answer: "sed -i 's/^RUN pip/RUN --mount=type=cache,target=\\/root\\/.cache\\/pip pip/' Dockerfile\ndocker build --progress plain -t app .", check: (t) => all(has(t, 'Dockerfile', /^RUN --mount=type=cache,\S*(target|dst|destination)=\/root\/\.cache\/pip/m, 'The RUN line has no --mount=type=cache for /root/.cache/pip yet.'), need(t.ran.some((r) => built(r) && /Collecting flask/.test(r.out)), 'Now build it.')), after: 'This time everything was still downloaded, because the cache was empty.' },
      { do: 'Add one more package, httpx, and build again.', hint: 'echo httpx >> requirements.txt', answer: 'echo httpx >> requirements.txt\ndocker build --progress plain -t app .', check: (t) => all(has(t, 'requirements.txt', /^httpx/m, 'requirements.txt has no line httpx yet.'), said(t, /build/, /Using cached/, 'Build again. You should see “Using cached”.')), after: 'Three packages came from the cache and only httpx was downloaded.' },
      { do: 'Check that the cache isn’t part of the image.', hint: 'docker run --rm app ls -a /root', answer: 'docker run --rm app ls -a /root', check: (t) => ran(t, /^docker run .*app .*ls/, 'List /root in a container of app.'), after: 'No .cache there. The folder stays with the builder and never makes the image bigger.' },
    ],
  },
  {
    id: 'build-secrets',
    intro: 'A build sometimes needs a password, for example for a private package server. First see how it leaks, then do it right.',
    files: { 'token.txt': 'tk-4711-private\n', Dockerfile: 'FROM alpine:3.25\nARG TOKEN\nRUN echo "asking the server with $TOKEN" > /dev/null\nCMD ["echo", "done"]\n' },
    tasks: [
      { do: 'Build the image leaky and pass the content of token.txt as the build argument TOKEN.', hint: 'docker build --build-arg TOKEN=$(cat token.txt) -t leaky .', answer: 'docker build --build-arg TOKEN=$(cat token.txt) -t leaky .', check: (t) => need(image(t, 'leaky'), 'There is no image called leaky yet.'), after: 'It works, and Docker already warns you about it.' },
      { do: 'Find the token in the finished image.', hint: 'docker history --no-trunc leaky', answer: 'docker history --no-trunc leaky', check: (t) => said(t, /history/, /tk-4711-private/, 'Look through docker history with --no-trunc.'), after: 'Everybody who gets the image can read this.' },
      { do: 'Change the Dockerfile: no ARG, and a secret mount with the id token on the RUN line. The file appears at /run/secrets/token.', hint: 'RUN --mount=type=secret,id=token echo "asking the server with $(cat /run/secrets/token)" > /dev/null', answer: write('Dockerfile', 'FROM alpine:3.25\nRUN --mount=type=secret,id=token echo "asking the server with $(cat /run/secrets/token)" > /dev/null\nCMD ["echo", "done"]'), check: (t) => all(has(t, 'Dockerfile', /^RUN --mount=type=secret,\S*id=token/m, 'The RUN line has no --mount=type=secret with id=token yet.'), need(!/^ARG/m.test(t.read('Dockerfile')), 'The ARG line is still there.')), after: 'The secret exists while this one line runs, and at no other time.' },
      { do: 'Build it as safe and hand over token.txt as the secret token.', hint: 'docker build --secret id=token,src=token.txt -t safe .', answer: 'docker build --secret id=token,src=token.txt -t safe .', check: (t) => all(need(image(t, 'safe'), 'There is no image called safe yet.'), need(t.did(/build .*--secret/), 'Build it with --secret.')), after: 'The Dockerfile says what it needs. You say where it comes from.' },
      { do: 'Search safe for the token: in its history, and in a container.', hint: 'docker history --no-trunc safe, then docker run --rm safe ls /run', answer: 'docker history --no-trunc safe\ndocker run --rm safe ls /run', check: (t) => all(ran(t, /history .*safe/, 'Look at the history of safe.'), need(t.did(/^docker run .*safe/), 'Now look inside a container of safe.')), after: 'Nothing. Compose can do the same with secrets under build.' },
    ],
  },
  {
    id: 'named-contexts',
    intro: 'A build only sees one folder, its context. Here the app needs files from a second one, next to it.',
    files: { 'shop/Dockerfile': 'FROM nginx:alpine\nCOPY index.html /usr/share/nginx/html/\nCOPY --from=brand logo.txt /usr/share/nginx/html/\n', 'shop/index.html': '<!doctype html>\n<h1>Shop</h1>\n', 'brand/logo.txt': 'ACME\n' },
    tasks: [
      { do: 'Build the folder shop as shop, and read why it fails.', hint: 'docker build -t shop shop', answer: 'docker build -t shop shop', check: (t) => need(t.ran.some((r) => /build/.test(r.line) && r.code), 'Build the folder shop.'), after: 'COPY --from=brand asks for something called brand. No stage has this name, so Docker looked for an image and found none.' },
      { do: 'Build again and say that brand means the folder ./brand.', hint: '--build-context brand=./brand', answer: 'docker build --build-context brand=./brand -t shop shop', check: (t) => need(image(t, 'shop'), 'There is no image called shop yet.'), after: 'The second folder stays separate. You don’t have to copy files around or build from the folder above.' },
      { do: 'Start it at port 8080 and open localhost:8080/logo.txt.', hint: 'docker run -d -p 8080:80 shop', answer: 'docker run -d -p 8080:80 shop\ncurl localhost:8080/logo.txt', check: (t) => need(t.opened.some((u) => /8080\/logo/.test(u)) || t.ran.some((r) => /^curl .*8080\/logo/.test(r.line) && !r.code), 'Open localhost:8080/logo.txt.'), after: 'The logo came from the second context.' },
      { do: 'A named context can also replace a base image. Build shop once more with nginx:alpine swapped for nginx:latest, without touching the Dockerfile.', hint: 'A second --build-context: nginx:alpine=docker-image://nginx:latest', answer: 'docker build --build-context brand=./brand --build-context nginx:alpine=docker-image://nginx:latest -t shop shop', check: (t) => need(t.ran.some((r) => built(r) && /nginx:alpine=docker-image:\/\/nginx:latest/.test(r.line)), 'Add --build-context nginx:alpine=docker-image://nginx:latest to the build.'), after: 'Handy for trying a newer base image before you change the file for everybody.' },
    ],
  },
  {
    id: 'build-checks',
    intro: 'Docker can read your Dockerfile before it builds, and point at the habits that cause trouble later. This one has six.',
    files: { Dockerfile: 'from alpine:3.25\nMAINTAINER me\nWORKDIR app\nENV MODE production\nARG API_KEY\nCMD echo hi\n' },
    tasks: [
      { do: 'Check the Dockerfile without building it.', hint: 'docker build --check .', answer: 'docker build --check .', check: (t) => need(t.did(/build .*--check/), 'Type docker build --check .'), after: 'Every warning has a name, a line and a page in the documentation.' },
      { do: 'Fix the last line first: write CMD as a list.', hint: 'CMD ["echo", "hi"]', answer: `sed -i 's/^CMD echo hi/CMD ["echo", "hi"]/' Dockerfile`, check: (t) => has(t, 'Dockerfile', /^CMD\s*\[\s*"echo",\s*"hi"\s*\]/m, 'It should say CMD ["echo", "hi"].'), after: 'As a list, your program gets signals such as “please stop” directly, without a shell in between.' },
      { do: 'Fix the rest: FROM in capitals, no MAINTAINER, /app with a slash, ENV with =, and no ARG for a key.', hint: 'FROM alpine:3.25\nWORKDIR /app\nENV MODE=production\nCMD ["echo", "hi"]', answer: write('Dockerfile', 'FROM alpine:3.25\nWORKDIR /app\nENV MODE=production\nCMD ["echo", "hi"]'), check: (t) => all(has(t, 'Dockerfile', /^FROM /m, 'from should be FROM.'), need(!/^MAINTAINER/m.test(t.read('Dockerfile')), 'MAINTAINER is still there.'), has(t, 'Dockerfile', /^WORKDIR \/app/m, 'WORKDIR should be /app.'), has(t, 'Dockerfile', /^ENV MODE=production/m, 'It should say ENV MODE=production.'), need(!/^ARG API_KEY/m.test(t.read('Dockerfile')), 'The key is still an ARG. Leave it out.')), after: 'For the key you’d use a build secret.' },
      { do: 'Check again until there are no warnings.', hint: 'docker build --check .', answer: 'docker build --check .', check: (t) => said(t, /build .*--check/, /no warnings/, 'There are still warnings. Read them and fix the lines they name.'), after: 'With # check=error=true as the first line of a Dockerfile, a warning makes the build fail. That’s useful on a build server.' },
    ],
  },
];
