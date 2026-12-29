-- Pretend that this database is big and takes a while to load.
SELECT pg_sleep(5);
CREATE TABLE lamps (name TEXT);
INSERT INTO lamps VALUES ('desk'), ('floor'), ('wall');
