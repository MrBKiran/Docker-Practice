The image `greeter:1.0` is on your machine. It shows a web page on port 8000, and it reads its settings from environment variables, so one image can behave in different ways.

| variable | meaning | if you leave it out |
|---|---|---|
| `GREETING` | the text on the page | `Hello` |
| `COLOR` | the color of the text | `black` |

1. Start `greeter-1` on port 8080 with the greeting `Welcome aboard` and the color `teal`, set on the command line.
2. Start `greeter-2` on port 8081. Put its settings in a file called `greeter.env`, with the greeting `Good evening` and the color `purple`, and pass the file.

**Done when** both pages show their own text and color.

Docs: [docker container run, environment variables](https://docs.docker.com/reference/cli/docker/container/run/#env)
