A volume lives outside the container, so it's still there when the container goes. Prove it with a real database.

1. Start `postgres:18-alpine` in the background as `notes-db`. Set `POSTGRES_PASSWORD=practice`, and mount a volume called `notes-data` at `/var/lib/postgresql`.
2. When it's ready, put something in it:
   `docker exec notes-db psql -U postgres -c "CREATE TABLE notes (text TEXT)"`
   `docker exec notes-db psql -U postgres -c "INSERT INTO notes VALUES ('still here')"`
3. Remove `notes-db` completely.
4. Start a new container, `notes-db-2`, with the same volume, and read the table again.

**Done when** `notes-db` is gone and `notes-db-2` still has your note.

Docs: [Volumes](https://docs.docker.com/engine/storage/volumes/)
