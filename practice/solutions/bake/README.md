# Bake

```hcl file=docker-bake.hcl
variable "TAG" {
  default = "dev"
}

group "default" {
  targets = ["web", "worker"]
}

target "_common" {
  args = {
    COMPANY = "Lamp & Co."
  }
}

target "web" {
  inherits = ["_common"]
  context  = "web"
  tags     = ["bake-web:${TAG}"]
}

target "worker" {
  inherits = ["_common"]
  context  = "worker"
  tags     = ["bake-worker:${TAG}"]
}
```

```bash
docker buildx bake --print
TAG=2.0 docker buildx bake
docker run --rm bake-web:2.0
docker run --rm bake-worker:2.0
```

**What to take away:** Bake builds all targets at the same time, and your teammates and your build server use the same file. It can also read the `build:` parts of a `compose.yaml`.
