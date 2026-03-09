/**
 * notify.js — Send SMS alerts via Africa's Talking REST API
 * Uses pure HTTP (axios) — no native modules, no node-gyp, works on Node v25+
 */

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const axios = require("axios");
const logger = require("./logger");

const YOUR_PHONE = process.env.YOUR_PHONE || "+254799713796";
const AT_LIVE_URL    = "https://api.africastalking.com/version1/messaging";
const AT_SANDBOX_URL = "https://api.sandbox.africastalking.com/version1/messaging";

const URGENCY_EMOJI = {
  CRITICAL: "🔴🚨",
  HIGH:     "🟠⚡",
  MEDIUM:   "🟡📋",
  LOW:      "🟢📬",
};

async function atSendSMS(message) {
  const username  = process.env.AT_USERNAME;
  const apiKey    = process.env.AT_API_KEY;
  const isSandbox = username === "sandbox";
  const url = isSandbox ? AT_SANDBOX_URL : AT_LIVE_URL;

  const body = new URLSearchParams();
  body.append("username", username);
  body.append("to", YOUR_PHONE);
  body.append("message", message);

  const response = await axios.post(url, body.toString(), {
    headers: {
      "Accept":       "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
      "apiKey":       apiKey,
    },
    timeout: 15000,
  });

  return response.data;
}

async function sendSMSAlert(triage) {
  const emoji    = URGENCY_EMOJI[triage.urgency] || "📧";
  const deadline = triage.deadline ? `\nDeadline: ${triage.deadline}` : "";

  const message = `${emoji} MAILSENTINEL ALERT
Priority: ${triage.urgency}
From: ${triage.sender_name}
Re: ${triage.subject}

${triage.action_required}${deadline}

Check Gmail now. — SynthLink AI`;

  try {
    const data      = await atSendSMS(message);
    const recipient = data?.SMSMessageData?.Recipients?.[0];
    if (recipient?.status === "Success" || recipient?.statusCode === 101) {
      logger.info(`✅ SMS sent to ${YOUR_PHONE} — "${triage.subject}"`);
    } else {
      logger.info(`📤 SMS dispatched — ${JSON.stringify(recipient)}`);
    }
    return true;
  } catch (err) {
    logger.error(`❌ SMS failed: ${err.response?.data?.message || err.message}`);
    return false;
  }
}

async function sendDailySummary(triageResults) {
  const critical = triageResults.filter(t => t.urgency === "CRITICAL").length;
  const high     = triageResults.filter(t => t.urgency === "HIGH").length;
  const medium   = triageResults.filter(t => t.urgency === "MEDIUM").length;
  const low      = triageResults.filter(t => t.urgency === "LOW").length;

  const message = `📊 MAILSENTINEL DAILY REPORT
Triaged today: ${triageResults.length}
🔴 Critical: ${critical}
🟠 High:     ${high}
🟡 Medium:   ${medium}
🟢 Low:      ${low}
— SynthLink Technologies AI`;

  try {
    await atSendSMS(message);
    logger.info("📊 Daily summary SMS sent.");
  } catch (err) {
    logger.error(`Daily summary SMS failed: ${err.message}`);
  }
}

function shouldAlert(urgency) {
  const threshold = process.env.ALERT_THRESHOLD || "HIGH";
  const levels    = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
  return levels.indexOf(urgency) >= levels.indexOf(threshold);
}

module.exports = { sendSMSAlert, sendDailySummary, shouldAlert };
