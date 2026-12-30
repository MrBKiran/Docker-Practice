Time to put the image lessons together. `shop-front` is a real little Node app that has never seen Docker. Package it the way you'd want it in production, and call the image `shop-front:1.0`.

The app starts with `node server.js`, listens on port 3000, and shows its version from the environment variable `APP_VERSION`.

Your image has to:

- start from `node:24-alpine`
- install exactly what `package-lock.json` lists, without the packages for development (`npm ci --omit=dev`)
- not install again when only the code changed
- leave out `.env`, `test/` and your local `node_modules`
- take the version as a build argument called `APP_VERSION`. Build this one with `1.0`
- run as the user `node`, not as root
- stop within 5 seconds when it's asked to

Run it in the background as `shop-front`, on port 8080.

**Done when** `lab check` agrees. There's more than one good answer, and no step-by-step this time.

Docs: [Building best practices](https://docs.docker.com/build/building/best-practices/), [Shrink your image, with a Node.js example](https://docs.docker.com/learn/content/shrink-your-image-with-multi-stage-builds/)
