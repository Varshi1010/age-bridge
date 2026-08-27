# AGE BRIDGE — Intergenerational Support System
**Exercise No: 01**  
**Software Requirements Specification (SRS) & Development Report**

### Student Credentials
* **Name**: Varshini V
* **Register Number**: 127003295
* **Section**: C
* **Roll Number**: 58

---

## 1. Project Overview
**AgeBridge** is an intergenerational support platform designed to connect senior citizens requiring assistance for daily non-medical tasks (such as doctor visits, technology troubleshooting, or grocery errands) with verified young helpers who provide compassionate companion support. 

This updated version of the project leverages **Express.js** for REST routing, a **MongoDB** database (via **Mongoose**), **bcryptjs** for password hashing, and **jsonwebtoken (JWT)** for secure request authentication.

---

## 2. Platform Architecture & Rule-Based Engines

### A. Heuristic Proximity & Skill Matchmaking
The system features an automated matchmaking engine that ranks active helpers for any senior request. Rather than using AI/ML modeling, it is built on a robust **rule-based scoring algorithm**:
1. **Proximity Score (Max 40 pts)**: Computes 2D distance in kilometers between the helper's base and the senior's residence.
2. **Specialty Alignment (Max 30 pts)**: Scans helper specializations matching the task category.
3. **Trust & Quality Rating (Max 20 pts)**: Computed from previous average ratings given by seniors.
4. **Platform Experience (Max 10 pts)**: Additional points for total hours of completed volunteer service.

### B. Rule-Based Chatbot Companion ("Bridgey")
A chatbot designed to keep seniors company, answer queries, and parse tasks. The chatbot parses inputs using a **conditional keyword search logic** (Heuristics). For example, if a senior types *"I need someone to take me to the clinic tomorrow morning"*, the chatbot rule engine detects terms like *clinic* or *doctor*, recommends a "Hospital Visit" request, and provides a quick shortcut to auto-fill the creation form.

### C. Rule-Based Feedback Sentiment & Safety Monitor
Scans helper and senior text reviews. Comments triggering specific risk keywords (e.g., *unsafe, rude, stole, pain, yell*) are automatically flagged by a **rule-based scanner**, assigning a low sentiment score and flagging them on the Admin Control Panel for supervisor safety audits.

### D. Heuristic Reward Points Algorithm
Calculates points per activity:
$$\text{Reward Points} = (\text{Duration} \times 10) + \text{Complexity Bonus} + \text{Urgency Surcharge}$$
* *Hospital Visits*: $+15$ complexity points.
* *Digital Tutoring*: $+10$ complexity points.
* *Urgent Surcharges*: $+20$ points for tasks scheduled within 12 hours.

---

## 3. Technology Stack & Database Schemas
- **Frontend**: Vanilla HTML5, CSS3 Variables (supporting standard, dark, and high-contrast senior-friendly themes), and modular JavaScript.
- **Backend Router**: **Express.js** handling API requests and static file serving.
- **Authentication**: **JWT (JSON Web Tokens)** appended to client headers (`Authorization: Bearer <token>`).
- **Database**: **MongoDB** (Object modeling via **Mongoose**).

### Mongoose Database Models
1. **User**: Stores name, email, role (`senior` | `helper` | `admin`), phone, and a **bcrypt-hashed** password string.
2. **Request**: Stores task titles, schedules, durations, points, status tags (`pending` | `matched` | `in_progress` | `completed`), and references to helper and senior IDs.
3. **Feedback**: Stores ratings, comments, and the flagged output from the keyword scanner.
4. **HelperStats**: Tracks points, XP, level status, and earned badges for gamification.

---

## 4. Installation & Setup Instructions

### Prerequisites
Make sure [Node.js](https://nodejs.org/) (v16+) and [MongoDB](https://www.mongodb.com/) are installed on your computer.

### Step 1: Install Dependencies
Open your command terminal, navigate to the project root directory (`C:\Users\varshini\.gemini\antigravity\scratch\age-bridge`), and install the packages:
```bash
npm install
```

### Step 2: Configure Environment
You can configure database connections and JWT secrets in [config.js](file:///C:/Users/varshini/.gemini/antigravity/scratch/age-bridge/config.js) or set environment variables:
- `MONGO_URI`: MongoDB connection string (Defaults to `mongodb://localhost:27017/agebridge`).
- `JWT_SECRET`: Signing token key.

### Step 3: Run Unit Tests
Validate that the matchmaking rules, dynamic points, chatbot parser, and keyword safety checks are functional:
```bash
npm test
```

### Step 4: Run the Web Server
Launch the Express server:
```bash
npm start
```
The server will initialize, establish a MongoDB connection, check for seeding data, and output:
```text
Connected to MongoDB: mongodb://localhost:27017/agebridge
AgeBridge App running on port 3000
```

### Step 5: Open in Web Browser
Open your browser and navigate to:
`http://localhost:3000`

---

## 5. Walkthrough Guide & Quick Test Logins
The login screen features **Quick Tester buttons** representing each user class for easy academic evaluation:

1. **Senior Class (Ramanathan K)**:
   - Click the "Senior Ramanathan" quick login button.
   - You can create task requests or talk to the chatbot companion "Bridgey" to create drafts.
   - View your requests and select "Match Helper (Rule-Based)" to see the matching helpers sorted by recommendation.

2. **Helper Class (Karthik Raja)**:
   - Login as "Helper Karthik".
   - View assigned duties and browse "Available Tasks Nearby".
   - Accept tasks, track duration, mark jobs as "Completed", and inspect your level-up cards, XP, and badges under the "Rewards" tab.

3. **Emergency SOS & Admin System**:
   - As Senior Ramanathan, click **Start Task** on an assigned request, then click the red **🚨 SOS EMERGENCY** button.
   - Log in as **Administrator Varshini** to view active SOS alerts, coordinate help, clear/resolve the emergency, and review reviews in the **Safety Audit** logs.
