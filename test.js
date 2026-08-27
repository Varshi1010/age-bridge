const assert = require('assert');
const server = require('./server.js');

console.log("=========================================");
console.log("🏃 RUNNING UNIT TESTS FOR AGEBRIDGE RULE ENGINE");
console.log("=========================================");

let passes = 0;
let fails = 0;

function runTest(name, fn) {
  try {
    fn();
    console.log(`✅ PASS: ${name}`);
    passes++;
  } catch (error) {
    console.error(`❌ FAIL: ${name}`);
    console.error(error);
    fails++;
  }
}

// --- Test 1: Dynamic Reward Points Pricing ---
runTest("Dynamic Reward Calculation: Base & Complexity", () => {
  // Hospital category: 3 hrs. Base = 30, hospital bonus = 15.
  // Datetime is set 10 days in the future.
  const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
  const points = server.calculateDynamicPoints('hospital', 3, futureDate);
  
  // Account for peak hours surcharge dynamically based on run time
  const isPeak = new Date(futureDate).getHours() >= 17;
  const expectedPoints = 45 + (isPeak ? 10 : 0);
  
  assert.strictEqual(points, expectedPoints, `Expected ${expectedPoints} points, got ${points}`);
});

runTest("Dynamic Reward Calculation: Urgent Task Bonus", () => {
  // Errands category: 2 hrs. Base = 20, errands bonus = 5. Urgency = 20.
  // Datetime is 2 hours from now.
  const urgentDate = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
  const points = server.calculateDynamicPoints('errands', 2, urgentDate);
  
  // Account for peak hours surcharge dynamically based on run time
  const isPeak = new Date(urgentDate).getHours() >= 17;
  const expectedPoints = 45 + (isPeak ? 10 : 0);
  
  assert.strictEqual(points, expectedPoints, `Expected ${expectedPoints} points (with urgency), got ${points}`);
});

// --- Test 2: Heuristic Sentiment and Safety Scan ---
runTest("Sentiment Analysis: Positive feedback should not be flagged", () => {
  const result = server.analyzeFeedbackSentiment("He was amazing! Extremely friendly and supportive.");
  assert.strictEqual(result.sentiment, 'positive');
  assert.strictEqual(result.flagged, false);
});

runTest("Sentiment Analysis: Safety risk keywords should trigger flags", () => {
  const result = server.analyzeFeedbackSentiment("I felt very unsafe because he was yelling and driving dangerously.");
  assert.strictEqual(result.sentiment, 'negative');
  assert.strictEqual(result.flagged, true);
  assert.ok(result.flagReason.includes("unsafe") || result.flagReason.includes("yelling"), "Flag reason should mention danger word");
});

// --- Test 3: Rule-Based Matchmaker ---
runTest("Matchmaker Heuristics: Proximity & Specialty Weighting", () => {
  const request = {
    category: 'digital',
    coordinates: { lat: 13.00, lng: 80.20 }
  };

  const closeHelper = {
    id: "helper-close",
    name: "Close Helper",
    coordinates: { lat: 13.005, lng: 80.205 }, // ~0.7km
    specialties: ['digital']
  };

  const farHelper = {
    id: "helper-far",
    name: "Far Helper",
    coordinates: { lat: 13.10, lng: 80.30 }, // ~15km
    specialties: ['digital']
  };

  const closeStats = { hoursCompleted: 5 };
  const farStats = { hoursCompleted: 5 };

  const matchClose = server.calculateMatchScore(request, closeHelper, closeStats, []);
  const matchFar = server.calculateMatchScore(request, farHelper, farStats, []);

  assert.ok(matchClose.matchScore > matchFar.matchScore, `Close helper should rank higher than far helper. Close score: ${matchClose.matchScore}, Far score: ${matchFar.matchScore}`);
});

// --- Test 4: Chatbot Heuristic Responder ---
runTest("Chatbot Rules: Suggest Hospital Task", () => {
  const response = server.generateChatbotResponse("I need someone to take me to the doctor tomorrow", { name: "Ramanathan" });
  assert.ok(response.text.includes("Hospital Visit"), "Response should explain hospital support");
  assert.strictEqual(response.suggestedTask.category, "hospital");
});

runTest("Chatbot Rules: Suggest Digital Learning Task", () => {
  const response = server.generateChatbotResponse("Can you teach me how to send text messages and use WhatsApp?", { name: "Saraswathi" });
  assert.ok(response.text.includes("WhatsApp") || response.text.includes("technology"), "Response should mention tech help");
  assert.strictEqual(response.suggestedTask.category, "digital");
});

console.log("\n=========================================");
console.log(`⚙️ TESTING COMPLETED: ${passes} PASSED | ${fails} FAILED`);
console.log("=========================================");

if (fails > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
