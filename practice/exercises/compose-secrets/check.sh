P=compose-secrets
want "db_password.txt holds the password" "Only the password: lamp-post-42" eq "$(answer db_password.txt)" lamp-post-42
want "compose.yaml doesn't hold it" "Take it out of environment and command." file_lacks compose.yaml 'lamp-post'
want "compose.yaml is valid" "docker compose config says what is wrong." docker compose config -q
want "db and report are running" "docker compose ps -a, then docker compose logs" eq "$(insp "$(svc $P db)" '{{.State.Running}}')$(insp "$(svc $P report)" '{{.State.Running}}')" truetrue
want "the password isn't in any container's settings" "docker inspect still shows it. Run docker compose up -d after your change." \
  lacks "$(docker inspect "$(svc $P db)" "$(svc $P report)" 2>/dev/null)" 'lamp-post'
want "db got the secret as a file" "Add secrets: [db_password] to db." docker compose exec -T db test -s /run/secrets/db_password
want "report logged in" "docker compose logs report. After a change of password, start again with docker compose down -v." has "$(docker logs "$(svc $P report)" 2>&1)" 'logged in'
want "the database really asks for the password" "A wrong password should be refused." not docker compose exec -T report sh -c 'PGPASSWORD=wrong psql -h db -U postgres -c "SELECT 1"'
