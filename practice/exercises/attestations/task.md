Whoever uses your image will ask what is inside and how it was built. BuildKit can attach both answers to the image: a list of all packages (SBOM) and a record of the build (provenance). A registry runs at `localhost:5000`.

1. Build this folder as `localhost:5000/proven:1.0`, with an SBOM and with the most detailed provenance, and push it.
2. Read the SBOM back from the registry with `docker buildx imagetools inspect`, and save it as `sbom.json`.
3. `requirements.txt` only names Flask, but Flask brings other packages along. Find the version of `werkzeug` in the SBOM and write it into `answer.txt`.

**Done when** both records are in the registry and you have the version.

Docs: [Build attestations](https://docs.docker.com/build/metadata/attestations/), [SBOM attestations](https://docs.docker.com/build/metadata/attestations/sbom/), [Provenance attestations](https://docs.docker.com/build/metadata/attestations/slsa-provenance/)
