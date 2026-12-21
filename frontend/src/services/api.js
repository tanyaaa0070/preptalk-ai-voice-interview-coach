const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");

async function request(path, options = {}) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE}${normalizedPath}`;
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      (data && (data.detail || data.message)) ||
      `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return data;
}

export const api = {
  health() {
    return request("/api/health");
  },
  startInterview(payload) {
    return request("/api/interview/start", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  respondInterview(payload) {
    return request("/api/interview/respond", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  endInterview(payload) {
    return request("/api/interview/end", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  getHistory() {
    return request("/api/interview/history");
  },
  getInterview(sessionId) {
    return request(`/api/interview/${encodeURIComponent(sessionId)}`);
  },
  deleteInterview(sessionId) {
    return request(`/api/interview/${encodeURIComponent(sessionId)}`, {
      method: "DELETE",
    });
  },
};
