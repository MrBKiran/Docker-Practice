# Rolling updates and rollback

```bash
docker service create --name shop --replicas 4 \
  --update-parallelism 1 --update-delay 1s --update-monitor 3s \
  --update-failure-action rollback \
  shop:1
docker service update --image shop:2 shop
```

```bash
docker service update --image shop:3 shop || echo "the update failed, as expected"
docker service inspect --pretty shop | grep -A3 UpdateStatus || true
docker service ps shop --filter desired-state=running
```

**What to take away:** only one copy ever ran the broken version, and three went on working the whole time. The swarm notices a crash by itself. To notice a version that starts and then doesn't answer, the image needs a health check.
