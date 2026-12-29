stamp() { docker run --rm "cache:$1" cat /stamp 2>/dev/null; }
msg() { docker run --rm "cache:$1" cat /message.txt 2>/dev/null; }
for n in 1 2 3 4 5; do want "cache:$n exists" "Follow the steps in order and give each build its own tag." image cache:$n; done
want "1 and 2: new message, new stamp" "Change message.txt between the two builds, with the Dockerfile as you found it." \
  eq "$([ "$(msg 1)" != "$(msg 2)" ] && [ "$(stamp 1)" != "$(stamp 2)" ] && echo yes)" yes
want "3 and 4: new message" "Change message.txt before you build cache:4." differ "$(msg 3)" "$(msg 4)"
want "3 and 4: same stamp" "The RUN line should stand above the COPY line. Then build cache:3 and cache:4 again." eq "$(stamp 3)" "$(stamp 4)"
want "4 and 5: same message, new stamp" "Build cache:5 with --no-cache and don't change any file." \
  eq "$([ "$(msg 4)" = "$(msg 5)" ] && [ "$(stamp 4)" != "$(stamp 5)" ] && echo yes)" yes
