import os
from pathlib import Path

from flask import Flask, jsonify

app = Flask(__name__)
count_file = Path(os.environ.get("DATA_DIR", ".")) / "visits.txt"


@app.get("/")
def home():
    visits = int(count_file.read_text()) + 1 if count_file.exists() else 1
    count_file.write_text(str(visits))
    return jsonify(visits=visits, host=os.uname().nodename)


@app.get("/health")
def health():
    return "ok\n"
