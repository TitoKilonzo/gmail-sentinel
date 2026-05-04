require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const fs = require("fs");
const path = require("path");
const logger = require("./logger");
const { fetchUnreadEmails, addLabel } = require("./gmail");
const { triageMultiple } = require("./triage");
const { sendSMSAlert, sendDailySummary, shouldAlert } = require("./notify");

const RESULTS_PATH = path.join(__dirname, "../logs/triage_results.json");
const sessionStats = { total: 0, critical: 0, high: 0, medium: 0, low: 0, alerts: 0 };
const state = { isRunning: false };

function saveResult(triage) {
  let existing = [];
  try {
    if (fs.existsSync(RESULTS_PATH)) {
      existing = JSON.parse(fs.readFileSync(RESULTS_PATH));
    }
  } catch (err) {
    logger.warn(`Unable to read triage results: ${err.message}`);
  }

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

  fs.writeFileSync(RESULTS_PATH, JSON.stringify(existing.slice(0, 200), null, 2));
}

async function runCycle() {
  if (state.isRunning) {
    logger.info("⚠️ A scan is already in progress. Skipping overlapping request.");
    return { status: "skipped", message: "Scan already running" };
  }

  state.isRunning = true;
  logger.info("🔄 Starting triage cycle...");

  try {
    const emails = await fetchUnreadEmails();

    if (emails.length === 0) {
      logger.info("✅ Inbox clear — no new emails to process.");
      return { status: "empty", processed: 0 };
    }

    const triageResults = await triageMultiple(emails);

    for (const triage of triageResults) {
      sessionStats.total++;
      sessionStats[triage.urgency.toLowerCase()]++;

      saveResult(triage);

      const labelName = `Sentinel/${triage.urgency}`;
      await addLabel(triage.emailId, labelName);

      const deadlineStr = triage.deadline ? ` | ⏰ ${triage.deadline}` : "";
      logger.info(`  [${triage.urgency}] "${triage.subject}" from ${triage.sender_name}${deadlineStr}`);

      if (shouldAlert(triage.urgency)) {
        await sendSMSAlert(triage);
        sessionStats.alerts++;
      }
    }

    logger.info(`✅ Cycle complete — ${triageResults.length} email(s) processed.`);
    logger.info(`   Session totals: 🔴${sessionStats.critical} 🟠${sessionStats.high} 🟡${sessionStats.medium} 🟢${sessionStats.low} | 📱${sessionStats.alerts} alerts sent`);
    return { status: "completed", processed: triageResults.length };
  } catch (err) {
    logger.error(`❌ Cycle error: ${err.message}`);
    if (err.message.includes("token")) {
      logger.error("   Run 'node src/auth.js' to re-authorize Gmail access.");
    }
    return { status: "error", message: err.message };
  } finally {
    state.isRunning = false;
  }
}

async function sendDailySummaryIfToday() {
  try {
    const existing = fs.existsSync(RESULTS_PATH) ? JSON.parse(fs.readFileSync(RESULTS_PATH)) : [];
    const today = new Date().toDateString();
    const todayResults = existing.filter(r => new Date(r.timestamp).toDateString() === today);
    if (todayResults.length > 0) {
      await sendDailySummary(todayResults);
    }
  } catch (err) {
    logger.error("Daily summary error: " + err.message);
  }
}

module.exports = { runCycle, sessionStats, state, sendDailySummaryIfToday };
