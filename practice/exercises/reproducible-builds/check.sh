twice() {
  local t; t=$(mktemp -d)
  sh ./build.sh "$t/a.tar" && sleep 1 && sh ./build.sh "$t/b.tar" || return 1
  one=$(sh ./digest.sh "$t/a.tar"); two=$(sh ./digest.sh "$t/b.tar")
}
one=a two=b
want "the Dockerfile doesn't use the current time" "date without a fixed moment gives another result each time. Use \$SOURCE_DATE_EPOCH." has "$(dockerfile)" 'RUN.*SOURCE_DATE_EPOCH'
want "build.sh still builds without the cache" "Keep --no-cache, or the second build proves nothing." file_has build.sh '--no-cache'
want "build.sh works" "Run ./build.sh test.tar yourself to see the error." twice
want "two builds give the same digest" "I got $one and then $two. Think of the times in the layers, and of the provenance." eq "$one" "$two"
