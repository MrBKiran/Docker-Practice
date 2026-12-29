# Linux capabilities

```bash
docker run -d --name minimal --cap-drop ALL chowner:1.0
sleep 1
docker logs minimal
docker rm -f minimal
```

`chown: /srv/report: Operation not permitted` points to the capability `CHOWN`:

```bash
docker run -d --name minimal --cap-drop ALL --cap-add CHOWN chowner:1.0
sleep 1
docker logs minimal
docker exec minimal grep Cap /proc/1/status
```

**What to take away:** start with none and add what turns out to be missing. The next best step is an image that prepares its files while it's built, so that it needs no capability at all when it runs.
