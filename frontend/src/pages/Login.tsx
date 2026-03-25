import { FormEvent, useState } from "react";
import { Location, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";

type LocationState = {
  from?: Location;
  message?: string;
};

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LocationState) ?? {};

  const [email, setEmail] = useState("admin@metworx.co.za");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password.trim()) {
      setError("Password is required.");
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
      const dest = state.from?.pathname ?? "/dashboard";
      navigate(dest, { replace: true });
    } catch (err) {
      setError((err as Error).message || "Invalid email or password");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card" style={{ maxWidth: 420 }}>
      <h2>Login</h2>

      {state.message && !error && (
        <div
          style={{
            marginBottom: 12,
            padding: "10px 12px",
            borderRadius: 8,
            background: "rgba(59,130,246,0.12)",
            color: "var(--text)",
            border: "1px solid rgba(59,130,246,0.3)",
          }}
        >
          {state.message}
        </div>
      )}

      {error && (
        <div
          style={{
            marginBottom: 12,
            padding: "10px 12px",
            borderRadius: 8,
            background: "rgba(239,68,68,0.15)",
            color: "#fecaca",
            border: "1px solid rgba(239,68,68,0.4)",
          }}
        >
          {error}
        </div>
      )}

      <form onSubmit={submit} style={{ display: "grid", gap: 12 }}>
        <label>
          <div style={{ marginBottom: 6 }}>Email</div>
          <input
            className="input"
            type="email"
            required
            value={email}
            placeholder="you@metworx.co.za"
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
          />
        </label>

        <label>
          <div style={{ marginBottom: 6 }}>Password</div>
          <input
            className="input"
            type="password"
            required
            value={password}
            placeholder="••••••••"
            onChange={(e) => setPassword(e.target.value)}
            disabled={submitting}
          />
        </label>

        <button className="btn btn--primary" type="submit" disabled={submitting}>
          {submitting ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </section>
  );
}
