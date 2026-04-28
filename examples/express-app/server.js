const express = require("express");
const { createGateKeeper } = require("../../core");

const app = express();
const gatekeeper = createGateKeeper({
  configPath: process.env.GATEKEEPER_CONFIG || "config/gatekeeper.config.json"
});

app.use(gatekeeper.initialize());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/admin", (req, res) => {
  res.json({ message: `hello admin ${req.user?.id || "unknown"}` });
});

app.get("/api/premium", (req, res) => {
  res.json({ message: `hello premium ${req.user?.id || "unknown"}` });
});

app.post("/api/orders", (req, res) => {
  res.json({
    accepted: true,
    user: req.user || null,
    payload: req.body
  });
});

app.get("/api/public", (_req, res) => {
  res.json({ message: "public endpoint" });
});

app.use((error, _req, res, _next) => {
  console.error("[ExampleApp]", error);
  res.status(500).json({ error: "Example app internal error" });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  console.log(`GateKeeper example app listening on port ${port}`);
});
