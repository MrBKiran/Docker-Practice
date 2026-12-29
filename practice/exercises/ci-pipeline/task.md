A pipeline runs the same steps after every change, and stops before a bad image gets out. Write one as a script, so you can run it here. A registry runs at `localhost:5000`.

Write `ci.sh`. It takes a version, for example `./ci.sh 1.0`, and does this in order:

1. runs the build checks on the `Dockerfile`
2. runs the tests, by building the stage `test`
3. builds the image as `localhost:5000/calculator:<version>`
4. starts it and checks that `http://localhost:8080/add/2/3` answers `5`, then removes the container, also when something goes wrong
5. pushes the image

When a step fails, the script stops with an error and nothing is pushed.

**Done when** version `1.0` is in the registry, and a broken app doesn't get there.

Docs: [Continuous integration with Docker](https://docs.docker.com/build/ci/), [Test before push with GitHub Actions](https://docs.docker.com/build/ci/github-actions/test-before-push/)
