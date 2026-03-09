/**
 * gmail.js — Fetch and parse unread emails from Gmail API
 */

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const { google } = require("googleapis");
const fs = require("fs");
const path = require("path");
const { oAuth2Client, TOKEN_PATH } = require("./auth");
const logger = require("./logger");

const PROCESSED_PATH = path.join(__dirname, "../processed_ids.json");

function getAuthClient() {
  if (!fs.existsSync(TOKEN_PATH)) {
    throw new Error("No token.json found. Run: node src/auth.js first.");
  }
  const token = JSON.parse(fs.readFileSync(TOKEN_PATH));
  oAuth2Client.setCredentials(token);

  // Auto-refresh token when expired
  oAuth2Client.on("tokens", (tokens) => {
    const current = JSON.parse(fs.readFileSync(TOKEN_PATH));
    const updated = { ...current, ...tokens };
    fs.writeFileSync(TOKEN_PATH, JSON.stringify(updated, null, 2));
    logger.info("🔄 OAuth token refreshed and saved.");
  });

  return oAuth2Client;
}

function getProcessedIds() {
  if (!fs.existsSync(PROCESSED_PATH)) return new Set();
  try {
    return new Set(JSON.parse(fs.readFileSync(PROCESSED_PATH)));
  } catch {
    return new Set();
  }
}

function saveProcessedId(id) {
  const ids = getProcessedIds();
  ids.add(id);
  // Keep only last 500 IDs to avoid file bloat
  const trimmed = [...ids].slice(-500);
  fs.writeFileSync(PROCESSED_PATH, JSON.stringify(trimmed, null, 2));
}

function decodeBase64(data) {
  return Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf-8");
}

function extractBody(payload) {
  if (!payload) return "";

  // Direct body
  if (payload.body?.data) {
    return decodeBase64(payload.body.data);
  }

  // Multipart — prefer plain text
  if (payload.parts) {
    for (const part of payload.parts) {
      if (part.mimeType === "text/plain" && part.body?.data) {
        return decodeBase64(part.body.data);
      }
    }
    // Fallback to HTML
    for (const part of payload.parts) {
      if (part.mimeType === "text/html" && part.body?.data) {
        const html = decodeBase64(part.body.data);
        return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      }
      // Nested multipart
      if (part.parts) {
        const nested = extractBody(part);
        if (nested) return nested;
      }
    }
  }
  return "";
}

function getHeader(headers, name) {
  return headers?.find(h => h.name.toLowerCase() === name.toLowerCase())?.value || "";
}

async function fetchUnreadEmails(maxResults = parseInt(process.env.MAX_EMAILS_PER_CYCLE) || 20) {
  const auth = getAuthClient();
  const gmail = google.gmail({ version: "v1", auth });
  const processedIds = getProcessedIds();

  // Fetch unread emails
  const listRes = await gmail.users.messages.list({
    userId: "me",
    q: "is:unread in:inbox",
    maxResults,
  });

  const messages = listRes.data.messages || [];
  if (messages.length === 0) {
    logger.info("📭 No unread emails found.");
    return [];
  }

  const emails = [];

  for (const msg of messages) {
    if (processedIds.has(msg.id)) continue; // Skip already processed

    try {
      const full = await gmail.users.messages.get({
        userId: "me",
        id: msg.id,
        format: "full",
      });

      const headers = full.data.payload?.headers || [];
      const body = extractBody(full.data.payload);
      const snippet = full.data.snippet || "";

      const email = {
        id: msg.id,
        threadId: full.data.threadId,
        from: getHeader(headers, "from"),
        to: getHeader(headers, "to"),
        subject: getHeader(headers, "subject"),
        date: getHeader(headers, "date"),
        body: body.slice(0, 3000), // Cap at 3000 chars for AI
        snippet,
        labelIds: full.data.labelIds || [],
      };

      emails.push(email);
      saveProcessedId(msg.id);
    } catch (err) {
      logger.error(`Failed to fetch email ${msg.id}: ${err.message}`);
    }
  }

  logger.info(`📬 Fetched ${emails.length} new unread email(s).`);
  return emails;
}

async function markAsRead(messageId) {
  try {
    const auth = getAuthClient();
    const gmail = google.gmail({ version: "v1", auth });
    await gmail.users.messages.modify({
      userId: "me",
      id: messageId,
      requestBody: { removeLabelIds: ["UNREAD"] },
    });
  } catch (err) {
    logger.warn(`Could not mark email ${messageId} as read: ${err.message}`);
  }
}

async function addLabel(messageId, labelName) {
  try {
    const auth = getAuthClient();
    const gmail = google.gmail({ version: "v1", auth });

    // Get or create the label
    const labelsRes = await gmail.users.labels.list({ userId: "me" });
    let label = labelsRes.data.labels?.find(l => l.name === labelName);

    if (!label) {
      const created = await gmail.users.labels.create({
        userId: "me",
        requestBody: {
          name: labelName,
          labelListVisibility: "labelShow",
          messageListVisibility: "show",
        },
      });
      label = created.data;
    }

    await gmail.users.messages.modify({
      userId: "me",
      id: messageId,
      requestBody: { addLabelIds: [label.id] },
    });
  } catch (err) {
    logger.warn(`Could not add label to email ${messageId}: ${err.message}`);
  }
}

module.exports = { fetchUnreadEmails, markAsRead, addLabel };
