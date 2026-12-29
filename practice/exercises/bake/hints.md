## 1
`docker buildx bake --print` shows what would be built, without building.
## 2
`group "default" { targets = ["web", "worker"] }` is what runs without a name. `variable "TAG" { default = "dev" }` is a variable, and `"bake-web:${TAG}"` uses it.
## 3
Put `args` into a target called `_common`, and add `inherits = ["_common"]` to the others. A variable in the shell wins: `TAG=2.0 docker buildx bake`.
