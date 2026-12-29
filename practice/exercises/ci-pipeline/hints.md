## 1
`set -e` at the top of a script stops it at the first command that fails.
## 2
`docker build --check .` and `docker build --target test .` both end with an error when something is wrong.
## 3
`trap 'docker rm -f calculator-test' EXIT` runs its command whenever the script ends. After starting the container, give the app a moment: `curl --retry 10 --retry-all-errors --retry-delay 1 -fsS <address>`.
