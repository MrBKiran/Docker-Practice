## 1
`RUN --mount=type=secret,id=token` makes the secret a file at `/run/secrets/token`, only while that step runs.
## 2
`RUN --mount=type=secret,id=token,env=TOKEN ./fetch.sh` sets it as a variable for that one step instead.
## 3
Pass it with `docker build --secret id=token,src=token.txt ...`.
