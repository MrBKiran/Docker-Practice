# Docker Yard: learn Docker in 3D

96 short lessons, from the first container to a swarm of servers. In each one a 3D scene shows what a command does, step by step, with the real command or file beside it.

## Open it

**Online:** <https://mrbkiran.github.io/Docker-Practice/>

<!-- Remove this line, here and in the README at the top of the repository, once the address above opens. -->
_Not online yet: the address starts working when this repository is public and GitHub Pages is on. Until then the owner can use the [private copy](https://claude.ai/artifact/PZrWz2DSwWRpuYDaP54out)._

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
- `/` jumps to the search. It finds lessons and commands.
- Each lesson ends with one question. The right answer marks it as finished.
- Your place and your finished lessons are kept in this browser, on this computer only.
- 85 lessons have an exercise of the same name in [practice/](../practice/). The lesson shows the command that starts it.

## What it covers

| Level | Part | Lessons |
|---|---|---|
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

`npm run build` writes a plain static site to `dist/`. Any web host can serve that folder, also from a subfolder. `npm run build:single` writes one HTML file to `dist-single/` that opens with a double click.

## How it is made

- `src/curriculum.json`: levels, parts, lessons and their documentation pages
- `src/lessons/`: the lessons, one file per part. A lesson is a list of objects and a list of steps that move them.
- `src/engine/`: the 3D objects, camera and playback, on [three.js](https://threejs.org/)
- `src/ui/`: the page around it, in React
- `npm run check:docs -- <folder>` checks the documentation links against a clone of [docker/docs](https://github.com/docker/docs)

Fonts: Archivo and Red Hat Mono, both under the SIL Open Font License. three.js and React are under the MIT License. This is an independent course and is not made by Docker, Inc.
