import axios from "axios";
import Cookies from "js-cookie";
import type { Me } from "./types";

const API_BASE_URL = "";
export { API_BASE_URL };

// Server lives on :3000 in dev (Vite proxies /api and /uploads).
// API calls live under /api; media uploads are served from /uploads, which is
// also namespaced lower in the URL (not under /api).
export const API = axios.create({ baseURL: "/api" });

API.interceptors.request.use((config) => {
  const token = Cookies.get("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const getPackages = async (params?: { tag?: string; search?: string }) => {
  const res = await API.get("/packages", { params });
  return res.data;
};

export const getGuides = async () => {
  const res = await API.get("/guides");
  return res.data;
};

// The caller's own record, including guide-application status. Kept off the JWT
// because that status changes server-side without the token changing.
export const getMe = async (): Promise<Me> => {
  const res = await API.get("/auth/me");
  return res.data;
};

interface ApiErrorBody {
  response?: { data?: { message?: string } };
}

export const apiErrorMessage = (err: unknown, fallback: string) => {
  const e = err as ApiErrorBody;
  return e.response?.data?.message || fallback;
};