## 1
`pre_start:` is a list below the service. Each item can have its own `image:` and `command:`.
## 2
`post_start:` is a list too: `- command: touch /tmp/started`.
## 3
A command with `>` in it needs a shell: `command: ["sh", "-c", "echo ... > ..."]`.
