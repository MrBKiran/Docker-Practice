## 1
`FROM scratch AS binary` starts from nothing, so the stage only holds what you copy into it.
## 2
`--output type=local,dest=out` writes files to a folder. The short form is `-o out`.
## 3
`--output type=oci,dest=image.tar` writes the image as one file.
