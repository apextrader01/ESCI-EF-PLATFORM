const API_BASE = '/api';

export const api = {
  getToken: () => localStorage.getItem('shortedge_admin_token'),
  setToken: (token: string) => localStorage.setItem('shortedge_admin_token', token),
  clearToken: () => localStorage.removeItem('shortedge_admin_token'),

  async request(endpoint: string, options: RequestInit = {}) {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers as Record<string, string> || {}),
    };

    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (res.status === 401) {
      this.clearToken();
      window.location.reload();
      throw new Error('Unauthorized');
    }

    return res;
  },

  async getJson(endpoint: string) {
    const res = await this.request(endpoint);
    return res.json();
  },

  async postJson(endpoint: string, data: any) {
    const res = await this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async patchJson(endpoint: string, data: any) {
    const res = await this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async downloadBlob(endpoint: string, filename: string) {
    const token = this.getToken();
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    if (!res.ok) throw new Error('Download failed');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};
