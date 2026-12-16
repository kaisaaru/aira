export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3001"
).replace(/\/+$/, "");

export const API_MEMORIES_URL =
  import.meta.env.VITE_MEMORIES_API_URL || `${API_BASE_URL}/memories`;
