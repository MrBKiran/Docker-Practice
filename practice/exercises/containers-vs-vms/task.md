A virtual machine boots its own kernel. A container is an ordinary process that shares the kernel of the machine it runs on. Find the proof.

1. Start a container called `guest` in the background, from `alpine:3.25`, that runs `sleep 3600`.
2. Run `uname -r` inside `guest` and save the result as `kernel.txt`. Compare it with `uname -r` on the machine itself.
3. Inside `guest`, `sleep` is process number 1. The machine sees the same process under another number. Find that number with `docker top guest` and write it into `answer.txt`.

**Done when** both files hold the right values and `guest` is still running.

Docs: [What is a container?](https://docs.docker.com/learn/content/what-is-a-container/)
