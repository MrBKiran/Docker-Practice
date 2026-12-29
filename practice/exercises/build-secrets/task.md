The build needs a token to fetch something private. Right now it's a build argument, and that leaks.

1. Build the image as it is and find the token in its history:
   `docker build --build-arg TOKEN=blue-heron-7 -t leaky:1.0 .`
   `docker history --no-trunc leaky:1.0`
2. Put the token into a file called `token.txt`.
3. Change the `Dockerfile` so that `fetch.sh` gets the token from a secret with the id `token`. The script reads the variable `TOKEN`. Leave the script as it is.
4. Build that as `sealed:1.0`.

**Done when** `sealed:1.0` holds `/app/private.txt`, and the token can't be found anywhere in the image.

Docs: [Build secrets](https://docs.docker.com/build/building/secrets/)
