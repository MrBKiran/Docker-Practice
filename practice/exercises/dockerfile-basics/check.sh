want "there is a Dockerfile" "Create a file called Dockerfile in this folder." is_file Dockerfile
want "the image hello-page:1.0 exists" "docker build -t hello-page:1.0 ." image hello-page:1.0
want "server.py is in /app" "WORKDIR /app, then COPY server.py ." docker run --rm hello-page:1.0 test -f /app/server.py
want "the container hello-page is running" "docker run -d --name hello-page -p 8080:8000 hello-page:1.0. If it stopped, see docker logs hello-page." running hello-page
want "it runs from your image" "Start it from hello-page:1.0." eq "$(insp hello-page '{{.Config.Image}}')" hello-page:1.0
want "http://localhost:8080 answers" "The app listens on port 8000 in the container." page http://localhost:8080 'my first image'
