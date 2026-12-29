CREATE TABLE orders (id SERIAL PRIMARY KEY, item TEXT, packed BOOLEAN DEFAULT false);
INSERT INTO orders (item) VALUES ('2 desk lamps'), ('1 floor lamp'), ('12 light bulbs');
