I=localhost:5000/proven:1.0
want "the image is in the registry" "Build with --push -t $I" page http://localhost:5000/v2/proven/tags/list '"1\.0"'
want "it has an SBOM" "Add --sbom=true" has "$(docker buildx imagetools inspect $I --format '{{ json .SBOM }}' 2>/dev/null | head -c 400)" 'SPDX'
want "it has detailed provenance" "Add --provenance=mode=max" has "$(docker buildx imagetools inspect $I --format '{{ json .Provenance }}' 2>/dev/null)" 'FROM python:3\.14-alpine|"digestMapping"'
want "sbom.json lists the packages" "docker buildx imagetools inspect $I --format '{{ json .SBOM.SPDX }}' > sbom.json" file_has sbom.json '"packages"'
want "answer.txt has the version of werkzeug" "Look for the package called werkzeug in sbom.json." \
  eq "$(answer)" "$(docker run --rm $I python -c 'from importlib.metadata import version; print(version("werkzeug"))' 2>/dev/null)"
