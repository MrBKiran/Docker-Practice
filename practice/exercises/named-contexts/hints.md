## 1
`COPY --from=<name>` takes files from a stage, an image or a named context.
## 2
`docker build --build-context <name>=<folder> <main folder>` passes the second folder.
## 3
`--target test` stops at the stage `test`.
