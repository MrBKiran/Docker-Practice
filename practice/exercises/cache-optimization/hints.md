## 1
`COPY . .` counts as changed when any file changed, and `pip install` stands below it.
## 2
You can copy one file first, install, and copy the rest afterwards.
## 3
In the output of a second build, look for `CACHED` in front of the `pip install` step.
