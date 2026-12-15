// Đổi URL này thành địa chỉ backend thật khi triển khai (vd: https://api.locapp.vn hoặc để trống /api khi chạy cùng host)
export const API_BASE = import.meta.env.VITE_API_BASE || "/api";

async function request(path, { method = "GET", token, body } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || "Có lỗi xảy ra, vui lòng thử lại.");
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

export const authApi = {
  checkEmail: (email) =>
    request(`/auth/check-email?email=${encodeURIComponent(email)}`),
  register: (name, email, password) =>
    request("/auth/register", { method: "POST", body: { name, email, password } }),
  login: (email, password) =>
    request("/auth/login", { method: "POST", body: { email, password } }),
  me: (token) => request("/auth/me", { token }),
  updateProfile: (token, data) =>
    request("/auth/profile", { method: "PUT", token, body: data }),
  changePassword: (token, data) =>
    request("/auth/change-password", { method: "PUT", token, body: data }),
  sendSocialOtp: (email, provider) =>
    request("/auth/social/send-otp", { method: "POST", body: { email, provider } }),
  verifySocialOtp: (email, code, provider) =>
    request("/auth/social/verify-otp", { method: "POST", body: { email, code, provider } }),
  getOAuthConfig: () => request("/auth/oauth-config"),
  socialDirectLogin: ({ email, name, avatar, provider }) =>
    request("/auth/social-login", { method: "POST", body: { email, name, avatar, provider } }),
  clearData: (token) =>
    request("/auth/clear-data", { method: "POST", token }),
};

export const transactionsApi = {
  list: (token) => request("/transactions", { token }),
  create: (token, tx) => request("/transactions", { method: "POST", token, body: tx }),
  update: (token, id, tx) => request(`/transactions/${id}`, { method: "PUT", token, body: tx }),
  remove: (token, id) => request(`/transactions/${id}`, { method: "DELETE", token }),
};

export const budgetsApi = {
  list: (token) => request("/budgets", { token }),
  update: (token, category, limit) =>
    request("/budgets", { method: "PUT", token, body: { category, limit } }),
};

export const chatApi = {
  send: (token, { messages, systemPrompt, actionContext }) =>
    request("/chat", { method: "POST", token, body: { messages, systemPrompt, actionContext } }),

  sendStream: async (token, { messages, systemPrompt, actionContext }, onChunk) => {
    const res = await fetch(`${API_BASE}/chat/stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ messages, systemPrompt, actionContext }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Không thể kết nối với AI.");
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let fullReply = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop();

      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed === "data: [DONE]") {
          return fullReply;
        }
        if (trimmed.startsWith("data: ")) {
          try {
            const data = JSON.parse(trimmed.slice(6));
            if (data.error) {
              throw new Error(data.error);
            }
            if (data.text) {
              fullReply += data.text;
              if (onChunk) onChunk(data.text, fullReply);
            }
          } catch (e) {
            if (e.message && e.message !== "Unexpected end of JSON input") {
              throw e;
            }
          }
        }
      }
    }

    return fullReply;
  },
};

export const multimodalApi = {
  // Phân tích câu lệnh văn bản tự nhiên / voice transcript kèm ngữ cảnh giao dịch gần nhất
  parseText: (token, text, lastTransaction = null) =>
    request("/multimodal/text", { method: "POST", token, body: { text, lastTransaction } }),

  // Phân tích hình ảnh hóa đơn / ảnh chuyển khoản (dùng FormData)
  parseImage: async (token, file) => {
    const formData = new FormData();
    formData.append("image", file);
    const res = await fetch(`${API_BASE}/multimodal/image`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Có lỗi xảy ra khi phân tích hình ảnh.");
    return data;
  },
};

export const settingsApi = {
  get: (token) => request("/settings", { token }),
  update: (token, settings) =>
    request("/settings", { method: "PUT", token, body: settings }),
};

export const remindersApi = {
  status: (token) => request("/reminders/status", { token }),
  updateSettings: (token, settings) =>
    request("/reminders/settings", { method: "PUT", token, body: settings }),
  analyze: (token) =>
    request("/reminders/analyze", { method: "POST", token }),
  reportInteraction: (token, action) =>
    request("/reminders/interaction", { method: "POST", token, body: { action } }),
};

export const personalizationApi = {
  get: (token) => request("/personalization", { token }),
  updateProfile: (token, profile) =>
    request("/personalization/profile", { method: "PUT", token, body: profile }),
  addMemory: (token, { category, fact }) =>
    request("/personalization/memories", { method: "POST", token, body: { category, fact } }),
  deleteMemory: (token, id) =>
    request(`/personalization/memories/${id}`, { method: "DELETE", token }),
  clearMemories: (token) =>
    request("/personalization/memories", { method: "DELETE", token }),
  getAiProfile: (token) => request("/personalization/ai-profile", { token }),
  saveAiProfile: (token, ai_user_profile) =>
    request("/personalization/ai-profile", { method: "PUT", token, body: { ai_user_profile } }),
  extractBehaviorMemories: (token, { summaryText = "", force = false } = {}) =>
    request("/personalization/ai-profile/extract", { method: "POST", token, body: { summaryText, force } }),
};

export const knowledgeApi = {
  list: (token) => request("/knowledge", { token }),
  create: (token, item) => request("/knowledge", { method: "POST", token, body: item }),
  upload: async (token, file, title) => {
    const formData = new FormData();
    formData.append("file", file);
    if (title) formData.append("title", title);
    const res = await fetch(`${API_BASE}/knowledge/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Có lỗi xảy ra khi tải tài liệu.");
    return data;
  },
  toggle: (token, id) => request(`/knowledge/${id}/toggle`, { method: "PATCH", token }),
  remove: (token, id) => request(`/knowledge/${id}`, { method: "DELETE", token }),
};

export const weeklyReportsApi = {
  list: (token) => request("/weekly-reports", { token }),
  acknowledge: (token, week_id) =>
    request("/weekly-reports/acknowledge", { method: "POST", token, body: { week_id } }),
  getInsights: (token, { week_id, summary, forceRefresh = false }) =>
    request("/weekly-reports/insights", {
      method: "POST",
      token,
      body: { week_id, summary, forceRefresh },
    }),
};

export const weeklyMilestonesApi = {
  list: (token) => request("/weekly-milestones", { token }),
  sync: (token, items) =>
    request("/weekly-milestones/sync", { method: "PUT", token, body: { items } }),
  confirmNoSpend: (token, day_date) =>
    request("/weekly-milestones/no-spend", { method: "POST", token, body: { day_date } }),
  reset: (token) => request("/weekly-milestones", { method: "DELETE", token }),
};

export const virtualDeductionsApi = {
  list: (token) => request("/virtual-deductions", { token }),
  create: (token, payload) =>
    request("/virtual-deductions", { method: "POST", token, body: payload }),
  update: (token, id, payload) =>
    request(`/virtual-deductions/${id}`, { method: "PUT", token, body: payload }),
  remove: (token, id) =>
    request(`/virtual-deductions/${id}`, { method: "DELETE", token }),
  pay: (token, id, actual_amount) =>
    request(`/virtual-deductions/${id}/pay`, { method: "POST", token, body: { actual_amount } }),
  detectAI: (token, payload) =>
    request("/virtual-deductions/detect-ai", { method: "POST", token, body: payload }),
  dismissAI: (token, { id, name }) =>
    request("/virtual-deductions/dismiss-ai", { method: "POST", token, body: { id, name } }),
};

export const budgetPlanApi = {
  get: (token) => request("/budget-plan", { token }),
  savePlan: (token, payload) =>
    request("/budget-plan", { method: "PUT", token, body: payload }),
  depositSavings: (token, payload) =>
    request("/budget-plan/savings/deposit", { method: "POST", token, body: payload }),
  withdrawSavings: (token, payload) =>
    request("/budget-plan/savings/withdraw", { method: "POST", token, body: payload }),
  getGoals: (token) => request("/budget-plan/goals", { token }),
  createGoal: (token, payload) =>
    request("/budget-plan/goals", { method: "POST", token, body: payload }),
  allocateGoal: (token, id, amount) =>
    request(`/budget-plan/goals/${id}/allocate`, { method: "POST", token, body: { amount } }),
  transferGoal: (token, payload) =>
    request("/budget-plan/goals/transfer", { method: "POST", token, body: payload }),
  disburseGoal: (token, id) =>
    request(`/budget-plan/goals/${id}/disburse`, { method: "POST", token }),
  deleteGoal: (token, id) =>
    request(`/budget-plan/goals/${id}`, { method: "DELETE", token }),
};


