const API_BASE = '/api';

function getAuthHeaders() {
  const token = localStorage.getItem('safeguard_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
}

async function handleResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errorMsg = data.error || data.message || `Request failed with status ${response.status}`;
    throw new Error(errorMsg);
  }
  return data;
}

export const api = {
  // Auth
  async register({ full_name, email, password, phone }) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ full_name, email, password, phone })
    });
    return handleResponse(res);
  },

  async login({ email, password }) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return handleResponse(res);
  },

  async getMe() {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  },

  // Contacts
  async getContacts() {
    const res = await fetch(`${API_BASE}/contacts`, {
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  },

  async createContact(contactData) {
    const res = await fetch(`${API_BASE}/contacts`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(contactData)
    });
    return handleResponse(res);
  },

  async updateContact(id, contactData) {
    const res = await fetch(`${API_BASE}/contacts/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(contactData)
    });
    return handleResponse(res);
  },

  async deleteContact(id) {
    const res = await fetch(`${API_BASE}/contacts/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  },

  async toggleContact(id) {
    const res = await fetch(`${API_BASE}/contacts/${id}/toggle`, {
      method: 'PATCH',
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  },

  // Sessions
  async getActiveSession() {
    const res = await fetch(`${API_BASE}/sessions/active`, {
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  },

  async startSession(sessionData) {
    const res = await fetch(`${API_BASE}/sessions/start`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(sessionData)
    });
    return handleResponse(res);
  },

  async confirmCheckIn(sessionId) {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/checkin`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  },

  async sendLocation(sessionId, { latitude, longitude, accuracy }) {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/location`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ latitude, longitude, accuracy })
    });
    return handleResponse(res);
  },

  async triggerManualSos(sessionId, { latitude, longitude, accuracy } = {}) {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/sos`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ latitude, longitude, accuracy })
    });
    return handleResponse(res);
  },

  async quickSos({ latitude, longitude, accuracy } = {}) {
    const res = await fetch(`${API_BASE}/sos/quick-trigger`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ latitude, longitude, accuracy })
    });
    return handleResponse(res);
  },

  async resolveEmergency(sessionId, notes = '') {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/resolve`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ notes })
    });
    return handleResponse(res);
  },

  async cancelSession(sessionId) {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/cancel`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  },

  // Emergency Public Viewer (Token authenticated)
  async getEmergencyView(token) {
    const res = await fetch(`${API_BASE}/emergency-view/${token}`);
    return handleResponse(res);
  },

  // History & Timeline
  async getHistory() {
    const res = await fetch(`${API_BASE}/history`, {
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  },

  async getTimeline(sessionId) {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/timeline`, {
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  },

  // Demo Suite
  async fastForwardCheckIn() {
    const res = await fetch(`${API_BASE}/demo/fast-forward-checkin`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  },

  async simulateMissedCheckIn() {
    const res = await fetch(`${API_BASE}/demo/simulate-missed-checkin`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  },

  async getDemoNotifications() {
    const res = await fetch(`${API_BASE}/demo/notifications`, {
      headers: getAuthHeaders()
    });
    return handleResponse(res);
  }
};
