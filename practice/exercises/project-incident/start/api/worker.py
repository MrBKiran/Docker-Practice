import time

from database import connect

print("Loading the price list")
prices = bytearray(30_000_000)

print("Packing orders")
while True:
    with connect() as db:
        db.execute("UPDATE orders SET packed = true WHERE NOT packed")
    time.sleep(2)
