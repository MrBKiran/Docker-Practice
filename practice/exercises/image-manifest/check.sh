cfg() { # follows index.json to the config of this machine's platform
  local d m; d=oci/blobs/sha256; m=$(jq -r '.manifests[0].digest' oci/index.json | cut -d: -f2)
  if jq -e '.manifests' "$d/$m" >/dev/null; then
    m=$(jq -r --arg a "$(docker version -f '{{.Server.Arch}}')" '[.manifests[] | select(.platform.architecture==$a)][0].digest' "$d/$m" | cut -d: -f2)
  fi
  jq -r '.config.digest' "$d/$m"
}
want "the image is unpacked in oci/" "docker save puzzle:1.0 -o puzzle.tar, then unpack it into the folder oci." is_file oci/index.json
want "answer.txt has the digest of the config" "In the manifest it's .config.digest, not one of the .layers." eq "$(answer)" "$(cfg 2>/dev/null)"
want "message.txt has the lost message" "List each layer with tar -tf until you find message.txt." file_has message.txt '^Layers never forget\.$'
