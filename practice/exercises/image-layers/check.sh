want "fat:1.0 exists" "Build the Dockerfile as you found it: docker build -t fat:1.0 ." image fat:1.0
want "slim:1.0 exists" "Change the Dockerfile, then docker build -t slim:1.0 ." image slim:1.0
want "slim:1.0 still holds the checksum" "The file /checksum.txt has to be there: docker run --rm slim:1.0" \
  has "$(docker run --rm slim:1.0 cat /checksum.txt 2>/dev/null)" 'download.bin'
want "it is more than 40 MB smaller" "fat:1.0 takes $(size_mb fat:1.0) MB and slim:1.0 takes $(size_mb slim:1.0) MB. docker history slim:1.0 shows which layer is big." \
  atleast "$(($(size_mb fat:1.0) - $(size_mb slim:1.0)))" 40
