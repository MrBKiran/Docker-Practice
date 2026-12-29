## 1
`jq . oci/index.json` prints it nicely. The digest `sha256:abc...` is the file `oci/blobs/sha256/abc...`.
## 2
If the file that `index.json` names has a list called `manifests`, it's another table of contents. Follow the entry for your platform, for example `linux/amd64`.
## 3
A layer is a tar file. `tar -tf <layer>` lists what is in it, and `tar -xOf <layer> message.txt` prints one file. A file called `.wh.message.txt` is the note that says "deleted".
