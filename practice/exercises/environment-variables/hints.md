## 1
`-e NAME=value` sets one variable. Put quotes around a value with a space in it: `-e GREETING="Welcome aboard"`.
## 2
In an env file, each line is `NAME=value`, without quotes. Pass it with `--env-file greeter.env`.
## 3
`docker exec greeter-1 env` shows what the container really got.
