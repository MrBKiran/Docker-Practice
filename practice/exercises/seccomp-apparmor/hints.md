## 1
`syscalls` is a list of rules. A rule has `names`, which is a list of calls, and an `action`.
## 2
The action that refuses a call with an error is `SCMP_ACT_ERRNO`.
## 3
`docker run --security-opt seccomp=no-chmod.json ...` uses the file. The profile counts from the start of the container, so you need a new one after every change.
