const API = {
  getToken() {
    return localStorage.getItem('agebridge_token') || '';
  },

  getHeaders() {
    const token = this.getToken();
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
  },

  async register(userData) {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    return data;
  },

  async login(email, password) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    // Store token in client localStorage on success
    if (data.token) {
      localStorage.setItem('agebridge_token', data.token);
    }
    return data;
  },

  async createRequest(requestData) {
    const res = await fetch('/api/requests', {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(requestData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create request');
    return data;
  },

  async getRequests(role, userId) {
    const params = new URLSearchParams({ role, userId });
    const res = await fetch(`/api/requests?${params}`, {
      headers: this.getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch requests');
    return data;
  },

  async acceptRequest(requestId, helperId) {
    const res = await fetch(`/api/requests/${requestId}/accept`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ helperId })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to accept task');
    return data;
  },

  async updateRequestStatus(requestId, status) {
    const res = await fetch(`/api/requests/${requestId}/status`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ status })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update status');
    return data;
  },

  async triggerSOS(requestId) {
    const res = await fetch(`/api/requests/${requestId}/sos`, {
      method: 'POST',
      headers: this.getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to trigger SOS');
    return data;
  },

  async resolveSOS(requestId) {
    const res = await fetch(`/api/requests/${requestId}/resolve-sos`, {
      method: 'POST',
      headers: this.getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to resolve SOS');
    return data;
  },

  async submitFeedback(requestId, fromId, rating, comment) {
    const res = await fetch(`/api/requests/${requestId}/feedback`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ fromId, rating, comment })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to submit feedback');
    return data;
  },

  async getHelperStats(helperId) {
    const res = await fetch(`/api/helpers/stats/${helperId}`, {
      headers: this.getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load helper statistics');
    return data;
  },

  async getAIMatches(requestId) {
    const res = await fetch(`/api/ai/match/${requestId}`, {
      headers: this.getHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to get helper matchmaking suggestions');
    return data;
  },

  async sendChatbotMessage(message, userId) {
    const res = await fetch('/api/ai/chatbot', {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ message, userId })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Chatbot error');
    return data;
  },

  async updateAvailability(helperId, isAvailable) {
    const res = await fetch('/api/helpers/availability', {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ helperId, isAvailable })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update availability status');
    return data;
  },

  async suspendUser(userId, isSuspended) {
    const res = await fetch(`/api/users/${userId}/suspend`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ isSuspended })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update user suspension status');
    return data;
  },

  async resolveFeedbackFlag(feedbackId, action) {
    const res = await fetch(`/api/feedback/${feedbackId}/resolve`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ action })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to resolve feedback safety flag');
    return data;
  }
};
