# Namespaces

```bash
docker exec silent sh || echo "no shell in there"
docker run -d --name detective --pid container:silent --network container:silent alpine:3.25 sleep 3600
```

```bash
docker exec detective ps
docker exec detective netstat -tln
echo 9417 > answer.txt
docker exec detective ls /proc/1/root/ > files.txt
cat files.txt
```

**What to take away:** you can bring tools to a tiny image instead of building them into it. Docker Desktop has a ready-made version of this idea, `docker debug`.
