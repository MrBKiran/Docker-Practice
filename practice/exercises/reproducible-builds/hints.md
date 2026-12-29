## 1
`date -u -d @1767225600` prints a fixed moment instead of the current time. In a `RUN`, declare `ARG SOURCE_DATE_EPOCH` first and then use `$SOURCE_DATE_EPOCH`.
## 2
Pass `--build-arg SOURCE_DATE_EPOCH=1767225600`. For the times of the files inside the layers, the output needs `rewrite-timestamp=true` as well.
## 3
Provenance records when the build ran, so it differs each time. `--provenance=false` leaves it out.
