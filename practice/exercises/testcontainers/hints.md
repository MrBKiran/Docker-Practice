## 1
`with RedisContainer("redis:8-alpine") as box:` starts the container and removes it at the end of the block. `box.get_client()` gives you a Redis client.
## 2
`basket = Basket(box.get_client())` is what you test: `add("lamp", 2)`, `add("lamp", 3)`, then `count("lamp")`.
## 3
The bug: `hset` replaces a number. Redis can also add to it, with `hincrby(key, field, amount)`.
