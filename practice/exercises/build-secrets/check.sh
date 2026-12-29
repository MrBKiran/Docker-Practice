want "leaky:1.0 shows the token" "Build it as you found it first, to see the problem." has "$(docker history --no-trunc leaky:1.0 2>/dev/null)" 'blue-heron-7'
want "the Dockerfile uses a secret" "RUN --mount=type=secret,id=token ..." has "$(dockerfile)" 'RUN.*--mount=type=secret,[^ ]*id=token'
want "the image sealed:1.0 has the private package" "docker build --secret id=token,src=token.txt -t sealed:1.0 ." has "$(docker run --rm sealed:1.0 cat /app/private.txt 2>/dev/null)" 'private package'
want "the token isn't in its history" "Take ARG TOKEN out of the Dockerfile." lacks "$(docker history --no-trunc sealed:1.0 2>/dev/null)" 'blue-heron-7'
want "the token isn't in its files or settings" "Don't copy token.txt into the image or write the token to a file." \
  not sh -c 'docker image inspect sealed:1.0 | grep -q blue-heron-7 || docker run --rm sealed:1.0 grep -rqs blue-heron-7 /app /root /tmp /etc /run'
