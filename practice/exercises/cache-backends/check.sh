R=http://localhost:5000/v2/slow-app
# When the step really runs, its own output is in the log: "#9 0.160 slow step".
no_slow_step() { grep -q "exporting" second-build.txt && ! grep -qE "^#[0-9]+ [0-9.]+ slow step" second-build.txt; }
want "the image is in the registry" "Add --push and the tag localhost:5000/slow-app:1.0" page $R/tags/list '"1\.0"'
want "the cache is in the registry" "--cache-to type=registry,ref=localhost:5000/slow-app:buildcache,mode=max" page $R/tags/list '"buildcache"'
want "second-build.txt shows that the cache was fetched" "Use --cache-from type=registry,ref=localhost:5000/slow-app:buildcache" file_has second-build.txt 'importing cache manifest from localhost:5000/slow-app:buildcache'
want "the second build has your new footer" "Change footer.txt before the second build, and keep the tag localhost:5000/slow-app:1.0." differ "$(docker run --rm --pull never localhost:5000/slow-app:1.0 cat /footer.txt 2>/dev/null || echo Made on Monday.)" "Made on Monday."
want "the slow step came from the cache" "The slow step is in the first stage, and the cache only holds that stage with mode=max in --cache-to. Do step 1 again with it, then steps 2 to 4 with another footer." no_slow_step
