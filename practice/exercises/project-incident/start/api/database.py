import os

import psycopg


def connect():
    return psycopg.connect(
        host=os.environ["DB_HOST"],
        user="postgres",
        password=os.environ["DB_PASSWORD"],
        connect_timeout=3,
    )
