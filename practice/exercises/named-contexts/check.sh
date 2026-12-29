want "the Dockerfile takes brand.txt from the context shared" "COPY --from=shared brand.txt ." has "$(dockerfile app/Dockerfile)" 'COPY.*--from=shared'
want "branded:1.0 greets with the brand" "docker build --build-context shared=shared -t branded:1.0 app" eq "$(docker run --rm branded:1.0 2>/dev/null)" "Welcome to Lamp & Co."
want "branded:1.0 has no test files" "Build it without --target." not docker run --rm branded:1.0 test -e test.sh
want "branded:test stops at the stage test" "Add --target test and use the tag branded:test." docker run --rm branded:test test -e test.sh
