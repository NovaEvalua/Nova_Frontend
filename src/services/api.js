import axios from "axios";

const origin = import.meta.env.VITE_API_ORIGIN;
const baseURL =
  import.meta.env.VITE_API_BASE_URL ||
  (origin ? `${origin}/api` : "http://localhost:3000/api");

const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach bearer token if available
api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem("access_token") || localStorage.getItem("token");
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (e) {
    void e;
  }
  return config;
});

export default api;
