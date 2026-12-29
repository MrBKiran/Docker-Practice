# Seccomp and AppArmor

```json file=no-chmod.json
{
  "defaultAction": "SCMP_ACT_ALLOW",
  "syscalls": [
    {
      "names": ["chmod", "fchmod", "fchmodat", "fchmodat2"],
      "action": "SCMP_ACT_ERRNO"
    }
  ]
}
```

```bash
docker run -d --name strict --security-opt seccomp=no-chmod.json alpine:3.25 sleep 3600
docker exec strict chmod 777 /tmp || echo "refused, as planned"
docker exec strict touch /tmp/x && echo "touch still works"
```

**What to take away:** this profile allows everything except four calls, which is fine for learning and too open for real use, because it replaced Docker's own. For real use, take Docker's default profile and remove what you don't need. AppArmor works beside it: seccomp decides about calls, and AppArmor about files and paths.
