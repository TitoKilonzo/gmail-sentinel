/**
 * test-triage.js — Test Gemini triage without Gmail connection
 * Run: node src/test-triage.js
 */

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const { triageEmail } = require("./triage");

const TEST_EMAILS = [
  {
    id: "test-001",
    from: "hr@adeckenya.com",
    to: "titokilonzo3@gmail.com",
    subject: "Interview Invitation - ICT Support Officer",
    date: new Date().toISOString(),
    body: `Dear Tito,

We reviewed your application for the ICT Support Officer position and are pleased to invite you for an interview on Thursday at 10:00 AM at our Westlands office.

Please confirm your attendance by tomorrow EOD.

Best regards,
HR Team
ADEC Kenya`,
    snippet: "Interview invitation for ICT Support Officer",
  },
  {
    id: "test-002",
    from: "james.odhiambo@ngo-client.org",
    to: "titokilonzo3@gmail.com",
    subject: "URGENT: Server down - production site offline",
    date: new Date().toISOString(),
    body: `Tito,

Our website has been down since 2AM. We have a donor presentation at 9AM today and the site MUST be online.

Please respond immediately.

James`,
    snippet: "Server down emergency",
  },
];

async function runTests() {
  console.log("🧪 Gmail Sentinel — Triage Test\n");
  console.log("━".repeat(50));

  for (const email of TEST_EMAILS) {
    console.log(`\n📧 Testing: "${email.subject}"`);
    const result = await triageEmail(email);
    console.log(`   Urgency:  ${result.urgency}`);
    console.log(`   Reason:   ${result.urgency_reason}`);
    console.log(`   Action:   ${result.action_required}`);
    console.log(`   Category: ${result.category}`);
    console.log(`   Alert?:   ${result.should_alert}`);
    console.log("─".repeat(50));
  }

  console.log("\n✅ Test complete!");
}

runTests().catch(console.error);
