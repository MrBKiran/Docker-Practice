A build doesn't have to end in an image on your machine. It can also hand you plain files.

1. Add a stage called `binary` to the `Dockerfile` that holds nothing except the program `/greet`.
2. Build that stage and write its files to the folder `out`. Then run `./out/greet`.
3. Build the whole image into a file called `image.tar`, in the OCI format, instead of loading it into Docker.

**Done when** `out` holds only the program, and `image.tar` is a complete image.

Docs: [Exporters](https://docs.docker.com/build/exporters/), [Export binaries](https://docs.docker.com/build/building/export/)
