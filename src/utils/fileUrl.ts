import { api } from "../api/axios";

export const fileUrl = (path?: string) => {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;

  // Normalize leading slashes, then resolve against axios baseURL
  const cleaned = path.replace(/^\/+/, ""); // "uploads/..."
  const base = api.defaults.baseURL || window.location.origin;

  return new URL(cleaned, base).toString();
};