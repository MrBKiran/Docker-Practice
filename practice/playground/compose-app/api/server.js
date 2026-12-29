import { hostname } from "node:os";
import express from "express";
import { createClient } from "redis";

const redis = createClient({ url: process.env.REDIS_URL });
redis.on("error", (e) => console.error("Redis:", e.message));
await redis.connect();

const app = express();
app.get("/health", (req, res) => res.send("ok\n"));
app.get("/", async (req, res) => {
  res.json({ visits: await redis.incr("visits"), answeredBy: hostname() });
});

const server = app.listen(3000, () => console.log("Listening on port 3000"));
process.on("SIGTERM", () => server.close(() => process.exit(0)));
