# Docker Practice

Learn Docker by seeing each concept, and then doing it on a real Docker engine.

**Open the 3D lessons:** <https://mrbkiran.github.io/Docker-Practice/>

<!-- Remove this line, here and in website/README.md, once the address above opens. -->
_Not online yet: the address starts working when this repository is public and GitHub Pages is on. Until then the owner can use the [private copy](https://claude.ai/artifact/PZrWz2DSwWRpuYDaP54out)._

- **`practice/`**: a ready-made place to practise, with 89 exercises from your first container to a cluster
- **`website/`**: the 3D lessons that explain the concepts

An exercise and its lesson have the same name. After the lesson `volumes`, type `lab start volumes`.

## Start practising

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/MrBKiran/Docker-Practice?quickstart=1)

1. Press the button, sign in to GitHub if it asks, and then press the button that creates the codespace. There's nothing to install.
2. Wait until the terminal at the bottom says **Welcome**. The first time takes a while, because it downloads everything the exercises need.
3. Type `lab start` in that terminal.

If you've never used a codespace, the next part explains what you just opened.

## How the codespace works

A codespace is a computer that GitHub lends you. It runs in GitHub's data centre, only you can use it, and you work on it through a tab in your browser. Docker runs over there, so your own computer needs nothing but the browser.

These are the layers, from the outside in:

```
your browser tab              shows an editor (VS Code) and a terminal
│
└─ the codespace              a Linux machine at GitHub, with 2 processor cores
   │
   └─ the practice container  has a copy of this repository and the lab command
      │
      └─ a Docker engine      has the images for the exercises
         │
         └─ your containers   what you make while you practise
```

Nothing you do there can harm your own computer. If you break something, you can empty the engine or make a new codespace.

### What happens the first time

1. GitHub starts a machine for you and copies this repository to it.
2. It builds the practice container from the recipe in [.devcontainer/devcontainer.json](.devcontainer/devcontainer.json), and installs Docker in it.
3. The editor opens in your browser. The setup is still going on at this point.
4. The terminal downloads 13 images, about 2 GB in all, and writes `ready: ...` for each one.
5. When the terminal shows **Welcome**, everything is in place.

This happens only once for each codespace. Later it just starts again, with all of it still there.

### What you see on the screen

- **Left:** the files of this repository. Your own work is in `practice/my-work`.
- **Middle:** the editor, where you read the task and change files. In the browser it saves by itself, a moment after you type.
- **Bottom:** the terminal, where you type `docker` and `lab` commands. If it's closed or doesn't take commands, open the menu at the top left and choose **Terminal**, then **New Terminal**.
- **Ports**, a tab next to the terminal: when a container publishes a port, such as `-p 8080:80`, the port shows up here, and you can open it in your browser. Only you can see it, unless you change that.

### A practice session

1. Learn a concept in the 3D lessons, for example `volumes`.
2. Type `lab start volumes`. Your files appear in `practice/my-work/volumes`, and the task opens.
3. Do the task with ordinary `docker` commands.
4. Type `lab check`. It tells you what works and what is still missing.
5. When it says **It works**, go on with the next lesson.

| type | to |
|---|---|
| `lab start` | carry on where you were, or start the next exercise |
| `lab start volumes` | start the exercise with that name |
| `lab check` | see if your result works, and what is missing if it doesn't |
| `lab hint` | get one hint at a time |
| `lab solution` | read a full worked answer |
| `lab reset` | start the exercise over |
| `lab list` | see all exercises, and which you've done |
| `lab play` | copy a sample app and experiment freely |

More about the exercises is in [practice/README.md](practice/README.md).

### Stop it when you're done

**Closing the browser tab doesn't stop the codespace.** It goes on using your free hours until it has had no activity for 30 minutes, and then it stops by itself. Output in the terminal counts as activity too, so end commands like `docker logs -f` and `docker stats` with Ctrl+C.

To stop it right away:

1. Open [github.com/codespaces](https://github.com/codespaces), which lists your codespaces.
2. Press the three dots next to this one, and then **Stop codespace**.

### Come back to it

Press its name at [github.com/codespaces](https://github.com/codespaces), or press the button at the top of this page again and choose **Resume this codespace**. Don't create a new one each time, because a new one starts empty and has to download everything again.

Then type `lab start`, and you're back in the exercise you were on. The containers you made are still there, but most of them are stopped. `docker ps -a` lists them, and `docker start <name>` starts one again.

### What is kept and what is lost

| | when it stops | when it's deleted |
|---|---|---|
| your files in `practice/my-work` | kept | lost, unless you pushed them |
| which exercises you've done | kept | lost, unless you pushed your work |
| images and volumes | kept | lost. A new codespace downloads the images again |
| containers | kept, but stopped | lost |
| commands that were running in the terminal | ended | ended |

**GitHub deletes a codespace that you haven't opened for 30 days**, even if it has work in it that you didn't save elsewhere. It sends you an email the day before. To keep your work whatever happens, push it to this repository now and then:

```
git add :/practice/my-work
git commit -m "My Docker practice"
git push
```

A new codespace then starts with your files and your progress.

### What it costs

Nothing, as long as you stay within what GitHub gives every personal account for free each month:

- **120 core hours.** This codespace has 2 cores, so one hour of practice uses 2 of them. That makes **60 hours of practice a month**.
- **15 GB of storage.** A stopped codespace uses no hours, but it does use storage until it's deleted. Keep one, and delete any you no longer use.

If you reach the limit and have no payment method on your account, GitHub charges nothing. You can't open the codespace again until the next month's hours arrive. If you do have a payment method there, look at the budget for Codespaces in your billing settings first. [Your billing page](https://github.com/settings/billing) shows what you've used.

### What hasn't been tried yet

This was built and tested on another Linux machine, not in a real codespace:

- **Tested there:** the practice container builds and starts, `lab` works in it, and files, progress, images, volumes and containers were all still there after a stop and a start.
- **Not tested:** the first start at GitHub, how long it takes, and how it looks in the browser.

The facts about GitHub come from its own documentation, checked on 30 December 2026: [how a codespace lives and ends](https://docs.github.com/en/codespaces/about-codespaces/understanding-the-codespace-lifecycle), [stopping and starting](https://docs.github.com/en/codespaces/developing-in-a-codespace/stopping-and-starting-a-codespace), [deletion](https://docs.github.com/en/codespaces/setting-your-user-preferences/configuring-automatic-deletion-of-your-codespaces) and [costs](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces).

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

- **`lab doctor`** checks the environment and says what to do.
- **`lab wipe`** empties the practice engine completely and starts clean. Your files stay.
- **The terminal doesn't know `lab`:** the setup is still going on, or it failed. In a codespace, press Ctrl+Shift+P, type `creation log` and choose **Codespaces: View Creation Log** to see which.
