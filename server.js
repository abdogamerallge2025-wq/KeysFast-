import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

// Never expose server config files
const BLOCKED_FILES = new Set(["/server.js", "/package.json", "/package-lock.json", "/metadata.json"]);
app.use((req, res, next) => {
  if (BLOCKED_FILES.has(req.path)) {
    return res.status(404).end();
  }
  next();
});

app.use(express.static(__dirname));

app.use((req, res) => {
  if (req.method === "GET" && !path.extname(req.path)) {
    return res.sendFile(path.join(__dirname, "index.html"));
  }
  res.status(404).end();
});

app.listen(PORT, HOST, () => {
  console.log(`Keys Fast running on http://${HOST}:${PORT}`);
});
