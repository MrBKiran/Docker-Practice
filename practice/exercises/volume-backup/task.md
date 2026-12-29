A volume isn't a folder you can open directly, so you back it up through a container. The volume `shop-data` holds a few files.

1. Pack everything in `shop-data` into `backup.tar.gz` in this folder, with a throwaway container that mounts both the volume and this folder.
2. Restore that file into a new volume called `shop-data-copy`.

**Done when** `backup.tar.gz` is here and both volumes hold the same files.

Docs: [Back up, restore, or migrate data volumes](https://docs.docker.com/engine/storage/volumes/#back-up-restore-or-migrate-data-volumes)
