## 1
Add one option at a time and look at `docker logs fortress` after each.
## 2
The file system: `--read-only --tmpfs /tmp`. The user: `--user 10001:10001`.
## 3
`--security-opt no-new-privileges` is the option about gaining rights.
