/**
 * triage.js — Analyze emails with Gemini AI
 */

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const axios = require("axios");
const logger = require("./logger");

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-1.5-mini";
const GEMINI_ENDPOINT = process.env.GEMINI_API_URL || `https://generativelanguage.googleapis.com/v1/models/${GEMINI_MODEL}:generate`;

const SYSTEM_PROMPT = `You are an expert email triage assistant for Tito Kilonzo, 
a Back-End Developer and founder of SynthLink Technologies in Nairobi, Kenya.
He is also actively job hunting for ICT roles.

Analyze emails and respond ONLY with a valid JSON object. No markdown, no preamble.

Context about what counts as urgent for Tito:
- CRITICAL: Contract signings, job interview invitations, payment/invoice deadlines, data breaches, server downtime, legal notices
- HIGH: Job application responses, client requests needing same-day reply, proposal deadlines, government/NGO client requests
- MEDIUM: Follow-ups, meeting requests, partnership inquiries, general client communications
- LOW: Newsletters, promotional emails, automated notifications, social media digests

Required JSON format:
{
  "urgency": "CRITICAL|HIGH|MEDIUM|LOW",
  "urgency_reason": "one sentence explanation",
  "sender_name": "extracted sender name",
  "subject": "email subject",
  "summary": "2-3 sentence plain English summary of what this email is about and what is needed",
  "action_required": "specific concrete action Tito must take",
  "deadline": "deadline if mentioned, otherwise null",
  "category": "Job Application|Client Request|Invoice/Payment|Partnership|Interview|Legal|General Inquiry|Follow-up|Newsletter|Other",
  "reply_draft": "professional, concise reply draft ready to send (4-6 sentences)",
  "tone": "Formal|Semi-formal|Casual",
  "should_alert": true or false based on urgency threshold
}`;

async function triageEmail(email) {
  const emailContent = `
From: ${email.from}
To: ${email.to}
Subject: ${email.subject}
Date: ${email.date}

Body:
${email.body || email.snippet}
`.trim();

  try {
    if (!GEMINI_API_KEY) {
      throw new Error("Missing GEMINI_API_KEY in environment");
    }

    const payload = {
      prompt: {
        text: `${SYSTEM_PROMPT}\n\nAnalyze this email:\n\n${emailContent}`,
      },
      temperature: 0.15,
      maxOutputTokens: 900,
      candidateCount: 1,
    };

    const response = await axios.post(GEMINI_ENDPOINT, payload, {
      headers: {
        Authorization: `Bearer ${GEMINI_API_KEY}`,
        "Content-Type": "application/json",
      },
      timeout: 60000,
    });

    const output = response.data?.candidates?.[0]?.output || response.data?.candidates?.[0]?.content || response.data?.outputText || "";
    const clean = String(output).replace(/```json|```/g, "").trim();
    const result = JSON.parse(clean);

    logger.info(`🤖 Triaged: "${email.subject}" → ${result.urgency}`);
    return { ...result, emailId: email.id, originalEmail: email };
  } catch (err) {
    logger.error(`Triage failed for "${email.subject}": ${err.message}`);
    return {
      urgency: "MEDIUM",
      urgency_reason: "Triage analysis failed — manual review needed",
      sender_name: email.from,
      subject: email.subject,
      summary: email.snippet,
      action_required: "Review this email manually",
      deadline: null,
      category: "Other",
      reply_draft: "",
      tone: "Formal",
      should_alert: false,
      emailId: email.id,
      originalEmail: email,
      triageError: true,
    };
  }
}

async function triageMultiple(emails) {
  const results = [];
  for (const email of emails) {
    const result = await triageEmail(email);
    results.push(result);
    await new Promise(r => setTimeout(r, 300));
  }
  return results;
}

module.exports = { triageEmail, triageMultiple };
