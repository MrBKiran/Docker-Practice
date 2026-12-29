## 1
Each line of `.dockerignore` is a name or a pattern that Docker leaves out, for example `*.raw`.
## 2
A line that starts with `!` brings something back that an earlier line left out.
## 3
`docs/*` leaves out all that is in `docs`. `!docs/help.txt` on the next line brings that one file back.
