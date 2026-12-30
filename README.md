# Docker Practice

Learn Docker by seeing each concept, and then doing it on a real Docker engine.

**[Open the 3D lessons online][docker-yard]**. For now it opens only for the owner of this repository, signed in to claude.ai.

<!-- The address of the hosted website. Change it here and in website/README.md. -->
[docker-yard]: https://claude.ai/artifact/PZrWz2DSwWRpuYDaP54out

- **`practice/`**: a ready-made place to practise, with 89 exercises from your first container to a cluster
- **`website/`**: the 3D lessons that explain the concepts

An exercise and its lesson have the same name. After the lesson `volumes`, type `lab start volumes`.

## Start practising

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/MrBKiran/Docker-Practice?quickstart=1)

1. Press the button and then **Create new codespace**. It opens in your browser, and there's nothing to install.
2. Wait a few minutes the first time, while it installs Docker and downloads the images for the exercises.
3. In the terminal at the bottom, type `lab start`.

The terminal shows the task, and you do it with ordinary `docker` commands and the editor. Then:

| type | to |
|---|---|
| `lab check` | see if your result works, and what is missing if it doesn't |
| `lab hint` | get one hint at a time |
| `lab solution` | read a full worked answer |
| `lab reset` | start the exercise over |
| `lab list` | see all exercises, and which you've done |
| `lab play` | copy a sample app and experiment freely |

More about the exercises is in [practice/README.md](practice/README.md).

### What it costs

GitHub gives personal accounts 120 core hours and 15 GB of storage a month for free. This environment uses the smallest machine, with 2 cores, so that's 60 hours of practice a month. Without a payment method on your account, GitHub stops at the limit and charges nothing.

- It stops by itself after 30 minutes without activity. You can stop it sooner at [github.com/codespaces](https://github.com/codespaces).
- Next time, open the same codespace again instead of making a new one. Everything is as you left it.
- GitHub deletes a codespace that you haven't opened for 30 days. [practice/my-work](practice/my-work/README.md) shows how to save your work before that.

The current numbers are in [GitHub's documentation](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces).

## Practise on your own computer instead

This gives you the same environment without a limit on hours. On Windows you need:

- Windows 11 (23H2 or newer) or Windows 10 (22H2), 8 GB of memory, and virtualization switched on
- [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/), which is free for personal use and learning
- [Visual Studio Code](https://code.visualstudio.com/) with the extension **Dev Containers**

Then:

1. Start Docker Desktop.
2. In VS Code, press F1 and choose **Dev Containers: Clone Repository in Container Volume...**
3. Enter `MrBKiran/Docker-Practice`, and sign in to GitHub when it asks.
4. When it's ready, open a terminal and type `lab start`.

The exercises run on a Docker engine inside that container, apart from anything else you do with Docker Desktop.

## When something is wrong

`lab doctor` checks the environment and says what to do. `lab wipe` empties the practice engine completely and starts clean. Your files stay.
