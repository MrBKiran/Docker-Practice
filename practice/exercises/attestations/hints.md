## 1
The options are `--sbom=true` and `--provenance=mode=max`, together with `--push`.
## 2
`docker buildx imagetools inspect <image> --format '{{ json .SBOM.SPDX }}'` prints the SBOM.
## 3
`jq -r '.packages[] | select(.name=="werkzeug") | .versionInfo' sbom.json` finds one package.
