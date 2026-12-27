// Helper komunikasi HTTP ke backend FastAPI beserta pengelolaan access token.

const TOKEN_KEY = "halomin_access_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.headers || {}),
  };

  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || "Terjadi kesalahan pada server.");
  }

  return data;
}

export async function loginRequest(username, password) {
  const data = await apiFetch("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  setToken(data.access_token);
  return data; // berisi { access_token, token_type, user }
}

export async function getMeRequest() {
  return apiFetch("/api/auth/me", { method: "GET" });
}

// API untuk integrasi chatbot
export async function askChatRequest(question) {
  return apiFetch("/api/chat", {
    method: "POST",
    body: JSON.stringify({ question }),
  });
}


// API untuk manage document
export async function getDocumentsRequest() {
  return apiFetch("/api/documents", { method: "GET" });
}

export async function uploadDocumentRequest(formData) {
  return apiFetch("/api/documents/upload", {
    method: "POST",
    body: formData,
  });
}

export async function ingestDocumentRequest(documentId) {
  return apiFetch(`/api/documents/${documentId}/ingest`, {
    method: "POST",
  });
}

export async function activateDocumentRequest(documentId) {
  return apiFetch(`/api/documents/${documentId}/activate`, {
    method: "PATCH",
  });
}

export async function deleteDocumentRequest(documentId) {
  return apiFetch(`/api/documents/${documentId}`, {
    method: "DELETE",
  });
}

export async function downloadDocumentBlob(documentId) {
  const token = getToken();
  const response = await fetch(`/api/documents/${documentId}/download`, {
    method: "GET",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.detail || "Gagal mengunduh file PDF.");
  }

  return response.blob();
}

// API untuk arsip & ekstraksi surat (letters)
export async function extractLetterRequest(formData) {
  return apiFetch("/api/letters/extract", {
    method: "POST",
    body: formData,
  });
}

export async function archiveLetterRequest(formData) {
  return apiFetch("/api/letters", {
    method: "POST",
    body: formData,
  });
}

export async function getLettersRequest(letterType = "") {
  const query = letterType ? `?letter_type=${encodeURIComponent(letterType)}` : "";
  return apiFetch(`/api/letters${query}`, { method: "GET" });
}

export async function deleteLetterRequest(letterId) {
  return apiFetch(`/api/letters/${letterId}`, {
    method: "DELETE",
  });
}

export async function downloadLetterBlob(letterId) {
  const token = getToken();
  const response = await fetch(`/api/letters/${letterId}/download`, {
    method: "GET",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.detail || "Gagal mengunduh file arsip surat.");
  }

  return response.blob();
}
