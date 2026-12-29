## 1
`docker create` makes a container without starting it. `docker pause` freezes one that is running.
## 2
A container needs something to do to keep running. `sleep 3600` keeps one busy for an hour.
## 3
A container whose command ends well has exit code 0. `true` is a command that does nothing and ends well.
