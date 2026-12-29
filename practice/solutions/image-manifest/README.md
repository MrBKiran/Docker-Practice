# What an image is made of

```bash
docker save puzzle:1.0 -o puzzle.tar
mkdir -p oci && tar -xf puzzle.tar -C oci
jq . oci/index.json
```

```bash
cd oci/blobs/sha256
manifest=$(jq -r '.manifests[0].digest' ../../index.json | cut -d: -f2)
jq . "$manifest"
jq -r '.config.digest' "$manifest" > ../../../answer.txt
for layer in $(jq -r '.layers[].digest' "$manifest" | cut -d: -f2); do
  echo "== $layer"; tar -tf "$layer" | grep message.txt || true
  tar -xOf "$layer" message.txt 2>/dev/null > /tmp/message && [ -s /tmp/message ] && cp /tmp/message ../../../message.txt
done
cd ../../..
cat message.txt
```

**What to take away:** the digest of an image is the fingerprint of its manifest, which holds the fingerprints of all the parts. Change one byte anywhere and the digest changes. It also shows once more that deleting a secret in a later layer doesn't remove it.
