import express from "express";

const app = express();
const started = Date.now();

app.get("/", (req, res) => {
  res.json({ hello: process.env.HELLO ?? "world", upForSeconds: Math.round((Date.now() - started) / 1000) });
});
app.get("/health", (req, res) => res.send("ok\n"));
app.get("/crash", () => process.exit(1));

app.listen(3000, () => console.log("Listening on port 3000"));
