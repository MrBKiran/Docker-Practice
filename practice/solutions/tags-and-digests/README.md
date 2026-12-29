# Names, tags and digests

```bash
docker image tag alpine:3.25 mybase:3.25
docker image tag alpine:3.25 mybase:stable
docker image ls --digests | grep -E 'alpine|mybase'
```

```bash
ref=$(docker inspect -f '{{range .RepoDigests}}{{println .}}{{end}}' alpine:3.25 | grep '^alpine@')
echo "${ref#alpine@}" > answer.txt
docker run -d --name pinned "$ref" sleep 3600
```

**What to take away:** `alpine:3.25` gets security updates, so the tag means another image next month. That is handy while you develop. Pin the digest where everybody must run exactly the same thing.
