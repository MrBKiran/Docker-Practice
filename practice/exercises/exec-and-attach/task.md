A container called `vault` is running in the background. There is a note inside it.

1. Open a shell inside `vault` and look around in the folder `/vault`. Find the secret word in the note and write it into `answer.txt` on your side.
2. While you're in there, create an empty file `/vault/visited`.
3. Leave the shell. Check that `vault` is still running.

**Done when** you have the word, your file is in the container, and `vault` still runs.

Docs: [docker container exec](https://docs.docker.com/reference/cli/docker/container/exec/), [Foreground and background](https://docs.docker.com/engine/containers/run/)
