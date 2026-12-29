finds_bug() { # puts the bug back into a copy and expects the tests to fail
  local t; t=$(mktemp -d); cp -R . "$t/"; cp "$ROOT/exercises/testcontainers/start/basket.py" "$t/"
  (cd "$t" && ! sh run-tests.sh basket-tests:check >"$t/log" 2>&1) && grep -qE 'AssertionError' "$t/log" && ! grep -q 'Write this test' "$t/log"
}
want "the test uses a real Redis" "with RedisContainer(\"redis:8-alpine\") as ..." file_has test_basket.py 'RedisContainer\(.*redis:8-alpine'
want "the tests pass" "Run sh run-tests.sh to see what fails." sh run-tests.sh
want "they would notice the bug" "I put the old basket.py back in a copy, and the tests still passed. Add twice, then compare the count with the sum." finds_bug
docker image rm basket-tests:check >/dev/null 2>&1
