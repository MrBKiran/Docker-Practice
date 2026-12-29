want "the registry holds shop-app:1.0" "docker compose publish --insecure-registry localhost:5000/shop-app:1.0" page http://localhost:5000/v2/shop-app/tags/list '"1\.0"'
want "published.yaml names the image" "docker compose --insecure-registry localhost:5000 -f oci://localhost:5000/shop-app:1.0 config > published.yaml" file_has published.yaml 'image: localhost:5000/shop-page:1\.0'
want "the image is pinned by digest" "Publish with --resolve-image-digests." file_has published.yaml 'shop-page:1\.0@sha256:'
want "nothing from your machine is in it" "Take the bind mount out and publish again." file_lacks published.yaml '/notes'
