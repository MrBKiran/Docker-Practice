## 1
All three use `--network`. The values are `none`, `container:<name>` and `host`.
## 2
`helper` shares the network of `quiet-web`, so `localhost` means the same place for both.
## 3
With `--network host` there is nothing to publish. The app opens the port on the machine itself.
