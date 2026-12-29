want "report:slim exists" "Build the Dockerfile as you found it, to have something to compare with." image report:slim
want "report:alpine exists" "docker build -t report:alpine ." image report:alpine
want "the FROM line has the tag and a digest" "It should look like FROM python:3.14-alpine@sha256:..." has "$(dockerfile)" '^FROM +python:3\.14-alpine@sha256:[0-9a-f]{64}'
want "report:alpine runs on Alpine" "docker run --rm report:alpine" has "$(docker run --rm report:alpine 2>&1)" 'Python 3\.14.* on Alpine'
want "report:alpine is smaller" "It takes $(size_mb report:alpine) MB and report:slim takes $(size_mb report:slim) MB." atmost "$(size_mb report:alpine)" "$(($(size_mb report:slim) - 1))"
