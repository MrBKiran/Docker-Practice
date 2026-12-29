`-p 8081:80` opens the port on every address of your machine, so others on your network can reach it too. The container `panel` is an admin page that is open like that right now.

1. Look at its address with `docker port panel`. `0.0.0.0` means every address.
2. Replace `panel` with one that only answers on your own machine: published on port 8081 of `127.0.0.1`. The image is `traefik/whoami`, and it should be on the network `office`.
3. Start `nginx:alpine` as `front-page` on the network `office`, open to everybody on port 8080.
4. From inside `front-page`, fetch `http://panel` and save the answer here as `panel.txt`. Think about which port you need between containers.

**Done when** the panel is hidden from the outside, and `front-page` can still reach it.

Docs: [Port publishing and mapping](https://docs.docker.com/engine/network/port-publishing/)
