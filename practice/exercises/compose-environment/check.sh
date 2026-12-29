port() { jq -r '.services.web.ports[0].published'; }
want ".env sets the port and the name" "Two lines: WEB_PORT=8085 and WEB_NAME=team-blue" eq "$(grep -cE '^(WEB_PORT=8085|WEB_NAME=team-blue)[[:space:]]*$' .env 2>/dev/null)" 2
want "compose.yaml is valid" "docker compose config says what is wrong." docker compose config -q
want "another port works too" "Use \${WEB_PORT:-8080} in ports." eq "$(WEB_PORT=9999 docker compose config --format json 2>/dev/null | port)" 9999
want "without a port it is 8080" "Put :-8080 behind the name, inside the braces." eq "$(WEB_NAME=x docker compose --env-file /dev/null config --format json 2>/dev/null | port)" 8080
want "without a name Compose stops" "Use \${WEB_NAME:?a message}." not docker compose --env-file /dev/null config -q
want "http://localhost:8085 shows Name: team-blue" "docker compose up -d" page http://localhost:8085 '^Name: team-blue'
