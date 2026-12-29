import express from "express";

const app = express();
const version = process.env.APP_VERSION ?? "unknown";

app.get("/", (req, res) => {
  res.send(`<h1>Shop front</h1><p>version ${version}</p>\n`);
});

app.get("/health", (req, res) => res.json({ ok: true }));

const server = app.listen(3000, () => console.log("Shop front on port 3000"));

process.on("SIGTERM", () => {
  console.log("Closing the shop");
  server.close(() => process.exit(0));
  server.closeIdleConnections();
});
