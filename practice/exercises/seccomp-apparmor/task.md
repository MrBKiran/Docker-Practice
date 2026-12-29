Every program asks the kernel for things through system calls. A seccomp profile decides which calls a container may make. Docker's own profile already blocks the dangerous ones. Write a small one yourself to see how it works.

1. Complete `no-chmod.json` so that changing permissions fails with an error. The calls are `chmod`, `fchmod`, `fchmodat` and `fchmodat2`.
2. Start `alpine:3.25` as `strict` in the background with this profile, running `sleep 3600`.
3. Try it: `docker exec strict chmod 777 /tmp` has to fail, and `docker exec strict touch /tmp/x` has to work.

**Done when** exactly that happens, even though you're root in there.

Docs: [Seccomp security profiles](https://docs.docker.com/engine/security/seccomp/)
