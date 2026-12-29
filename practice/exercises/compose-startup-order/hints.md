## 1
A plain `depends_on` waits until the database's container has started, not until the database answers.
## 2
`pg_isready -U postgres` tells whether Postgres answers. The long form of `depends_on` takes `condition: service_healthy`.
## 3
During its first start, Postgres briefly answers on a private socket while it runs the scripts in `init/`. Ask over the network instead, the way `report` does: `pg_isready -h 127.0.0.1 -U postgres`.
