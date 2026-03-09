# 📬 Gmail Sentinel AI
### Automated Email Triage · SynthLink Technologies

> **Your inbox, automated.** Gmail Sentinel checks your email every 15 minutes, uses Claude AI to classify urgency, labels emails in Gmail, and sends you an SMS alert on Africa's Talking when something needs your immediate attention.

---

## ✨ What It Does

| Feature | Details |
|---|---|
| 📬 Gmail monitoring | Scans unread emails every 15 minutes |
| 🤖 AI triage | Claude classifies each email: CRITICAL / HIGH / MEDIUM / LOW |
| 🏷️ Auto-labeling | Adds `Sentinel/CRITICAL`, `Sentinel/HIGH` etc. labels in Gmail |
| 📱 SMS alerts | Sends you an SMS via Africa's Talking for HIGH & CRITICAL emails |
| 📊 Daily report | 8 PM EAT summary of all emails triaged that day |
| 📂 Local log | Saves all triage results to `logs/triage_results.json` |

---

## 🚀 Setup Guide (Step by Step)

### Step 1 — Install Node.js dependencies
```bash
cd gmail-sentinel
npm install
```

### Step 2 — Set up Google Cloud Project & Gmail API

1. Go to [https://console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project (e.g. `gmail-sentinel`)
3. Go to **APIs & Services → Enable APIs**
4. Search for and enable **Gmail API**
5. Go to **APIs & Services → Credentials**
6. Click **Create Credentials → OAuth 2.0 Client ID**
7. Application type: **Web application**
8. Add Authorized redirect URI: `http://localhost:3000/oauth2callback`
9. Download the credentials JSON
10. Copy `Client ID` and `Client Secret` into your `.env`

> ⚠️ Also go to **OAuth consent screen** → Add your Gmail as a test user

### Step 3 — Set up Africa's Talking

1. Register at [https://africastalking.com](https://africastalking.com)
2. Go to **Settings → API Key** and copy your key
3. Your `AT_USERNAME` is your registered username (use `sandbox` for testing)
4. Add both to your `.env`

> 💡 For testing, use the AT Sandbox — it won't actually send SMS but simulates it.
> Switch `AT_USERNAME` from `sandbox` to your real username when ready to go live.

### Step 4 — Get your Anthropic API Key

1. Go to [https://console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys)
2. Create a new API key
3. Add it to your `.env` as `ANTHROPIC_API_KEY`

### Step 5 — Configure your .env
```bash
cp .env.example .env
# Open .env and fill in all values
```

Your `.env` should look like:
```env
GOOGLE_CLIENT_ID=123456789-abc.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxxx
GOOGLE_REDIRECT_URI=http://localhost:3000/oauth2callback

ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxx

AT_API_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
AT_USERNAME=titokilonzo  # or 'sandbox' for testing

YOUR_EMAIL=titokilonzo3@gmail.com
YOUR_PHONE=+254799713796

CHECK_INTERVAL=*/15 * * * *
ALERT_THRESHOLD=HIGH
MAX_EMAILS_PER_CYCLE=20
```

### Step 6 — Authorize Gmail (one-time)
```bash
node src/auth.js
```
This opens your browser → log into Google → approve access → saves `token.json`.

### Step 7 — Test triage (optional but recommended)
```bash
node src/test-triage.js
```
This tests Claude AI triage without needing Gmail. Confirm you see CRITICAL/HIGH results.

### Step 8 — Start the sentinel!
```bash
npm start
```

You'll see the startup banner and it will begin monitoring immediately.

---

## 📱 SMS Alert Format

When a HIGH or CRITICAL email arrives, you'll receive:
```
🟠⚡ MAILSENTINEL ALERT
━━━━━━━━━━━━━━
Priority: HIGH
From: HR Team ADEC Kenya
Subject: Interview Invitation - ICT Support

Reply to confirm your interview attendance by tomorrow EOD.
⏰ Deadline: Tomorrow EOD

📱 Check Gmail & reply now.
— SynthLink AI
```

---

## ⚙️ Configuration Options

| Variable | Default | Description |
|---|---|---|
| `CHECK_INTERVAL` | `*/15 * * * *` | Cron schedule for checks |
| `ALERT_THRESHOLD` | `HIGH` | Minimum urgency to trigger SMS |
| `MAX_EMAILS_PER_CYCLE` | `20` | Max emails scanned per cycle |

**Alert Threshold options:**
- `CRITICAL` — Only SMS for the most urgent emails
- `HIGH` — SMS for HIGH and CRITICAL (recommended)
- `MEDIUM` — SMS for MEDIUM, HIGH, and CRITICAL
- `LOW` — SMS for everything (not recommended)

---

## 📂 File Structure

```
gmail-sentinel/
├── src/
│   ├── index.js          ← Main scheduler (entry point)
│   ├── auth.js           ← Gmail OAuth2 setup
│   ├── gmail.js          ← Gmail API fetching
│   ├── triage.js         ← Claude AI analysis
│   ├── notify.js         ← Africa's Talking SMS alerts
│   ├── logger.js         ← Winston logging
│   └── test-triage.js    ← Test triage without Gmail
├── logs/
│   ├── sentinel.log      ← All activity logs
│   ├── errors.log        ← Error-only logs
│   └── triage_results.json ← All triaged emails (JSON)
├── .env                  ← Your credentials (never commit!)
├── .env.example          ← Template
├── token.json            ← Gmail OAuth token (auto-generated)
├── processed_ids.json    ← Tracks processed email IDs
└── package.json
```

---

## 🔐 Security Notes

- **Never commit `.env` or `token.json` to GitHub**
- Add both to your `.gitignore`:
  ```
  .env
  token.json
  processed_ids.json
  logs/
  ```
- Your phone number and email are only used locally in the script

---

## 🛠️ Running as a Background Service (Windows)

To keep Sentinel running even after closing the terminal, use PM2:
```bash
npm install -g pm2
pm2 start src/index.js --name gmail-sentinel
pm2 startup   # auto-start on system boot
pm2 save
```

Check logs: `pm2 logs gmail-sentinel`

---

## 🆘 Troubleshooting

| Error | Fix |
|---|---|
| `No token.json found` | Run `node src/auth.js` again |
| `Invalid Credentials` | Delete `token.json`, re-run `node src/auth.js` |
| `AT SMS failed` | Check AT username — use `sandbox` for testing |
| `Anthropic API error` | Check your `ANTHROPIC_API_KEY` in `.env` |
| `Gmail quota exceeded` | Reduce `MAX_EMAILS_PER_CYCLE` or increase cron interval |

---

*Built for Tito Kilonzo · SynthLink Technologies · Nairobi, Kenya*
