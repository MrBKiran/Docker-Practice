## 1
`docker exec -it vault sh` opens a shell in the container. `-i` keeps your input connected and `-t` gives you a terminal.
## 2
`ls -la` also shows files whose name starts with a dot.
## 3
`exit` leaves the shell. That ends only your shell, because the container's own main command goes on.
