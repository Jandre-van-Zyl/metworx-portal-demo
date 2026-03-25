// frontend/src/providers/AuthProvider.tsx
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { attachInterceptors, api } from "../api/client";
import { useToast } from "./ToastProvider";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
} | null;

type AuthContextValue = {
  user: User;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthCtx = createContext<AuthContextValue | null>(null);

function readStoredToken(): string | null {
  const stored = localStorage.getItem("token");
  return stored && stored !== "" ? stored : null;
}

function readStoredUser(): User {
  const raw = localStorage.getItem("user");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (err) {
    console.warn("Failed to parse stored user", err);
    localStorage.removeItem("user");
    return null;
  }
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => {
    try {
      // Check if demo mode is enabled
      const isDemoMode = import.meta.env.VITE_DEMO === undefined ? true : import.meta.env.VITE_DEMO === "true";
      
      // If demo mode is enabled, clear any existing non-demo tokens to prevent conflicts
      const storedToken = readStoredToken();
      if (isDemoMode && storedToken && !storedToken.startsWith("demo.")) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        return null;
      }
      return storedToken;
    } catch (err) {
      console.warn("Failed to read stored token", err);
      return null;
    }
  });
  const [user, setUser] = useState<User>(() => {
    try {
      return readStoredUser();
    } catch (err) {
      console.warn("Failed to read stored user", err);
      return null;
    }
  });
  const [hydrating, setHydrating] = useState(true);
  const { push } = useToast();
  const demoEnabled =
    import.meta.env.VITE_DEMO === undefined
      ? true
      : import.meta.env.VITE_DEMO === "true";

  const tokenRef = useRef<string | null>(token);
  useEffect(() => {
    tokenRef.current = token;
    if (token) {
      localStorage.setItem("token", token);
    } else {
      localStorage.removeItem("token");
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      localStorage.setItem("user", JSON.stringify(user));
    } else {
      localStorage.removeItem("user");
    }
  }, [user]);

  useEffect(() => {
    setHydrating(false);
  }, []);

  useEffect(() => {
    const detach = attachInterceptors(
      () => tokenRef.current,
      () => {
        setToken(null);
        setUser(null);
      },
      (msg, status) => {
        if (status === 404) return;
        push({ kind: "error", message: msg });
      }
    );
    return detach;
  }, [push, demoEnabled]);

  const login = useCallback(
    async (email: string, password: string) => {
      const trimmedEmail = email.trim();
      const trimmedPassword = password.trim();
      const normalizedEmail = trimmedEmail.toLowerCase();

      if (!trimmedEmail || !trimmedPassword) {
        throw new Error("Email and password are required");
      }

      if (demoEnabled) {
        const demoCreds: Record<
          string,
          { name: string; role: string; token: string }
        > = {
          "admin@metworx.co.za": {
            name: "Admin",
            role: "admin",
            token: "demo.admin.token",
          },
          "user@metworx.co.za": {
            name: "Metworx User",
            role: "user",
            token: "demo.user.token",
          },
        };

        const match = demoCreds[normalizedEmail];
        if (match && trimmedPassword) {
          const demoUser = {
            id: `demo-${match.role}`,
            name: match.name,
            email: normalizedEmail,
            role: match.role,
          };
          setUser(demoUser);
          setToken(match.token);
          push({ kind: "success", message: "Welcome back!" });
          return;
        }
        throw new Error("Invalid credentials");
      }

      try {
        const { data } = await api.post("/auth/login", {
          email: trimmedEmail,
          password: trimmedPassword,
        });
        setUser(data.user);
        setToken(data.token);
        push({ kind: "success", message: "Welcome back!" });
      } catch (err) {
        if ((err as any)?.response?.status === 404) {
          push({
            kind: "error",
            message: "Auth API not available. Enable demo mode or start the backend.",
          });
        }
        throw err;
      }
    },
    [push, demoEnabled]
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    push({ kind: "info", message: "Signed out" });
  }, [push]);

  // Auto-login in demo mode
  useEffect(() => {
    if (demoEnabled && !user && !token && !hydrating) {
      console.log('🚀 Auto-logging in with demo admin account...');
      login('admin@metworx.co.za', 'password').catch((err) => {
        console.warn('Auto-login failed:', err);
      });
    }
  }, [demoEnabled, user, token, hydrating, login]);

  const value = useMemo(
    () => ({
      user,
      token,
      loading: hydrating,
      isAuthenticated: Boolean(user && token),
      login,
      logout,
    }),
    [user, token, hydrating, login, logout]
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
