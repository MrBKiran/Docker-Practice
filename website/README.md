# Docker Yard: learn Docker in 3D

107 short lessons, from “what is an image?” to a swarm of servers. In each one a 3D scene shows what a command does, step by step, with the real command or file beside it. 74 of them come with a lab, where you type the commands yourself in a practice terminal on the page.

## Open it

**Online:** <https://mrbkiran.github.io/Docker-Practice/>

**On your own computer:** you need one of these two. Open a terminal in this folder first (`cd website`).

**With Docker Desktop**

```
docker compose up -d --build
```

Then open <http://localhost:8088>. To stop it: `docker compose down`.

**With [Node.js](https://nodejs.org/) 22.12 or newer**

```
npm ci
npm run dev
```

Then open the address it prints, usually <http://localhost:5173>.

## Use it

- **Next** and **Back**, or the arrow keys, move one step. **Replay** or `R` plays the step again.
- Drag to turn the scene, scroll to zoom.
- Click an underlined word, such as image or registry, to see what it means.
- `/` jumps to the search. It finds lessons, commands and words.
- Each lesson ends with one question. The right answer marks it as finished.
- Your place and your finished lessons are kept in this browser, on this computer only.
- 85 lessons have an exercise of the same name in [practice/](../practice/). The lesson shows the command that starts it.

## The labs

**Try this in the lab** opens a practice terminal, a small file editor and a small browser under a 3D scene that follows every command. Each task is checked while you work, with a hint and an answer if you get stuck. There is also an empty practice terminal and a swarm of three hosts to try things on.

The labs run in your browser, so there is nothing to install and nothing can break. That also means they are an imitation of Docker, written for this course:

- Commands, messages and errors follow the real ones, which were recorded from Docker Engine 29.10.
- 17 well-known images can be pulled. Inside a container you have the common Linux commands, small web apps in Node.js and Python, nginx, Redis and PostgreSQL. A command that is missing says so.
- Containers have no internet, and times and sizes are examples.

For the real Docker, use the codespace: see [practice/](../practice/).

## What it covers

| Level | Part | Lessons |
|---|---|---|
| Beginner | Start from zero | 11 |
| Beginner | What Docker is | 6 |
| Beginner | Running containers | 8 |
| Beginner | Building images | 13 |
| Intermediate | Storage | 5 |
| Intermediate | Networking | 6 |
| Intermediate | Docker Compose | 11 |
| Professional | Advanced builds | 13 |
| Professional | Under the hood | 5 |
| Professional | Security | 8 |
| Professional | Running in production | 6 |
| Professional | Swarm: many machines | 8 |
| Professional | The wider Docker toolbox | 7 |

Every lesson has a full 3D scene with five or so steps. The content follows [docs.docker.com](https://docs.docker.com/) as it stood on 23 December 2026, and each lesson links to the pages it is based on.

Not covered: accounts, billing and administration of a Docker organization in detail, writing Docker Desktop extensions or engine plugins, Windows containers, IPv6 set-up, and the Engine API. Sample output in the lessons is shortened, and names, IDs and sizes in it are examples.

## Put it online

The site is on GitHub Pages. Every push to `main` that changes this folder builds it again and updates it, through [`.github/workflows/pages.yml`](../.github/workflows/pages.yml). That takes about a minute.

To host it somewhere else, `npm run build` writes a plain static site to `dist/`. Any web host can serve that folder, also from a subfolder. `npm run build:single` writes one HTML file to `dist-single/` that opens with a double click.

## How it is made

- `src/curriculum.json`: levels, parts, lessons and their documentation pages
- `src/lessons/`: the lessons, one file per part. A lesson is a list of objects and a list of steps that move them.
- `src/engine/`: the 3D objects, camera and playback, on [three.js](https://threejs.org/)
- `src/glossary.ts`: Docker's words in plain English, and where the lessons underline them
- `src/lab/`: the practice terminal. `core/` is a small shell, a clock and files that know nothing about Docker, and `docker/` is the imitation of Docker on top.
- `src/labs/`: the labs, one file per part. A task is a text, a hint, an answer and a check.
- `src/ui/`: the page around it, in React
- `models/`: the 3D models, made in Python with [Blender](https://www.blender.org/). The top of `build.py` says how to build them.
- `npm run check:labs` plays every lab with its own answers and checks each task
- `npm run check:docs -- <folder>` checks the documentation links against a clone of [docker/docs](https://github.com/docker/docs)

Fonts: Archivo and Red Hat Mono, both under the SIL Open Font License. three.js and React are under the MIT License. This is an independent course and is not made by Docker, Inc.
