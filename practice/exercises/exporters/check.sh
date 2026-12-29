want "out/greet runs on your machine" "docker build --target binary --output type=local,dest=out ." has "$(./out/greet 2>&1)" 'Built in a container'
want "out holds nothing else" "It holds: $(ls -A out 2>/dev/null | tr '\n' ' '). Start the stage from scratch." eq "$(ls -A out 2>/dev/null)" greet
want "image.tar is an image in the OCI format" "docker build --output type=oci,dest=image.tar ." has "$(tar -tf image.tar 2>/dev/null)" '^oci-layout$'
want "image.tar is the whole image" "Build it without --target." has "$(tar -xOf image.tar index.json 2>/dev/null)" 'manifest'
