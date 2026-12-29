# Why container data disappears

```bash
docker diff old-notes
echo /home/ideas/notes.txt > answer.txt
docker cp old-notes:/home/ideas/notes.txt rescued.txt
docker rm old-notes
cat rescued.txt
```

**What to take away:** stopping a container keeps its layer, and removing it doesn't. Anything you want to keep belongs in a volume or a folder on your machine, which are the next lessons.
