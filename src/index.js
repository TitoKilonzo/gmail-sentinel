/**
 * index.js — Gmail Sentinel Main Scheduler
 * 
 * SynthLink Technologies — Inbox Automation
 * Author: Tito Kilonzo
 * 
 * Run: npm start
 */

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const cron = require("node-cron");
const logger = require("./logger");
const { startApiServer } = require("./api");
const { runCycle, sendDailySummaryIfToday } = require("./sentinel");

const schedule = process.env.CHECK_INTERVAL || "*/15 * * * *";

// ── Startup Banner ────────────────────────────────────────────
console.log(`
╔══════════════════════════════════════════════════╗
║         📬  Gmail Sentinel AI  📬                ║
║                                                  ║
║   Monitoring: titokilonzo3@gmail.com             ║
║   Alerts to:  +254799713796                      ║
║   Threshold:  ${(process.env.ALERT_THRESHOLD || "HIGH").padEnd(6)} urgency & above         ║
║   Schedule:   Every 15 minutes                   ║
║                                                  ║
║   SynthLink Technologies — Nairobi, Kenya        ║
╚══════════════════════════════════════════════════╝
`);

logger.info("🚀 Gmail Sentinel started.");
logger.info(`   Alert threshold: ${process.env.ALERT_THRESHOLD || "HIGH"}`);
logger.info(`   Schedule: ${schedule}`);

// ── Run immediately on startup ────────────────────────────────
runCycle();

// ── Schedule recurring runs ───────────────────────────────────
cron.schedule(schedule, runCycle);

// ── Daily summary at 8 PM EAT ────────────────────────────────
cron.schedule("0 17 * * *", async () => {
  logger.info("📊 Sending daily summary...");
  await sendDailySummaryIfToday();
}, { timezone: "Africa/Nairobi" });

logger.info("✅ Scheduler active. Watching your inbox 👁");
startApiServer();

process.on("SIGINT", () => {
  logger.info("\n👋 Gmail Sentinel stopped. Goodbye!");
  process.exit(0);
});
