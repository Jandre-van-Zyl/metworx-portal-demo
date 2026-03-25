// frontend/src/api/client.ts
import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5001/api",
  withCredentials: false,
});

export function attachInterceptors(
  getToken: () => string | null,
  onUnauthorized: () => void,
  onAnyError?: (message: string, status?: number) => void
): () => void {
  let unauthorizedHandled = false;

  const requestId = api.interceptors.request.use((config) => {
    const token = getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  const responseId = api.interceptors.response.use(
    (res) => res,
    (err) => {
      const status = err?.response?.status;
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Unexpected error. Please try again.";

      if (status === 401) {
        // Only handle unauthorized once to prevent multiple toasts
        if (!unauthorizedHandled) {
          unauthorizedHandled = true;
          onAnyError?.("Session expired. Please sign in again.", status);
          onUnauthorized();
          
          // Reset flag after a short delay to allow future 401s to be handled
          setTimeout(() => {
            unauthorizedHandled = false;
          }, 1000);
        }
      } else {
        onAnyError?.(msg, status);
      }

      return Promise.reject(err);
    }
  );

  return () => {
    api.interceptors.request.eject(requestId);
    api.interceptors.response.eject(responseId);
  };
}

export function mockResponse<T>(data: T, delay = 200): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(data), delay));
}

export const apiClient = api;
export default api;
