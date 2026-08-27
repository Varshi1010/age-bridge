const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');
const config = require('./config');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// =============================================
// JSON FILE-BASED DATABASE (No MongoDB needed)
// =============================================
const DB_PATH = path.join(__dirname, 'data', 'db.json');

function readDB() {
  if (!fs.existsSync(DB_PATH)) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    return { users: [], requests: [], feedback: [], helperStats: [] };
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
}

function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// =============================================
// SEED DATABASE IF EMPTY
// =============================================
function seedDatabase() {
  const db = readDB();
  if (db.users.length > 0) return;

  console.log("Empty database detected. Seeding starting data...");
  const hashedPassword = bcrypt.hashSync('password123', 10);

  const admin = { _id: generateId(), name: "Admin Varshini", email: "varshini@agebridge.org", password: hashedPassword, role: "admin", phone: "9876543210", isSuspended: false };
  const senior1 = { _id: generateId(), name: "Ramanathan K", email: "ramanathan@example.com", password: hashedPassword, role: "senior", phone: "9123456780", relativePhone: "9876543210", address: "12, Gandhi Street, Chennai", coordinates: { lat: 13.0418, lng: 80.2307 }, isSuspended: false };
  const senior2 = { _id: generateId(), name: "Saraswathi Amma", email: "saraswathi@example.com", password: hashedPassword, role: "senior", phone: "9345678901", relativePhone: "9003112233", address: "4B, Temple View Apartments, Adyar, Chennai", coordinates: { lat: 13.0067, lng: 80.2578 }, isSuspended: false };
  const helper1 = { _id: generateId(), name: "Karthik Raja", email: "karthik@example.com", password: hashedPassword, role: "helper", phone: "8123456789", address: "32, Eldams Road, Teynampet, Chennai", coordinates: { lat: 13.0315, lng: 80.2452 }, specialties: ["hospital", "digital", "errands"], isAvailable: true, isSuspended: false };
  const helper2 = { _id: generateId(), name: "Ananya Sen", email: "ananya@example.com", password: hashedPassword, role: "helper", phone: "7890123456", address: "8, First Avenue, Shastri Nagar, Adyar, Chennai", coordinates: { lat: 13.0012, lng: 80.2510 }, specialties: ["digital", "errands"], isAvailable: true, isSuspended: false };

  db.users = [admin, senior1, senior2, helper1, helper2];

  db.helperStats = [
    { _id: generateId(), helperId: helper1._id, points: 120, xp: 250, level: 2, hoursCompleted: 8, badges: ["First Steps", "Hospital Hero"] },
    { _id: generateId(), helperId: helper2._id, points: 60, xp: 100, level: 1, hoursCompleted: 4, badges: ["First Steps"] }
  ];

  const req1Id = generateId();
  const req2Id = generateId();
  db.requests = [
    { _id: req1Id, seniorId: senior1._id, seniorName: senior1.name, title: "Hospital Visit for Regular Checkup", description: "Need someone to accompany me to the Government General Hospital.", category: "hospital", datetime: "2026-08-01T10:00", duration: 3, points: 45, location: "Government General Hospital, Chennai", coordinates: { lat: 13.0822, lng: 80.2754 }, status: "pending", helperId: null, helperName: null, sosTriggered: false, sosResolved: false, helperRating: null, seniorRating: null, helperReview: null, seniorReview: null },
    { _id: req2Id, seniorId: senior2._id, seniorName: senior2.name, title: "Teaching WhatsApp and Net Banking", description: "I want to learn how to check my pension details and make payments via net banking.", category: "digital", datetime: "2026-08-02T16:00", duration: 2, points: 30, location: "Adyar, Chennai", coordinates: { lat: 13.0067, lng: 80.2578 }, status: "pending", helperId: null, helperName: null, sosTriggered: false, sosResolved: false, helperRating: null, seniorRating: null, helperReview: null, seniorReview: null }
  ];

  db.feedback = [
    { _id: generateId(), requestId: req1Id, fromId: senior1._id, toId: helper1._id, rating: 5, comment: "Karthik was very polite and helpful. Excellent service!", sentimentAnalysis: { score: 0.9, sentiment: "positive", flagged: false, flagReason: "" }, createdAt: new Date().toISOString() }
  ];

  writeDB(db);
  console.log("Database seeded successfully.");
}

seedDatabase();

// =============================================
// JWT MIDDLEWARE
// =============================================
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: "Access denied. Token missing." });
  jwt.verify(token, config.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: "Invalid or expired token." });
    req.user = user;
    next();
  });
}

// =============================================
// RULE-BASED ENGINES
// =============================================
function calculateMatchScore(request, helper, helperStats, feedbacks) {
  const dx = request.coordinates.lat - helper.coordinates.lat;
  const dy = request.coordinates.lng - helper.coordinates.lng;
  const distanceKm = Math.sqrt(dx * dx + dy * dy) * 111;

  let distanceScore = 0;
  if (distanceKm <= 2) distanceScore = 40;
  else if (distanceKm <= 5) distanceScore = 30;
  else if (distanceKm <= 10) distanceScore = 20;
  else distanceScore = 10;

  const hasSpecialty = helper.specialties ? helper.specialties.includes(request.category) : false;
  const specialtyScore = hasSpecialty ? 30 : 10;

  let averageRating = 5;
  if (feedbacks.length > 0) {
    const sum = feedbacks.reduce((acc, curr) => acc + curr.rating, 0);
    averageRating = sum / feedbacks.length;
  }
  const ratingScore = averageRating * 4;
  const experienceScore = Math.min((helperStats ? helperStats.hoursCompleted : 0) * 2, 10);
  const totalScore = Math.round(distanceScore + specialtyScore + ratingScore + experienceScore);

  return {
    helperId: helper._id,
    helperName: helper.name,
    helperPhone: helper.phone,
    distanceKm: parseFloat(distanceKm.toFixed(1)),
    specialties: helper.specialties || [],
    averageRating: parseFloat(averageRating.toFixed(1)),
    matchScore: Math.min(totalScore, 100),
    breakdown: { distance: distanceScore, specialty: specialtyScore, rating: ratingScore, experience: experienceScore }
  };
}

function analyzeFeedbackSentiment(comment) {
  const commentLower = comment.toLowerCase();
  const negativeWords = ['scared', 'unsafe', 'didn\'t show up', 'rude', 'shouted', 'stole', 'stolen', 'hurt', 'pain', 'late', 'bad', 'refused', 'ignored', 'terrible', 'worst', 'yelling', 'dangerously'];
  const extremeWords = ['unsafe', 'stole', 'shouted', 'hurt', 'threatened', 'abused', 'yelling', 'dangerously'];

  let matchedFlags = [];
  negativeWords.forEach(word => { if (commentLower.includes(word)) matchedFlags.push(word); });

  let score = 0.8;
  let flagged = false;
  let flagReason = "";

  if (matchedFlags.length > 0) {
    score = matchedFlags.length >= 3 ? 0.1 : 0.4;
    const isExtreme = matchedFlags.some(word => extremeWords.includes(word));
    if (isExtreme || score === 0.1) {
      flagged = true;
      flagReason = `Safety Check Alert: Contains risk words: [${matchedFlags.join(', ')}]`;
    }
  }

  const sentiment = score >= 0.7 ? 'positive' : (score >= 0.5 ? 'neutral' : 'negative');
  return { score, sentiment, flagged, flagReason };
}

function calculateDynamicPoints(category, durationHours, datetime) {
  const basePoints = durationHours * 10;
  let complexityBonus = 0;
  if (category === 'hospital') complexityBonus = 15;
  else if (category === 'digital') complexityBonus = 10;
  else if (category === 'errands') complexityBonus = 5;

  const reqTime = new Date(datetime).getTime();
  const now = new Date().getTime();
  const hoursDiff = (reqTime - now) / (1000 * 60 * 60);
  const urgencyBonus = (hoursDiff > 0 && hoursDiff < 12) ? 20 : 0;
  const peakBonus = new Date(datetime).getHours() >= 17 ? 10 : 0;

  return Math.round(basePoints + complexityBonus + urgencyBonus + peakBonus);
}

function generateChatbotResponse(message, user) {
  const text = message.toLowerCase();
  const responseObj = { text: "", suggestedTask: null };

  if (text.includes("hospital") || text.includes("doctor") || text.includes("clinic") || text.includes("medical")) {
    responseObj.text = "I notice you mentioned a doctor or hospital visit. I can help you create a **Hospital Visit Support** request so a young helper can accompany you. Would you like to set this up?";
    responseObj.suggestedTask = { title: "Hospital Checkup Support", description: "Need help going to the local clinic/hospital for my checkup.", category: "hospital", duration: 3 };
  } else if (text.includes("phone") || text.includes("whatsapp") || text.includes("internet") || text.includes("computer") || text.includes("banking") || text.includes("text messages") || text.includes("technology")) {
    responseObj.text = "It sounds like you need some help with technology! Our helpers can assist you in learning how to use **WhatsApp, Net Banking, Online Recharge, or general smartphone settings** at your pace. Shall we create a digital tutoring task?";
    responseObj.suggestedTask = { title: "Digital Device Tutoring", description: "Need someone patient to show me how to use digital banking and send messages to my family.", category: "digital", duration: 2 };
  } else if (text.includes("grocery") || text.includes("vegetables") || text.includes("market") || text.includes("buy") || text.includes("medicine") || text.includes("errand")) {
    responseObj.text = "Do you need help with purchasing items or completing errands? A helper can go to the market for you. Let's create an **Errand Assistance** request.";
    responseObj.suggestedTask = { title: "Grocery Shopping Assistance", description: "Need a helper to pick up vegetables and medicines from the pharmacy nearby.", category: "errands", duration: 2 };
  } else if (text.includes("lonely") || text.includes("bored") || text.includes("talk") || text.includes("companion") || text.includes("sad")) {
    responseObj.text = "I'm sorry you are feeling this way. Remember, you are valued and not alone! AgeBridge connects you with eager young helpers who are happy to spend time talking or going for walks with you.";
    responseObj.suggestedTask = { title: "Friendly Conversation and Coffee", description: "Looking for a young companion to have a warm cup of tea and chat.", category: "errands", duration: 2 };
  } else if (text.includes("hello") || text.includes("hi") || text.includes("hey") || text.includes("help")) {
    responseObj.text = `Hello ${user ? user.name : 'there'}! I am **Bridgey**, your chatbot companion. You can tell me what you need, like:\n- *'I need to go to the doctor'*\n- *'Show me how to use WhatsApp'*\n- *'I need medicine from the pharmacy'*\nHow can I help you today?`;
  } else {
    responseObj.text = "I see. I'm here to support you! If you need help with a hospital visit, digital setup, grocery shopping, or just someone to talk to, let me know.";
  }

  return responseObj;
}

// =============================================
// EXPRESS ROUTES
// =============================================

// POST /api/auth/register
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, role, phone, relativePhone, address, specialties } = req.body;
  try {
    const db = readDB();
    if (db.users.find(u => u.email === email)) return res.status(400).json({ error: "Email already exists" });

    const hashedPassword = bcrypt.hashSync(password, 10);
    const coordinates = { lat: 13.0 + (Math.random() - 0.5) * 0.1, lng: 80.2 + (Math.random() - 0.5) * 0.1 };
    const newUser = { _id: generateId(), name, email, password: hashedPassword, role, phone, relativePhone: relativePhone || null, address: address || null, coordinates, specialties: specialties || [], isAvailable: role === 'helper' ? true : undefined, isSuspended: false };
    db.users.push(newUser);

    if (role === 'helper') {
      db.helperStats.push({ _id: generateId(), helperId: newUser._id, points: 0, xp: 0, level: 1, hoursCompleted: 0, badges: ["First Steps"] });
    }

    writeDB(db);
    res.status(201).json({ message: "Registration successful", user: { id: newUser._id, name, email, role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const db = readDB();
    const user = db.users.find(u => u.email === email);
    if (!user) return res.status(401).json({ error: "Invalid email or password" });
    if (user.isSuspended) return res.status(403).json({ error: "Your account has been suspended by administration due to safety flag audit." });

    const isMatch = bcrypt.compareSync(password, user.password);
    if (!isMatch) return res.status(401).json({ error: "Invalid email or password" });

    const token = jwt.sign({ id: user._id, role: user.role, name: user.name }, config.JWT_SECRET, { expiresIn: '24h' });
    res.json({ message: "Login successful", token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/requests
app.post('/api/requests', authenticateToken, (req, res) => {
  const { seniorId, title, description, category, datetime, duration, location } = req.body;
  try {
    const db = readDB();
    const senior = db.users.find(u => u._id === seniorId);
    if (!senior) return res.status(400).json({ error: "Senior not found" });

    const calculatedPoints = calculateDynamicPoints(category, parseFloat(duration), datetime);
    const newRequest = { _id: generateId(), seniorId, seniorName: senior.name, title, description, category, datetime, duration: parseFloat(duration), points: calculatedPoints, location, coordinates: senior.coordinates || { lat: 13.0418, lng: 80.2307 }, status: 'pending', helperId: null, helperName: null, sosTriggered: false, sosResolved: false, helperRating: null, seniorRating: null, helperReview: null, seniorReview: null };
    db.requests.push(newRequest);
    writeDB(db);
    res.status(201).json(newRequest);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/requests
app.get('/api/requests', authenticateToken, (req, res) => {
  const { role, userId } = req.query;
  try {
    const db = readDB();
    let filtered = [];
    if (role === 'senior') {
      filtered = db.requests.filter(r => r.seniorId === userId);
    } else if (role === 'helper') {
      filtered = db.requests.filter(r => r.status === 'pending' || r.helperId === userId);
    } else {
      filtered = db.requests;
    }
    res.json(filtered.reverse());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/requests/:id/accept
app.put('/api/requests/:id/accept', authenticateToken, (req, res) => {
  const { helperId } = req.body;
  try {
    const db = readDB();
    const request = db.requests.find(r => r._id === req.params.id);
    if (!request) return res.status(404).json({ error: "Request not found" });
    if (request.status !== 'pending') return res.status(400).json({ error: "Task is already taken/cancelled" });

    const helper = db.users.find(u => u._id === helperId);
    if (!helper) return res.status(400).json({ error: "Helper not found" });

    request.status = 'matched';
    request.helperId = helper._id;
    request.helperName = helper.name;
    writeDB(db);
    res.json(request);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/requests/:id/status
app.put('/api/requests/:id/status', authenticateToken, (req, res) => {
  const { status } = req.body;
  try {
    const db = readDB();
    const request = db.requests.find(r => r._id === req.params.id);
    if (!request) return res.status(404).json({ error: "Request not found" });

    const oldStatus = request.status;
    request.status = status;
    if (status === 'in_progress' && !request.startTime) {
      request.startTime = Date.now();
    }

    if (status === 'completed' && oldStatus !== 'completed' && request.helperId) {
      const stats = db.helperStats.find(s => s.helperId === request.helperId);
      if (stats) {
        stats.points += request.points;
        stats.xp += request.points * 5;
        stats.hoursCompleted += parseInt(request.duration);
        const newLevel = Math.floor(stats.xp / 250) + 1;
        if (newLevel > stats.level) {
          stats.level = newLevel;
          stats.badges.push(`Level ${newLevel} Achiever`);
        }
        if (stats.hoursCompleted >= 10 && !stats.badges.includes("Companionship Pro")) {
          stats.badges.push("Companionship Pro");
        }
      }
    }

    writeDB(db);
    res.json(request);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/requests/:id/sos
app.post('/api/requests/:id/sos', authenticateToken, (req, res) => {
  try {
    const db = readDB();
    const request = db.requests.find(r => r._id === req.params.id);
    if (!request) return res.status(404).json({ error: "Request not found" });
    request.sosTriggered = true;
    request.sosResolved = false;
    writeDB(db);
    res.json({ message: "SOS Alert sent to Emergency Contacts & Admins!", request });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/requests/:id/resolve-sos
app.post('/api/requests/:id/resolve-sos', authenticateToken, (req, res) => {
  try {
    const db = readDB();
    const request = db.requests.find(r => r._id === req.params.id);
    if (!request) return res.status(404).json({ error: "Request not found" });
    request.sosTriggered = false;
    request.sosResolved = true;
    writeDB(db);
    res.json({ message: "SOS Emergency resolved.", request });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/requests/:id/feedback
app.post('/api/requests/:id/feedback', authenticateToken, (req, res) => {
  const { fromId, rating, comment } = req.body;
  try {
    const db = readDB();
    const request = db.requests.find(r => r._id === req.params.id);
    if (!request) return res.status(404).json({ error: "Request not found" });

    const sentimentAnalysis = analyzeFeedbackSentiment(comment);
    const toId = fromId === request.seniorId ? request.helperId : request.seniorId;
    const newFeedback = { _id: generateId(), requestId: request._id, fromId, toId, rating: parseInt(rating), comment, sentimentAnalysis, createdAt: new Date().toISOString() };
    db.feedback.push(newFeedback);

    if (fromId === request.seniorId) {
      request.helperRating = parseInt(rating);
      request.helperReview = comment;
    } else {
      request.seniorRating = parseInt(rating);
      request.seniorReview = comment;
    }

    writeDB(db);
    res.status(201).json({ feedback: newFeedback, request });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/helpers/stats/:helperId
app.get('/api/helpers/stats/:helperId', authenticateToken, (req, res) => {
  try {
    const db = readDB();
    const stats = db.helperStats.find(s => s.helperId === req.params.helperId);
    if (!stats) return res.status(404).json({ error: "Stats not found" });
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/ai/match/:requestId
app.get('/api/ai/match/:requestId', authenticateToken, (req, res) => {
  try {
    const db = readDB();
    const request = db.requests.find(r => r._id === req.params.requestId);
    if (!request) return res.status(404).json({ error: "Request not found" });

    const helpers = db.users.filter(u => u.role === 'helper' && u.isAvailable !== false && u.isSuspended !== true);
    const scoredHelpers = helpers.map(helper => {
      const stats = db.helperStats.find(s => s.helperId === helper._id);
      const feedbacks = db.feedback.filter(f => f.toId === helper._id);
      return calculateMatchScore(request, helper, stats, feedbacks);
    });

    scoredHelpers.sort((a, b) => b.matchScore - a.matchScore);
    res.json(scoredHelpers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai/chatbot
app.post('/api/ai/chatbot', authenticateToken, (req, res) => {
  const { message, userId } = req.body;
  try {
    const db = readDB();
    const user = db.users.find(u => u._id === userId);
    const botReply = generateChatbotResponse(message, user);
    res.json(botReply);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/ai/sentiment-report
app.get('/api/ai/sentiment-report', authenticateToken, (req, res) => {
  try {
    const db = readDB();
    const flaggedFeedback = db.feedback.filter(f => f.sentimentAnalysis && f.sentimentAnalysis.flagged);
    const report = flaggedFeedback.map(f => {
      const userFrom = db.users.find(u => u._id === f.fromId);
      const userTo = db.users.find(u => u._id === f.toId);
      return {
        feedbackId: f._id,
        requestId: f.requestId,
        sender: userFrom ? `${userFrom.name} (${userFrom.role})` : 'Unknown',
        recipient: userTo ? `${userTo.name} (${userTo.role})` : 'Unknown',
        rating: f.rating,
        comment: f.comment,
        sentimentScore: f.sentimentAnalysis.score,
        flagReason: f.sentimentAnalysis.flagReason
      };
    });
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/helpers/availability
app.put('/api/helpers/availability', authenticateToken, (req, res) => {
  const { helperId, isAvailable } = req.body;
  try {
    const db = readDB();
    const user = db.users.find(u => u._id === helperId);
    if (!user) return res.status(400).json({ error: "Helper not found" });
    if (user.role !== 'helper') return res.status(400).json({ error: "User is not a helper" });
    
    user.isAvailable = !!isAvailable;
    writeDB(db);
    res.json({ message: "Availability status updated", user: { id: user._id, isAvailable: user.isAvailable } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/users/:id/suspend
app.put('/api/users/:id/suspend', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: "Forbidden. Admin access required." });
  const { isSuspended } = req.body;
  try {
    const db = readDB();
    const user = db.users.find(u => u._id === req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    if (user.role === 'admin') return res.status(400).json({ error: "Admins cannot be suspended" });

    user.isSuspended = !!isSuspended;
    writeDB(db);
    res.json({ message: `User suspension status updated to ${user.isSuspended}`, user: { id: user._id, isSuspended: user.isSuspended } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/feedback/:id/resolve
app.put('/api/feedback/:id/resolve', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: "Forbidden. Admin access required." });
  const { action } = req.body; // 'dismiss' or 'restrict'
  try {
    const db = readDB();
    const feedbackItem = db.feedback.find(f => f._id === req.params.id);
    if (!feedbackItem) return res.status(404).json({ error: "Feedback not found" });

    if (action === 'dismiss') {
      feedbackItem.sentimentAnalysis.flagged = false;
      feedbackItem.sentimentAnalysis.resolved = true;
      feedbackItem.sentimentAnalysis.resolveAction = 'dismiss';
    } else if (action === 'restrict') {
      feedbackItem.sentimentAnalysis.flagged = false;
      feedbackItem.sentimentAnalysis.resolved = true;
      feedbackItem.sentimentAnalysis.resolveAction = 'restrict';
      
      const userToSuspend = db.users.find(u => u._id === feedbackItem.toId);
      if (userToSuspend && userToSuspend.role !== 'admin') {
        userToSuspend.isSuspended = true;
      }
    }
    
    writeDB(db);
    res.json({ message: "Feedback safety flag resolved", feedback: feedbackItem });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// =============================================
// START SERVER / EXPORT FOR TESTS
// =============================================
if (require.main === module) {
  app.listen(config.PORT, () => {
    console.log(`AgeBridge App running on port ${config.PORT}`);
    console.log(`Open your browser: http://localhost:${config.PORT}`);
  });
} else {
  module.exports = {
    app,
    calculateMatchScore,
    analyzeFeedbackSentiment,
    calculateDynamicPoints,
    generateChatbotResponse
  };
}
