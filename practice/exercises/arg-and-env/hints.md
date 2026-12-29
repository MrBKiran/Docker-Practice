## 1
`ARG NAME=default` declares a build argument with a default. It has to come after `FROM` if you want to use it in that stage.
## 2
`ENV APP_VERSION=$APP_VERSION` copies the build argument into a variable that stays.
## 3
`docker build --build-arg APP_VERSION=2.0 -t versioned:2.0 .` passes the value.
