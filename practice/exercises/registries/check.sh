want "my-registry is running" "docker run -d --name my-registry -p 5000:5000 registry:3" running my-registry
want "the registry answers on port 5000" "Publish port 5000 of the container on port 5000." page http://localhost:5000/v2/
want "the registry holds team/web:1.0" "Tag the image as localhost:5000/team/web:1.0, then docker push that name." page http://localhost:5000/v2/team/web/tags/list '"1\.0"'
want "the image is back on your machine" "docker pull localhost:5000/team/web:1.0" image localhost:5000/team/web:1.0
