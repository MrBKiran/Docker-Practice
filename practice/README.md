# The practice environment

Each exercise is a small job to do with what you just learned. You work with the real `docker` command on a real engine, and `lab check` looks at the result, not at how you got there.

## How an exercise goes

```
lab start volumes     # or a number from "lab list". Without a name, it carries on where you were
```

1. It puts the files you need into `practice/my-work/volumes`, starts what has to be there already, and shows the task. In VS Code, the task also opens beside the terminal.
2. You do the task. `lab hint` helps a little, and more each time.
3. `lab check` shows what works and the first thing that doesn't yet.
4. `lab solution` shows a worked answer with the reasons. `lab solution --apply` runs it in front of you.
5. `lab reset` gives you a fresh start whenever you like. Your earlier files move to `practice/my-work/.old`.

When you start the next exercise, `lab` offers to clear away the containers of the last one.

## The groups

| group | level | exercises |
|---|---|---|
| What Docker is | beginner | 5 |
| Running containers | beginner | 8 |
| Building images | beginner | 14 |
| Storage | intermediate | 5 |
| Networking | intermediate | 5 |
| Docker Compose | intermediate | 12 |
| Advanced builds | professional | 13 |
| Under the hood | professional | 5 |
| Security | professional | 6 |
| Running in production | professional | 7 |
| Swarm: many machines | professional | 9 |

The projects have no steps, only a goal. They bring together what came before.

## Experiment freely

`lab play` lists sample apps, and `lab play python-api` gives you a copy to do anything with. [playground/README.md](playground/README.md) has ideas. You can also ignore all of this and just use `docker` in the terminal.

If you want an empty engine again, use `lab wipe`.

## Lessons without an exercise

Some lessons on the website are about things that this engine doesn't have:

| lessons | what they need |
|---|---|
| `docker-desktop`, `mcp-toolkit`, `model-runner`, `sandboxes` | Docker Desktop, or more than this machine has |
| `docker-hub`, `image-scanning`, `hardened-images`, `build-cloud` | a Docker account |
| `organization-controls` | a company subscription |
| `macvlan-ipvlan` | a real local network |
| `gpu-access` | a graphics card |

## What has been tested

On 30 December 2026, every exercise was run from start to finish on a real Docker Engine 29.10.2 on Linux, with Compose 5.8.1: set up, checked before any work (which has to fail), solved with the worked answer, checked again (which has to pass), and cleared away.

- **88 of the 89 passed.**
- **`swarm-ingress` is only partly proven.** The part with `mode=host` works. The routing mesh itself needs the kernel module `ip_vs`, which the test machine didn't have.
- **The practice container** was built and started from a fresh clone. The `lab` command, one exercise, the playground and `lab wipe` were tried in it, but not all 89 exercises. After stopping and starting it, the files, progress, images, volumes and containers were all still there.
- **A real codespace** opened without errors on 31 December 2026. The exercises haven't all been run in one.
- **Not tried yet:** Docker Desktop with VS Code on Windows.

To run the tests yourself: `practice/test/run.sh`, or with names after it for only some. It works in a folder of its own and doesn't touch your progress.

## What is where

| folder | what's in it |
|---|---|
| `exercises/` | the task, hints, starter files, setup and check of each exercise |
| `solutions/` | the worked answers, kept apart so that you don't see one by accident |
| `playground/` | sample apps for free experiments |
| `my-work/` | your own work and progress |
| `bin/`, `lib/` | the `lab` command |
| `test/` | runs every exercise from start to finish |
