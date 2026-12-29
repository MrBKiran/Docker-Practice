import redis
from flask import Flask

app = Flask(__name__)
cache = redis.Redis(host="cache", port=6379)


@app.get("/")
def home():
    return f"This page was opened {cache.incr('visits')} times.\n"
