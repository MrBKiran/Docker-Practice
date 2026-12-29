## 1
`ENTRYPOINT` is the part that always runs. `CMD` is the part that you replace by writing something after the image name.
## 2
With both in list form, Docker puts them one after the other: `ENTRYPOINT ["echo", "Hello,"]` and then the words of `CMD`.
## 3
`docker run --entrypoint cat say:1.0 <file>` replaces the entrypoint for one run.
