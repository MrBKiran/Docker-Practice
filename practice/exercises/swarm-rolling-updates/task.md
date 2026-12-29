Change a running service one copy at a time, and go back by itself when the new version is broken. The images `shop:1`, `shop:2` and `shop:3` are on your machine. The third one crashes on start, but you don't know that yet.

1. Create a service called `shop` from `shop:1` with 4 copies. Set it up so that an update replaces one copy at a time, waits 1 second between them, watches each new one for 3 seconds, and goes back to the old version by itself when something fails.
2. Update it to `shop:2`.
3. Update it to `shop:3` and watch what happens.

**Done when** all 4 copies run `shop:2`, and the swarm went back by itself.

Docs: [Apply rolling updates](https://docs.docker.com/engine/swarm/swarm-tutorial/rolling-update/), [Configure a service's update behavior](https://docs.docker.com/engine/swarm/services/#configure-a-services-update-behavior)
