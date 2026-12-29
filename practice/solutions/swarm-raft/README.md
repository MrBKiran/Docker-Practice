# How managers agree

```bash
docker stop node1
sleep 12
docker exec node2 docker node ls
docker exec node2 docker node ls --format '{{.Hostname}} {{.ManagerStatus}}' | awk '/Leader/ {print $1}' > answer.txt
cat answer.txt
```

```bash
other=node2; [ "$(cat answer.txt)" = node2 ] && last=node3 || { last=node2; other=node3; }
docker stop "$other"
sleep 5
docker exec "$last" docker node ls 2> no-majority.txt || cat no-majority.txt
```

```bash
docker start node1 "$other"
sleep 15
docker exec "$last" docker node ls
```

**What to take away:** three managers survive the loss of one, and five survive two. Four aren't better than three, because more than half of four is three. Without a majority, the containers go on running, but nobody can change anything.
