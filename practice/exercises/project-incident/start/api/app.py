from flask import Flask, jsonify

from database import connect

app = Flask(__name__)


@app.get("/health")
def health():
    with connect() as db:
        db.execute("SELECT 1")
    return "ok\n"


@app.get("/orders")
def orders():
    with connect() as db:
        rows = db.execute("SELECT id, item, packed FROM orders ORDER BY id").fetchall()
    return jsonify([{"id": i, "item": item, "packed": packed} for i, item, packed in rows])


app.run(host="0.0.0.0", port=8000)
