## 1
At the left edge of the file: `secrets:`, below it `db_password:`, below that `file: ./db_password.txt`. In each service: `secrets:` and `- db_password`.
## 2
In the command, `PGPASSWORD=$$(cat /run/secrets/db_password) psql ...` reads the file. Two dollar signs tell Compose to leave it for the shell in the container.
## 3
Postgres only sets the password when it starts with an empty volume. That's why step 5 has `down -v`.
