# Configuring with environment variables

```bash
docker run -d --name greeter-1 -p 8080:8000 -e GREETING="Welcome aboard" -e COLOR=teal greeter:1.0
```

``` file=greeter.env
GREETING=Good evening
COLOR=purple
```

```bash
docker run -d --name greeter-2 -p 8081:8000 --env-file greeter.env greeter:1.0
sleep 1
curl -s localhost:8080 localhost:8081
```

**What to take away:** build once and configure when you run. Don't pass passwords this way in a real project, because anyone who can run `docker inspect` can read them. The lesson on Compose secrets shows a better way.
