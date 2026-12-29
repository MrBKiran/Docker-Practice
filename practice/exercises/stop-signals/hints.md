## 1
`docker exec saver ps` shows which process is number 1. It isn't Python.
## 2
`CMD something` runs through a shell, and the shell becomes process 1. It doesn't pass the signal on.
## 3
`CMD ["program", "argument"]`, written as a list, starts the program directly, without a shell.
