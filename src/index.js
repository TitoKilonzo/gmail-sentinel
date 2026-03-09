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
const { fetchUnreadEmails, addLabel } = require("./gmail");
const { triageMultiple } = require("./triage");
const { sendSMSAlert, sendDailySummary, shouldAlert } = require("./notify");
const fs = require("fs");
const path = require("path");

// Stats tracking
let sessionStats = { total: 0, critical: 0, high: 0, medium: 0, low: 0, alerts: 0 };
const RESULTS_PATH = path.join(__dirname, "../logs/triage_results.json");

function saveResult(triage) {
  let existing = [];
  try {
    if (fs.existsSync(RESULTS_PATH)) {
      existing = JSON.parse(fs.readFileSync(RESULTS_PATH));
    }
  } catch {}

  existing.unshift({
    timestamp: new Date().toISOString(),
    subject: triage.subject,
    sender: triage.sender_name,
    urgency: triage.urgency,
    category: triage.category,
    action: triage.action_required,
    deadline: triage.deadline,
    summary: triage.summary,
  });

  // Keep last 200 results
  fs.writeFileSync(RESULTS_PATH, JSON.stringify(existing.slice(0, 200), null, 2));
}

async function runCycle() {
  logger.info("🔄 Starting triage cycle...");

  try {
    // 1. Fetch unread emails
    const emails = await fetchUnreadEmails();

    if (emails.length === 0) {
      logger.info("✅ Inbox clear — no new emails to process.");
      return;
    }

    // 2. Triage with Claude AI
    const triageResults = await triageMultiple(emails);

    // 3. Process each result
    for (const triage of triageResults) {
      // Update stats
      sessionStats.total++;
      sessionStats[triage.urgency.toLowerCase()]++;

      // Save to log
      saveResult(triage);

      // Add Gmail label based on urgency
      const labelName = `Sentinel/${triage.urgency}`;
      await addLabel(triage.emailId, labelName);

      // Log the result
      const deadlineStr = triage.deadline ? ` | ⏰ ${triage.deadline}` : "";
      logger.info(`  [${triage.urgency}] "${triage.subject}" from ${triage.sender_name}${deadlineStr}`);

      // 4. Send SMS alert if above threshold
      if (shouldAlert(triage.urgency)) {
        await sendSMSAlert(triage);
        sessionStats.alerts++;
      }
    }

    logger.info(`✅ Cycle complete — ${triageResults.length} email(s) processed.`);
    logger.info(`   Session totals: 🔴${sessionStats.critical} 🟠${sessionStats.high} 🟡${sessionStats.medium} 🟢${sessionStats.low} | 📱${sessionStats.alerts} alerts sent`);

  } catch (err) {
    logger.error(`❌ Cycle error: ${err.message}`);
    if (err.message.includes("token")) {
      logger.error("   Run 'node src/auth.js' to re-authorize Gmail access.");
    }
  }
}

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
logger.info(`   Schedule: ${process.env.CHECK_INTERVAL || "*/15 * * * *"}`);

// ── Run immediately on startup ────────────────────────────────
runCycle();

// ── Schedule recurring runs ───────────────────────────────────
const schedule = process.env.CHECK_INTERVAL || "*/15 * * * *";
cron.schedule(schedule, runCycle);

// ── Daily summary at 8 PM EAT ────────────────────────────────
cron.schedule("0 17 * * *", async () => {
  logger.info("📊 Sending daily summary...");
  try {
    const existing = JSON.parse(fs.readFileSync(RESULTS_PATH) || "[]");
    const today = new Date().toDateString();
    const todayResults = existing.filter(r => new Date(r.timestamp).toDateString() === today);
    if (todayResults.length > 0) {
      await sendDailySummary(todayResults);
    }
  } catch (err) {
    logger.error("Daily summary error: " + err.message);
  }
}, { timezone: "Africa/Nairobi" });

logger.info("✅ Scheduler active. Watching your inbox 👁");

// Graceful shutdown
process.on("SIGINT", () => {
  logger.info("\n👋 Gmail Sentinel stopped. Goodbye!");
  logger.info(`   Final session stats: ${sessionStats.total} emails | ${sessionStats.alerts} alerts sent.`);
  process.exit(0);
});
