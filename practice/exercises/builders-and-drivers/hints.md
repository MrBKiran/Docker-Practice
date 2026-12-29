## 1
`docker buildx create --name <name> --driver <driver> --bootstrap` creates a builder and starts it. It first downloads the BuildKit image.
## 2
`docker buildx build --builder lab-builder ...` uses it for one build.
## 3
A builder in a container keeps the result to itself. `--load` brings the image to your machine, and `--push` would send it to a registry.
