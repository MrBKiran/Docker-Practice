want "big:1.0 exists" "Build the Dockerfile as you found it, to have something to compare with." image big:1.0
want "small:1.0 exists" "Change the Dockerfile, then docker build -t small:1.0 ." image small:1.0
want "small:1.0 is less than a tenth of big:1.0" "big:1.0 takes $(size_mb big:1.0) MB and small:1.0 takes $(size_mb small:1.0) MB. Which FROM line does the last stage use?" \
  atmost "$(($(size_mb small:1.0) * 10))" "$(size_mb big:1.0)"
want "small is running" "docker run -d --name small -p 8080:8000 small:1.0. If it stops with \"not found\", build with CGO_ENABLED=0." running small
want "http://localhost:8080 answers" "docker logs small" page http://localhost:8080 'Small and complete'
