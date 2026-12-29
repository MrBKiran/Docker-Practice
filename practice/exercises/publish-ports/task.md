A web server in a container has its own network, so nobody outside can reach it until you publish a port.

1. Start `nginx:alpine` in the background as `site`, so that port 8080 on your machine leads to port 80 in the container.
2. Start `traefik/whoami` in the background as `whoami`, also listening on port 80, and publish it on port 8081.
3. Open both with `curl localhost:8080` and `curl localhost:8081`, or in the browser. In Codespaces, open the **Ports** tab and click the globe.

**Done when** both answer at the same time.

Docs: [Publishing ports](https://docs.docker.com/get-started/docker-concepts/running-containers/publishing-ports/)
