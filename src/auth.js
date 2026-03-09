/**
 * auth.js — One-time Gmail OAuth2 Authorization
 * Run: node src/auth.js
 * This saves your token to token.json for future automated runs.
 */

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const { google } = require("googleapis");
const http = require("http");
const url = require("url");
const fs = require("fs");
const path = require("path");

const TOKEN_PATH = path.join(__dirname, "../token.json");

const SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.modify", // to mark emails as read/label them
];

const oAuth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

async function authorize() {
  // If token already exists, we're done
  if (fs.existsSync(TOKEN_PATH)) {
    const token = JSON.parse(fs.readFileSync(TOKEN_PATH));
    oAuth2Client.setCredentials(token);
    console.log("✅ Already authorized! token.json found.");
    console.log("   Run 'npm start' to begin monitoring your inbox.");
    return oAuth2Client;
  }

  const authUrl = oAuth2Client.generateAuthUrl({
    access_type: "offline",
    scope: SCOPES,
    prompt: "consent",
  });

  console.log("\n🔐 Gmail Sentinel — First Time Setup");
  console.log("━".repeat(50));
  console.log("Opening your browser for Google authorization...\n");
  console.log("Auth URL:", authUrl);

  // Try to open browser automatically
  try {
    const { default: open } = await import("open");
    await open(authUrl);
  } catch {
    console.log("\n⚠  Could not open browser automatically.");
    console.log("   Manually copy the URL above into your browser.\n");
  }

  // Start local server to catch the callback
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      const parsedUrl = url.parse(req.url, true);
      if (parsedUrl.pathname === "/oauth2callback") {
        const code = parsedUrl.query.code;
        if (!code) {
          res.end("❌ Authorization failed. No code received.");
          server.close();
          reject(new Error("No auth code received"));
          return;
        }

        try {
          const { tokens } = await oAuth2Client.getToken(code);
          oAuth2Client.setCredentials(tokens);
          fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));

          res.end(`
            <html><body style="font-family:sans-serif;text-align:center;padding:60px;background:#0d0d0f;color:#e8e6e1">
              <h2 style="color:#c8a96e">✅ Gmail Sentinel Authorized!</h2>
              <p>You can close this tab and run <code>npm start</code> in your terminal.</p>
              <p style="color:#666;font-size:13px">SynthLink Technologies — Inbox Automation Active</p>
            </body></html>
          `);

          console.log("\n✅ Authorization successful!");
          console.log("   token.json saved. Run 'npm start' to begin.\n");
          server.close();
          resolve(oAuth2Client);
        } catch (err) {
          res.end("❌ Error getting token: " + err.message);
          server.close();
          reject(err);
        }
      }
    });

    server.listen(3000, () => {
      console.log("🌐 Waiting for Google callback on http://localhost:3000 ...\n");
    });
  });
}

// Run if called directly
if (require.main === module) {
  authorize().catch(console.error);
}

module.exports = { authorize, oAuth2Client, TOKEN_PATH };
