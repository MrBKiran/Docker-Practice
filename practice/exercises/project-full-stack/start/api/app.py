import os
from pathlib import Path

import psycopg
from flask import Flask, jsonify, request

app = Flask(__name__)
password = Path(os.environ["DB_PASSWORD_FILE"]).read_text().strip()


def db():
    return psycopg.connect(
        host=os.environ["DB_HOST"], user="postgres", password=password, connect_timeout=3
    )


@app.get("/health")
def health():
    with db() as conn:
        conn.execute("SELECT 1")
    return "ok\n"


@app.get("/api/notes")
def notes():
    with db() as conn:
        rows = conn.execute("SELECT text FROM notes ORDER BY id").fetchall()
    return jsonify([text for (text,) in rows])


@app.post("/api/notes")
def add():
    with db() as conn:
        conn.execute("INSERT INTO notes (text) VALUES (%s)", [request.get_data(as_text=True)])
    return "saved\n", 201


with db() as conn:
    conn.execute("CREATE TABLE IF NOT EXISTS notes (id SERIAL PRIMARY KEY, text TEXT)")

app.run(host="0.0.0.0", port=8000)
