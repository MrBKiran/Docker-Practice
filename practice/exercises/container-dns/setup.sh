docker run -d --name api traefik/whoami
insp_started=$(docker inspect -f '{{.State.StartedAt}}' api)
echo "$insp_started" > .api-started
