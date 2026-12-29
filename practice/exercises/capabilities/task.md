Root's power is split into about 40 capabilities, and Docker gives a container 14 of them. Most apps need none. The app in `chowner:1.0` needs exactly one.

1. Start it in the background as `minimal` with every capability taken away. It stops. Read the log to see what failed.
2. Find the one capability it needs, and start it again with only that one.

**Done when** `minimal` runs with one single capability.

Docs: [Linux kernel capabilities](https://docs.docker.com/engine/security/#linux-kernel-capabilities), [Runtime privilege and capabilities](https://docs.docker.com/engine/containers/run/#runtime-privilege-and-linux-capabilities)
