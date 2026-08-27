const App = {
  state: {
    currentUser: null,
    requests: [],
    helperStats: null,
    activeTab: 'dashboard',
    contrastMode: 'standard', // standard, dark, senior-contrast
    textSize: 100 // percent
  },

  async init() {
    // Check local storage for session
    const savedUser = localStorage.getItem('agebridge_user');
    const token = localStorage.getItem('agebridge_token');
    
    if (savedUser && token) {
      this.state.currentUser = JSON.parse(savedUser);
      this.renderDashboard();
    } else {
      this.logout();
    }

    // Bind accessibility controllers
    this.bindAccessibilityControls();
  },

  // --- ROUTER & NAVIGATION ---
  showPage(pageId) {
    // Hide all pages
    document.querySelectorAll('.app-page').forEach(p => p.classList.add('hidden'));
    // Show target page
    const target = document.getElementById(pageId);
    if (target) target.classList.remove('hidden');

    if (pageId === 'dashboard-page') {
      this.renderTabContent();
    }
  },

  switchTab(tabId) {
    this.state.activeTab = tabId;
    document.querySelectorAll('.sidebar-nav li').forEach(li => li.classList.remove('active'));
    const activeLi = document.querySelector(`.sidebar-nav li[data-tab="${tabId}"]`);
    if (activeLi) activeLi.classList.add('active');
    this.renderTabContent();
  },

  logout() {
    localStorage.removeItem('agebridge_user');
    localStorage.removeItem('agebridge_token');
    this.state.currentUser = null;
    this.state.requests = [];
    this.state.helperStats = null;
    this.showPage('login-page');
  },

  // --- LOGIN & REGISTER ACTIONS ---
  async handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');

    try {
      errorEl.textContent = '';
      const response = await API.login(email, password);
      this.state.currentUser = response.user;
      localStorage.setItem('agebridge_user', JSON.stringify(response.user));
      this.renderDashboard();
      this.showToast('Login successful! Welcome back.', 'success');
    } catch (error) {
      errorEl.textContent = error.message;
      this.showToast(error.message, 'danger');
    }
  },

  quickLogin(email, password) {
    document.getElementById('login-email').value = email;
    document.getElementById('login-password').value = password;
    const form = document.getElementById('login-form');
    form.dispatchEvent(new Event('submit', { cancelable: true }));
  },

  async handleRegister(event) {
    event.preventDefault();
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const role = document.getElementById('reg-role').value;
    const phone = document.getElementById('reg-phone').value;
    const relativePhone = document.getElementById('reg-relative-phone').value;
    const address = document.getElementById('reg-address').value;
    const errorEl = document.getElementById('reg-error');

    const specialties = [];
    if (role === 'helper') {
      if (document.getElementById('spec-hospital').checked) specialties.push('hospital');
      if (document.getElementById('spec-digital').checked) specialties.push('digital');
      if (document.getElementById('spec-errands').checked) specialties.push('errands');
    }

    try {
      errorEl.textContent = '';
      await API.register({
        name, email, password, role, phone, relativePhone, address, specialties
      });
      
      this.showToast('Registration successful! Please login.', 'success');
      this.showPage('login-page');
      document.getElementById('login-email').value = email;
      document.getElementById('login-password').value = password;
    } catch (error) {
      errorEl.textContent = error.message;
      this.showToast(error.message, 'danger');
    }
  },

  toggleRegisterRole() {
    const role = document.getElementById('reg-role').value;
    const seniorFields = document.getElementById('senior-only-fields');
    const helperFields = document.getElementById('helper-only-fields');

    if (role === 'senior') {
      seniorFields.classList.remove('hidden');
      helperFields.classList.add('hidden');
      document.getElementById('reg-relative-phone').required = true;
    } else if (role === 'helper') {
      seniorFields.classList.add('hidden');
      helperFields.classList.remove('hidden');
      document.getElementById('reg-relative-phone').required = false;
    } else {
      seniorFields.classList.add('hidden');
      helperFields.classList.add('hidden');
      document.getElementById('reg-relative-phone').required = false;
    }
  },

  // --- DASHBOARD ROUTER ---
  async renderDashboard() {
    this.showPage('dashboard-page');
    
    document.getElementById('user-profile-name').textContent = this.state.currentUser.name;
    document.getElementById('user-profile-role').textContent = this.state.currentUser.role.toUpperCase();

    const sidebarUl = document.getElementById('sidebar-navigation-items');
    sidebarUl.innerHTML = '';

    const role = this.state.currentUser.role;
    if (role === 'senior') {
      sidebarUl.innerHTML = `
        <li class="active" data-tab="dashboard" onclick="App.switchTab('dashboard')">🏠 Senior Dashboard</li>
        <li data-tab="create-request" onclick="App.switchTab('create-request')">➕ Request Help</li>
        <li data-tab="chat-assistant" onclick="App.switchTab('chat-assistant')">🤖 Talk to Bridgey (Chatbot)</li>
      `;
      this.state.activeTab = 'dashboard';
    } else if (role === 'helper') {
      sidebarUl.innerHTML = `
        <li class="active" data-tab="dashboard" onclick="App.switchTab('dashboard')">💼 Jobs Dashboard</li>
        <li data-tab="helper-rewards" onclick="App.switchTab('helper-rewards')">🎖️ Rewards & Badges</li>
      `;
      this.state.activeTab = 'dashboard';
    } else if (role === 'admin') {
      sidebarUl.innerHTML = `
        <li class="active" data-tab="dashboard" onclick="App.switchTab('dashboard')">🖥️ Admin Dashboard</li>
        <li data-tab="admin-safety" onclick="App.switchTab('admin-safety')">⚠️ Safety Audit logs</li>
      `;
      this.state.activeTab = 'dashboard';
    }

    this.renderTabContent();
  },

  async renderTabContent() {
    const mainContent = document.getElementById('dashboard-main-content');
    mainContent.innerHTML = '<div class="spinner-large"></div>';

    const role = this.state.currentUser.role;
    const tab = this.state.activeTab;

    try {
      if (tab === 'dashboard') {
        if (role === 'senior') {
          await this.loadSeniorDashboard(mainContent);
        } else if (role === 'helper') {
          await this.loadHelperDashboard(mainContent);
        } else if (role === 'admin') {
          await this.loadAdminDashboard(mainContent);
        }
      } else if (tab === 'create-request') {
        this.renderCreateRequestForm(mainContent);
      } else if (tab === 'chat-assistant') {
        this.renderChatBotInterface(mainContent);
      } else if (tab === 'helper-rewards') {
        await this.loadHelperRewards(mainContent);
      } else if (tab === 'admin-safety') {
        await this.loadAdminSafetyReports(mainContent);
      }
    } catch (error) {
      mainContent.innerHTML = `<div class="error-panel">Error loading content: ${error.message}</div>`;
    }
  },

  // --- SENIOR SERVICES ---
  async loadSeniorDashboard(container) {
    const reqs = await API.getRequests('senior', this.state.currentUser.id);
    this.state.requests = reqs;

    let requestsListHtml = '';
    if (reqs.length === 0) {
      requestsListHtml = `
        <div class="empty-state">
          <p>You have not created any requests yet.</p>
          <button class="btn btn-primary" onclick="App.switchTab('create-request')">Create Your First Request</button>
        </div>
      `;
    } else {
      requestsListHtml = `
        <div class="requests-grid">
          ${reqs.map(r => Components.requestCard(r, 'senior', this.state.currentUser.id)).join('')}
        </div>
      `;
    }

    container.innerHTML = `
      <div class="tab-header">
        <h2>Your Assistance Requests</h2>
        <button class="btn btn-primary btn-sm" onclick="App.switchTab('create-request')">➕ New Request</button>
      </div>
      ${requestsListHtml}
    `;
  },

  renderCreateRequestForm(container, prefillData = null) {
    container.innerHTML = `
      <div class="form-container card">
        <h2>Create an Assistance Request</h2>
        <p class="form-instructions text-muted">Submit details of what you need. A rule-based calculator will determine reward points based on task category, urgency, and duration.</p>
        <form id="create-request-form" onsubmit="App.handleCreateRequest(event)">
          <div class="form-group">
            <label for="req-title">Task Title</label>
            <input type="text" id="req-title" placeholder="e.g. Help carrying groceries or Doctor appointment accompaniment" value="${prefillData ? prefillData.title : ''}" required />
          </div>

          <div class="form-group">
            <label for="req-category">Category</label>
            <select id="req-category" onchange="App.recalculateEstimatedPoints()" required>
              <option value="hospital" ${prefillData && prefillData.category === 'hospital' ? 'selected' : ''}>🏥 Hospital / Doctor Visit Support (+15 pts complexity bonus)</option>
              <option value="digital" ${prefillData && prefillData.category === 'digital' ? 'selected' : ''}>💻 Digital Device / Smartphone Training (+10 pts complexity bonus)</option>
              <option value="errands" ${prefillData && prefillData.category === 'errands' ? 'selected' : ''}>🛒 Errand / Shopping / General companionship (+5 pts complexity bonus)</option>
            </select>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label for="req-datetime">Preferred Date & Time</label>
              <input type="datetime-local" id="req-datetime" onchange="App.recalculateEstimatedPoints()" required />
            </div>
            <div class="form-group">
              <label for="req-duration">Estimated Hours</label>
              <input type="number" id="req-duration" min="1" max="8" value="${prefillData ? prefillData.duration : '2'}" onchange="App.recalculateEstimatedPoints()" required />
            </div>
          </div>

          <div class="form-group">
            <label for="req-location">Meetup Location Address</label>
            <input type="text" id="req-location" placeholder="Full address or landmark details" required />
          </div>

          <div class="form-group">
            <label for="req-desc">Detailed Description</label>
            <textarea id="req-desc" rows="4" placeholder="Explain how the helper can best assist you. (e.g. Please bring an umbrella, or I walk slowly and need arm support...)" required>${prefillData ? prefillData.description : ''}</textarea>
          </div>

          <div class="points-estimator-banner">
            ⚙️ Est. Reward Points: <strong id="estimated-points">20</strong> Points
            <span class="points-breakdown text-sm">(Base: 10 pts/hr + Complexity bonus + Urgency bonus if scheduled today)</span>
          </div>

          <button type="submit" class="btn btn-primary btn-block">Broadcast Request to Helpers</button>
        </form>
      </div>
    `;

    this.recalculateEstimatedPoints();
  },

  recalculateEstimatedPoints() {
    const category = document.getElementById('req-category').value;
    const duration = parseInt(document.getElementById('req-duration').value) || 0;
    const datetimeVal = document.getElementById('req-datetime').value;

    let points = duration * 10;
    if (category === 'hospital') points += 15;
    else if (category === 'digital') points += 10;
    else if (category === 'errands') points += 5;

    if (datetimeVal) {
      const reqTime = new Date(datetimeVal).getTime();
      const now = new Date().getTime();
      const hoursDiff = (reqTime - now) / (1000 * 60 * 60);
      if (hoursDiff > 0 && hoursDiff < 12) {
        points += 20; // Urgency bonus
      }
    }

    const estPointsSpan = document.getElementById('estimated-points');
    if (estPointsSpan) estPointsSpan.textContent = points;
  },

  async handleCreateRequest(event) {
    event.preventDefault();
    const title = document.getElementById('req-title').value;
    const category = document.getElementById('req-category').value;
    const datetime = document.getElementById('req-datetime').value;
    const duration = document.getElementById('req-duration').value;
    const location = document.getElementById('req-location').value;
    const description = document.getElementById('req-desc').value;

    try {
      await API.createRequest({
        seniorId: this.state.currentUser.id,
        title,
        category,
        datetime,
        duration,
        location,
        description
      });

      this.showToast('Request created and points calculated!', 'success');
      this.switchTab('dashboard');
    } catch (error) {
      this.showToast(error.message, 'danger');
    }
  },

  // --- MATCHING MODAL HANDLERS ---
  async showAiMatches(requestId) {
    const modal = document.getElementById('app-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');

    modalTitle.textContent = "⚙️ Rule-Based Helper Matchmaking Engine";
    modalBody.innerHTML = '<div class="spinner-large"></div>';
    modal.classList.remove('hidden');

    try {
      const matches = await API.getAIMatches(requestId);
      modalBody.innerHTML = Components.aiMatchModal(matches, requestId);
    } catch (error) {
      modalBody.innerHTML = `<p class="error-panel">${error.message}</p>`;
    }
  },

  closeModal() {
    document.getElementById('app-modal').classList.add('hidden');
  },

  async assignHelper(requestId, helperId) {
    try {
      await API.acceptRequest(requestId, helperId);
      this.closeModal();
      this.showToast('Helper successfully selected and notified!', 'success');
      this.renderTabContent();
    } catch (error) {
      this.showToast(error.message, 'danger');
    }
  },

  // --- CHATBOT ASSISTANT ---
  renderChatBotInterface(container) {
    container.innerHTML = `
      <div class="chatbot-container card">
        <div class="chatbot-header">
          <div class="bot-avatar">🤖</div>
          <div class="bot-details">
            <h3>Bridgey</h3>
            <span class="status-indicator online">Rule-Based Chatbot Companion</span>
          </div>
        </div>
        <div class="chatbot-messages" id="chatbot-messages-box">
          <div class="chat-message bot">
            Hello! I am <strong>Bridgey</strong>, your chatbot assistant. Tell me what you need assistance with!
            <div class="chat-examples">
              <span onclick="App.sendQuickChat('I need a helper to go to the hospital with me tomorrow')">🏥 Hospital Visit</span>
              <span onclick="App.sendQuickChat('How do I learn online netbanking?')">💻 Netbanking Help</span>
              <span onclick="App.sendQuickChat('I feel lonely and want someone to chat with')">☕ Tea & Chat</span>
            </div>
          </div>
        </div>
        <div class="chatbot-input-area">
          <input type="text" id="chat-input-field" placeholder="Ask Bridgey to write a task for you... (e.g. I want to buy medicines)" onkeypress="if(event.key === 'Enter') App.sendChatbotText()"/>
          <button class="btn btn-primary" onclick="App.sendChatbotText()">Send</button>
        </div>
      </div>
    `;
    const box = document.getElementById('chatbot-messages-box');
    box.scrollTop = box.scrollHeight;
  },

  sendQuickChat(text) {
    document.getElementById('chat-input-field').value = text;
    this.sendChatbotText();
  },

  async sendChatbotText() {
    const input = document.getElementById('chat-input-field');
    const msgText = input.value.trim();
    if (!msgText) return;

    const msgBox = document.getElementById('chatbot-messages-box');
    const userMsgDiv = document.createElement('div');
    userMsgDiv.className = 'chat-message user';
    userMsgDiv.textContent = msgText;
    msgBox.appendChild(userMsgDiv);
    input.value = '';
    
    msgBox.scrollTop = msgBox.scrollHeight;

    const typingDiv = document.createElement('div');
    typingDiv.className = 'chat-message bot typing';
    typingDiv.innerHTML = '<span class="dot-typing"></span><span class="dot-typing"></span><span class="dot-typing"></span>';
    msgBox.appendChild(typingDiv);
    msgBox.scrollTop = msgBox.scrollHeight;

    try {
      const response = await API.sendChatbotMessage(msgText, this.state.currentUser.id);
      typingDiv.remove();

      const botMsgDiv = document.createElement('div');
      botMsgDiv.className = 'chat-message bot';
      
      let replyHtml = response.text;
      if (response.suggestedTask) {
        const taskDataStr = encodeURIComponent(JSON.stringify(response.suggestedTask));
        replyHtml += `
          <div class="chat-suggested-card">
            <strong>📋 Suggested Request Draft (Rule-Based)</strong>
            <p>Title: ${response.suggestedTask.title}</p>
            <button class="btn btn-accent btn-xs" onclick="App.prefillAndOpenTask('${taskDataStr}')">
              Quick Setup This Request
            </button>
          </div>
        `;
      }
      botMsgDiv.innerHTML = replyHtml;
      msgBox.appendChild(botMsgDiv);
      msgBox.scrollTop = msgBox.scrollHeight;
    } catch (error) {
      typingDiv.remove();
      const errDiv = document.createElement('div');
      errDiv.className = 'chat-message bot text-danger';
      errDiv.textContent = `Error: ${error.message}`;
      msgBox.appendChild(errDiv);
    }
  },

  prefillAndOpenTask(encodedTask) {
    const task = JSON.parse(decodeURIComponent(encodedTask));
    this.switchTab('create-request');
    this.renderCreateRequestForm(document.getElementById('dashboard-main-content'), task);
  },

  // --- HELPER SERVICES ---
  async loadHelperDashboard(container) {
    const reqs = await API.getRequests('helper', this.state.currentUser.id);
    this.state.requests = reqs;

    const acceptedJobs = reqs.filter(r => r.helperId === this.state.currentUser.id);
    const availableJobs = reqs.filter(r => r.status === 'pending');

    let acceptedJobsHtml = acceptedJobs.length === 0 
      ? '<p class="text-muted py-2">You haven\'t accepted any active jobs yet.</p>' 
      : `<div class="requests-grid">${acceptedJobs.map(r => Components.requestCard(r, 'helper', this.state.currentUser.id)).join('')}</div>`;

    let availableJobsHtml = availableJobs.length === 0
      ? '<p class="text-muted py-2">No new assistance requests available in your area at the moment.</p>'
      : `<div class="requests-grid">${availableJobs.map(r => Components.requestCard(r, 'helper', this.state.currentUser.id)).join('')}</div>`;

    container.innerHTML = `
      <div class="tab-header">
        <h2>Assistance Tasks Dashboard</h2>
      </div>

      <div class="helper-dashboard-section">
        <h3 class="section-title">📂 Active Assigned Duties</h3>
        ${acceptedJobsHtml}
      </div>

      <div class="helper-dashboard-section" style="margin-top: 30px;">
        <h3 class="section-title">🔎 Available Requests Nearby</h3>
        ${availableJobsHtml}
      </div>
    `;
  },

  async loadHelperRewards(container) {
    const stats = await API.getHelperStats(this.state.currentUser.id);
    container.innerHTML = `
      <div class="tab-header">
        <h2>Your Rewards & Milestones</h2>
      </div>
      ${Components.helperStatPanel(stats)}
    `;
  },

  async acceptTask(requestId) {
    try {
      await API.acceptRequest(requestId, this.state.currentUser.id);
      this.showToast('You have accepted this task successfully!', 'success');
      this.renderTabContent();
    } catch (error) {
      this.showToast(error.message, 'danger');
    }
  },

  async updateStatus(requestId, newStatus) {
    try {
      await API.updateRequestStatus(requestId, newStatus);
      this.showToast(`Task status updated to: ${newStatus.replace('_', ' ')}`, 'success');
      this.renderTabContent();
    } catch (error) {
      this.showToast(error.message, 'danger');
    }
  },

  async triggerEmergency(requestId) {
    const confirmed = confirm("⚠️ CRITICAL WARNING: You are triggering an EMERGENCY SOS ALERT! This will immediately notify family members and local admins. Do you wish to proceed?");
    if (!confirmed) return;

    try {
      await API.triggerSOS(requestId);
      this.showToast("🚨 SOS Emergency broadcasted to contacts! Help is en route.", "danger");
      this.renderTabContent();
    } catch (error) {
      this.showToast(error.message, "danger");
    }
  },

  // --- ADMIN SERVICES ---
  async loadAdminDashboard(container) {
    const reqs = await API.getRequests('admin');
    this.state.requests = reqs;

    const activeSos = reqs.filter(r => r.sosTriggered);
    const regularTasks = reqs.filter(r => !r.sosTriggered);

    let sosHtml = '';
    if (activeSos.length > 0) {
      sosHtml = `
        <div class="admin-emergency-alert-box animate-pulse">
          <h3>🚨 ACTIVE EMERGENCY SOS ALERTS (${activeSos.length})</h3>
          <div class="requests-grid">
            ${activeSos.map(r => Components.requestCard(r, 'admin', this.state.currentUser.id)).join('')}
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="tab-header">
        <h2>Central Administration Control Panel</h2>
      </div>
      
      ${sosHtml}

      <div class="admin-dashboard-section" style="margin-top: 20px;">
        <h3>📋 General System Requests</h3>
        <div class="requests-grid">
          ${regularTasks.length === 0 ? '<p>No activities on the platform yet.</p>' : regularTasks.map(r => Components.requestCard(r, 'admin', this.state.currentUser.id)).join('')}
        </div>
      </div>
    `;
  },

  async resolveEmergency(requestId) {
    try {
      await API.resolveSOS(requestId);
      this.showToast("Emergency SOS flag cleared.", "success");
      this.renderTabContent();
    } catch (error) {
      this.showToast(error.message, "danger");
    }
  },

  async loadAdminSafetyReports(container) {
    const reports = await API.getSentimentReport();
    
    let reportsHtml = '';
    if (reports.length === 0) {
      reportsHtml = `<p class="text-muted text-center py-4">No reviews have been flagged by the keyword safety monitor yet.</p>`;
    } else {
      reportsHtml = `
        <div class="reports-grid">
          ${reports.map(r => Components.adminReportCard(r)).join('')}
        </div>
      `;
    }

    container.innerHTML = `
      <div class="tab-header">
        <h2>Safety & Sentiment Audit Logs (Keyword Scan)</h2>
        <span class="badge badge-info">Powered by Rule-Based Text Scanner</span>
      </div>
      <p class="text-muted">The rule engine automatically parses feedback descriptions. Positive ratings are skipped, while comments triggering high-risk keywords (e.g. unsafe, late, stole) are flagged for supervisor intervention.</p>
      ${reportsHtml}
    `;
  },

  async resolveAdminReport(feedbackId, action) {
    this.showToast(`Action '${action}' applied to feedback report ${feedbackId}.`, 'success');
    this.renderTabContent();
  },

  // --- FEEDBACK RATING MODAL ---
  showFeedbackModal(requestId) {
    const modal = document.getElementById('app-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');

    modalTitle.textContent = "⭐ Rate Assistance Service";
    modalBody.innerHTML = Components.feedbackModal(requestId);
    modal.classList.remove('hidden');
  },

  async submitFeedbackForm(event, requestId) {
    event.preventDefault();
    const ratings = document.getElementsByName('rating');
    let ratingValue = 5;
    for (let r of ratings) {
      if (r.checked) {
        ratingValue = r.value;
        break;
      }
    }

    const comment = document.getElementById('feedback-comment').value;

    try {
      await API.submitFeedback(requestId, this.state.currentUser.id, ratingValue, comment);
      this.closeModal();
      this.showToast('Review submitted! Safety monitor completed text parsing.', 'success');
      this.renderTabContent();
    } catch (error) {
      this.showToast(error.message, 'danger');
    }
  },

  // --- UTILS: TOAST NOTIFICATIONS ---
  showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type} animate-slide-in`;
    toast.textContent = message;

    container.appendChild(toast);
    
    setTimeout(() => {
      toast.classList.add('animate-slide-out');
      toast.addEventListener('transitionend', () => toast.remove());
    }, 4000);
  },

  // --- ACCESSIBILITY CONTROLS ---
  bindAccessibilityControls() {
    document.getElementById('theme-toggle-std').addEventListener('click', () => this.setThemeMode('standard'));
    document.getElementById('theme-toggle-dark').addEventListener('click', () => this.setThemeMode('dark'));
    document.getElementById('theme-toggle-senior').addEventListener('click', () => this.setThemeMode('senior-contrast'));

    document.getElementById('text-size-decrease').addEventListener('click', () => this.adjustTextSize(-10));
    document.getElementById('text-size-increase').addEventListener('click', () => this.adjustTextSize(10));
    document.getElementById('text-size-reset').addEventListener('click', () => this.adjustTextSize(0));
  },

  setThemeMode(mode) {
    this.state.contrastMode = mode;
    
    document.body.classList.remove('dark-theme', 'senior-contrast-theme');

    if (mode === 'dark') {
      document.body.classList.add('dark-theme');
    } else if (mode === 'senior-contrast') {
      document.body.classList.add('senior-contrast-theme');
    }

    document.querySelectorAll('.accessibility-btn').forEach(btn => btn.classList.remove('active'));
    
    let activeBtnId = 'theme-toggle-std';
    if (mode === 'dark') activeBtnId = 'theme-toggle-dark';
    if (mode === 'senior-contrast') activeBtnId = 'theme-toggle-senior';

    const activeBtn = document.getElementById(activeBtnId);
    if (activeBtn) activeBtn.classList.add('active');

    this.showToast(`Theme changed to: ${mode.replace('-', ' ')} mode`, 'info');
  },

  adjustTextSize(change) {
    if (change === 0) {
      this.state.textSize = 100;
    } else {
      this.state.textSize = Math.max(80, Math.min(150, this.state.textSize + change));
    }

    document.documentElement.style.fontSize = `${this.state.textSize}%`;
    document.getElementById('current-font-size').textContent = `${this.state.textSize}%`;
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
