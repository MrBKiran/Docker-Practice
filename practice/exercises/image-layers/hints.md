## 1
Deleting a file in a later layer only hides it. The earlier layer still holds it, and is still downloaded with the image.
## 2
What happens inside one `RUN` ends up in one layer. Only the files that are there at the end of it count.
## 3
Join the three `RUN` lines into one, with `&&` between the commands and `\` at the end of a line.
