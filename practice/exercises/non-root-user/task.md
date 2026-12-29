Unless you say otherwise, an app in a container runs as root. If somebody breaks into it, they're root in there too. Change this image so that it runs as an ordinary user and still works.

Change the `Dockerfile`:

- create a user called `app` with the number (UID) `10001`
- run the server as that user
- the app counts visits in `/data`, so that folder has to belong to `app`
- the code in `/app` stays with root, so that the app can't change itself

Build it as `careful:1.0`, and run it in the background as `careful` on port 8080, with a volume called `careful-data` at `/data`.

**Done when** the page counts visits and nothing runs as root.

Docs: [USER, best practices](https://docs.docker.com/build/building/best-practices/#user), [USER, reference](https://docs.docker.com/reference/dockerfile/#user)
