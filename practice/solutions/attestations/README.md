# SBOM and provenance

```bash
docker buildx build --sbom=true --provenance=mode=max --push -t localhost:5000/proven:1.0 .
docker buildx imagetools inspect localhost:5000/proven:1.0 --format '{{ json .SBOM.SPDX }}' > sbom.json
jq -r '.packages[] | select(.name | ascii_downcase == "werkzeug") | .versionInfo' sbom.json | head -1 > answer.txt
cat answer.txt
```

The provenance shows the steps and the exact base image:

```bash
docker buildx imagetools inspect localhost:5000/proven:1.0 --format '{{ json .Provenance }}' | head -c 600
```

**What to take away:** when a security hole in some package becomes known, an SBOM tells you in seconds which of your images have it. Scanners such as Docker Scout read it instead of guessing. Careful with `mode=max`: it also records the values of build arguments.
