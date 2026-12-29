# Building in CI

```bash file=ci.sh
#!/usr/bin/env bash
# Checks, tests, builds, tries and pushes the image. Usage: ./ci.sh <version>
set -euo pipefail

version=${1:?Usage: ./ci.sh <version>}
image=localhost:5000/calculator:$version

echo "== 1. build checks"
docker build --check .

echo "== 2. tests"
docker build --target test .

echo "== 3. image"
docker build -t "$image" .

echo "== 4. try it"
trap 'docker rm -f calculator-test >/dev/null 2>&1' EXIT
docker run -d --name calculator-test -p 8080:8000 "$image"
answer=$(curl --retry 10 --retry-all-errors --retry-delay 1 -fsS http://localhost:8080/add/2/3)
[ "$answer" = 5 ] || { echo "Expected 5 and got: $answer"; exit 1; }

echo "== 5. push"
docker push "$image"
```

```bash
bash ./ci.sh 1.0
curl -s localhost:5000/v2/calculator/tags/list
```

The same idea as a GitHub Actions workflow, to read. It would live in `.github/workflows/`, and Docker's own actions do the building:

```yaml
name: image
on: push

jobs:
  image:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    steps:
      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/setup-buildx-action@v4
      - name: Tests
        uses: docker/build-push-action@v7
        with:
          target: test
      - name: Build and push
        uses: docker/build-push-action@v7
        with:
          push: true
          tags: ghcr.io/your-name/calculator:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

**What to take away:** test the image itself and not only the code. The third check breaks something that the unit tests never see.
