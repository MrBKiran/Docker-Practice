Two images, `web` and `worker`, are built with long commands that nobody remembers. Put them into a file.

Write `docker-bake.hcl` so that:

- the variable `TAG` is `dev` when nobody sets it
- the target `web` builds the folder `web` as `bake-web:<TAG>`
- the target `worker` builds the folder `worker` as `bake-worker:<TAG>`
- both get the build argument `COMPANY` with the value `Lamp & Co.`, written only once
- `docker buildx bake` without a name builds both

Then build both with the tag `2.0`.

**Done when** `bake-web:2.0` and `bake-worker:2.0` exist and know their company.

Docs: [Introduction to Bake](https://docs.docker.com/build/bake/introduction/), [Targets](https://docs.docker.com/build/bake/targets/), [Inheritance](https://docs.docker.com/build/bake/inheritance/)
