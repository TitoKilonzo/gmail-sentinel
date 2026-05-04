require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const logger = require("./logger");
const { shouldAlert } = require("./notify");
const { runCycle, state } = require("./sentinel");

const app = express();
app.use(cors());
app.use(express.json());

const RESULTS_PATH = path.join(__dirname, "../logs/triage_results.json");
const LOG_PATH = path.join(__dirname, "../logs/sentinel.log");
const ENV_PATH = path.join(__dirname, "../.env");

let systemStatus = "running";

function safeReadJson(filePath) {
  try {
    if (!fs.existsSync(filePath)) return [];
    return JSON.parse(fs.readFileSync(filePath, "utf-8") || "[]");
  } catch (err) {
    logger.error(`API read JSON error: ${err.message}`);
    return [];
  }
}

function parseEnvFile() {
  if (!fs.existsSync(ENV_PATH)) return {};
  return fs.readFileSync(ENV_PATH, "utf-8").split(/\r?\n/).reduce((map, line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return map;
    const [key, ...rest] = trimmed.split("=");
    map[key] = rest.join("=");
    return map;
  }, {});
}

function writeEnvFile(updates) {
  const lines = fs.existsSync(ENV_PATH)
    ? fs.readFileSync(ENV_PATH, "utf-8").split(/\r?\n/)
    : [];

  const keys = Object.keys(updates);
  const output = lines.map((line) => {
    const [key] = line.split("=");
    if (keys.includes(key)) {
      return `${key}=${updates[key]}`;
    }
    return line;
  });

  const existing = Object.fromEntries(lines
    .filter(line => line.includes("=") && !line.trim().startsWith("#"))
    .map(line => {
      const [key, ...rest] = line.split("=");
      return [key, rest.join("=")];
    }));

  keys.forEach((key) => {
    if (!Object.prototype.hasOwnProperty.call(existing, key)) {
      output.push(`${key}=${updates[key]}`);
    }
  });

  fs.writeFileSync(ENV_PATH, output.filter(Boolean).join("\n") + "\n");
}

function getEmailStats(results) {
  const counts = { total: 0, critical: 0, high: 0, medium: 0, low: 0, alerts: 0 };
  results.forEach(item => {
    counts.total += 1;
    const urgency = item.urgency?.toLowerCase();
    if (urgency && counts[urgency] !== undefined) counts[urgency] += 1;
    if (shouldAlert(item.urgency)) counts.alerts += 1;
  });
  return counts;
}

function getAlerts(results) {
  return results
    .filter(item => shouldAlert(item.urgency))
    .map(item => ({
      id: `${item.timestamp}-${item.subject?.slice(0, 24)}`,
      timestamp: item.timestamp,
      subject: item.subject,
      sender: item.sender,
      urgency: item.urgency,
      alertSent: true,
      deliveryStatus: "Delivered",
      messagePreview: item.summary,
    }));
}

function getLogTail(lines = 80) {
  if (!fs.existsSync(LOG_PATH)) return [];
  const content = fs.readFileSync(LOG_PATH, "utf-8");
  return content.trim().split(/\r?\n/).slice(-lines);
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", api: "Gmail Sentinel API", uptime: process.uptime() });
});

app.get("/api/emails", (req, res) => {
  const results = safeReadJson(RESULTS_PATH);
  const search = (req.query.search || "").toLowerCase();
  const priority = (req.query.priority || "").toUpperCase();
  const fromDate = req.query.fromDate ? new Date(req.query.fromDate) : null;
  const toDate = req.query.toDate ? new Date(req.query.toDate) : null;

  const filtered = results.filter(item => {
    const matchesSearch = search
      ? [item.subject, item.sender, item.summary, item.category].some(value =>
          String(value || "").toLowerCase().includes(search)
        )
      : true;
    const matchesPriority = priority ? item.urgency === priority : true;
    const timestamp = new Date(item.timestamp);
    const matchesFrom = fromDate ? timestamp >= fromDate : true;
    const matchesTo = toDate ? timestamp <= toDate : true;
    return matchesSearch && matchesPriority && matchesFrom && matchesTo;
  });

  res.json({ results: filtered });
});

app.get("/api/stats", (req, res) => {
  const results = safeReadJson(RESULTS_PATH);
  const counts = getEmailStats(results);
  const settings = parseEnvFile();
  const status = state.isRunning ? "processing" : systemStatus;
  res.json({ status, lastScan: results[0]?.timestamp || null, counts, settings });
});

app.get("/api/alerts", (req, res) => {
  const results = safeReadJson(RESULTS_PATH);
  const alerts = getAlerts(results);
  res.json({ alerts });
});

app.get("/api/logs", (req, res) => {
  const lines = parseInt(req.query.lines, 10) || 100;
  res.json({ logs: getLogTail(lines) });
});

app.get("/api/settings", (req, res) => {
  const config = parseEnvFile();
  res.json({ settings: {
    CHECK_INTERVAL: config.CHECK_INTERVAL || process.env.CHECK_INTERVAL || "*/15 * * * *",
    ALERT_THRESHOLD: config.ALERT_THRESHOLD || process.env.ALERT_THRESHOLD || "HIGH",
    MAX_EMAILS_PER_CYCLE: config.MAX_EMAILS_PER_CYCLE || process.env.MAX_EMAILS_PER_CYCLE || "20",
    GMAIL_API: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    GEMINI_API: Boolean(process.env.GEMINI_API_KEY),
    AT_API: Boolean(process.env.AT_API_KEY && process.env.AT_USERNAME),
    GEMINI_MODEL: config.GEMINI_MODEL || process.env.GEMINI_MODEL || "gemini-1.5-mini",
  } });
});

app.post("/api/actions/scan-now", async (req, res) => {
  if (state.isRunning) {
    return res.status(409).json({ error: "A scan is already in progress." });
  }

  try {
    const result = await runCycle();
    res.json({ action: "scan-now", status: result.status, processed: result.processed || 0, message: result.message || null });
  } catch (err) {
    logger.error(`API scan-now error: ${err.message}`);
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/export", (req, res) => {
  if (!fs.existsSync(RESULTS_PATH)) {
    return res.status(404).json({ error: "No triage results found." });
  }
  res.download(RESULTS_PATH, "triage_results.json");
});

app.post("/api/settings", (req, res) => {
  const payload = req.body || {};
  const allowed = ["CHECK_INTERVAL", "ALERT_THRESHOLD", "MAX_EMAILS_PER_CYCLE"];
  const updates = {};
  allowed.forEach(key => {
    if (payload[key] !== undefined) {
      updates[key] = String(payload[key]);
    }
  });

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: "No valid settings provided." });
  }

  try {
    writeEnvFile(updates);
    logger.info(`API updated settings: ${Object.keys(updates).join(", ")}`);
    res.json({ updated: updates });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function startApiServer(port = process.env.DASHBOARD_PORT || 4000) {
  app.listen(port, () => {
    logger.info(`🌐 Dashboard API server listening on http://localhost:${port}`);
  });
}

module.exports = { startApiServer, app };
