want "answer.txt has the Alpine version" "Write just the version number, for example 3.99.0, into answer.txt." \
  eq "$(answer)" "$(docker run --rm alpine:3.25 cat /etc/alpine-release)"
want "report.txt was made by Python 3.14" "Run report.py in python:3.14-alpine and save its output with > report.txt" \
  file_has report.txt 'Python 3\.14'
want "the report is complete" "report.txt should end with the total of the three days." file_has report.txt 'Total: 358'
