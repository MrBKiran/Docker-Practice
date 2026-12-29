R=http://localhost:5000/v2/slow-app
raw() { docker buildx imagetools inspect --raw localhost:5000/slow-app:buildcache 2>/dev/null; }
step() { grep -m1 -oE '^#[0-9]+ \[.*RUN echo "slow step"' second-build.txt 2>/dev/null | cut -d' ' -f1; }
want "the image is in the registry" "Add --push and the tag localhost:5000/slow-app:1.0" page $R/tags/list '"1\.0"'
want "the cache is in the registry" "--cache-to type=registry,ref=localhost:5000/slow-app:buildcache,mode=max" page $R/tags/list '"buildcache"'
want "it holds the layers of all stages" "Add mode=max to --cache-to." atleast "$(raw | jq '[.manifests[]?, .layers[]?] | length' 2>/dev/null | grep . || echo 0)" 4
want "second-build.txt shows that the cache was fetched" "Use --cache-from type=registry,ref=localhost:5000/slow-app:buildcache" file_has second-build.txt 'importing cache manifest from localhost:5000/slow-app:buildcache'
want "the slow step came from the cache" "Empty your build cache, then build with --cache-from and save the output again." grep -q "^$(step) CACHED" second-build.txt
