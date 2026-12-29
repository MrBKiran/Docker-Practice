# Metrics and monitoring

```bash
sleep 2
docker stats --no-stream --format 'table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}' lamp desk chair
echo chair > memory.txt
echo lamp > cpu.txt
docker update --cpus 0.1 lamp
```

```bash
docker events --since 2h --until 0s --filter container=window --filter event=die \
  --format '{{.Actor.Attributes.name}} ended with code {{.Actor.Attributes.exitCode}}'
echo 17 > answer.txt
```

**What to take away:** `docker stats` is for a quick look. For numbers over time, the daemon can offer its own metrics to Prometheus (`metrics-addr` in `daemon.json`). The events only go back a short way, because Docker keeps just the latest ones in memory.
