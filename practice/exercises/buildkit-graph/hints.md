## 1
Each slow step gets its own `FROM alpine:3.25 AS <name>`.
## 2
The last stage has no slow step. It only has `COPY --from=css /css.txt /css.txt` and the same for `js`.
## 3
Nothing in the last stage should mention `docs`. Then BuildKit skips it.
