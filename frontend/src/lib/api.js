export const API_URL = (
  import.meta.env.VITE_API_URL ?? "http://localhost:3001"
).replace(/\/+$/, "");

export const API_MEMORIES_URL = `${API_URL}/memories`;
export const API_TASKS_URL = `${API_URL}/tasks`;
