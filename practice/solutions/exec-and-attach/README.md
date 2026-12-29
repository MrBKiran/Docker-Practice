# Foreground, background and exec

By hand, you'd open a shell and type the commands there:

```console
$ docker exec -it vault sh
/ # ls -la /vault
/ # cat /vault/.note
/ # touch /vault/visited
/ # exit
```

The same without a shell, one command at a time:

```bash
docker exec vault ls -la /vault
docker exec vault cat /vault/.note
echo starboard > answer.txt
docker exec vault touch /vault/visited
```

**What to take away:** `exec` starts an extra process beside the main one. `docker attach` would connect you to the main process instead, and leaving that with Ctrl+C can stop the whole container.
