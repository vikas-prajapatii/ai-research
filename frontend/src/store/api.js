import axios from "axios";
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1",
  timeout: 20000,
});
const PUBLIC_AUTH_URLS = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/google",
  "/auth/verify-email",
  "/auth/resend-otp",
  "/auth/forgot-password",
  "/auth/reset-password",
]);

export function setupApi(store) {
  api.interceptors.request.use((config) => {
    const token = store.getState().auth.accessToken;
    if (token && !PUBLIC_AUTH_URLS.has(config.url))
      config.headers.Authorization = `Bearer ${token}`;
    return config;
  });
  api.interceptors.response.use(
    (response) => response,
    (error) => {
      const token = store.getState().auth.accessToken;
      if (
        error.response?.status === 401 &&
        !error.config?.deferSessionExpiry &&
        !(error.config?.url === "/auth/change-password" && error.response?.data?.error?.code === "INVALID_CREDENTIALS") &&
        token &&
        error.config?.headers?.get("Authorization") === `Bearer ${token}`
      )
        store.dispatch({ type: "auth/clearCredentials" });
      return Promise.reject(error);
    },
  );
}
export function errorPayload(error) {
  return {
    status:
      error.response?.status ||
      (axios.isCancel(error)
        ? "CANCELLED"
        : ["ECONNABORTED", "ETIMEDOUT"].includes(error.code)
          ? "TIMEOUT_ERROR"
          : "FETCH_ERROR"),
    data: error.response?.data || null,
    message:
      error.response?.data?.error?.message || error.message || "Request failed",
  };
}
export default api;
