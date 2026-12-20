import { useState } from "react";
import { loginUser } from "../services/api";

function Login({ setPage }) {
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  const ADMIN_EMAIL    = "admin@gmail.com";
  const ADMIN_PASSWORD = "admin123";

  const handleLogin = async () => {
    setError("");
    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }

    // ── Admin shortcut (no DB required) ──────────────────
    if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
      localStorage.setItem("role", "admin");
      localStorage.setItem("user", JSON.stringify({ id: 0, name: "Admin", email: ADMIN_EMAIL }));
      setPage("dashboard", { replace: true });
      return;
    }

    // ── Regular user — call backend ───────────────────────
    setLoading(true);
    try {
      const res = await loginUser({ email, password });
      const data = res.data;

      if (data.success) {
        // Store only session info — NO password stored
        localStorage.setItem("role", "user");
        localStorage.setItem("user", JSON.stringify({
          id:    data.user.id,
          name:  data.user.name,
          email: data.user.email,
        }));
        setPage("landing", { replace: true });
      } else {
        setError(data.message || "Login failed. Please check your credentials.");
      }
    } catch {
      setError("Could not connect to server. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <button className="back-btn" onClick={() => setPage("landing")}>← Back to home</button>
        <div className="auth-icon">🔐</div>
        <h2>Welcome back</h2>
        <p className="auth-sub">Sign in to continue booking tickets</p>

        {/* Error banner */}
        {error && (
          <div style={{
            background: "rgba(239,68,68,0.12)",
            border: "1px solid rgba(239,68,68,0.35)",
            borderRadius: 8,
            padding: "10px 14px",
            marginBottom: 16,
            fontSize: 13,
            color: "#f87171",
          }}>
            {error}
          </div>
        )}

        {/* Email */}
        <div className="input-group has-label">
          <label>Email</label>
          <span className="input-icon">📧</span>
          <input
            className="with-icon"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
          />
        </div>

        {/* Password */}
        <div className="input-group has-label">
          <label>Password</label>
          <span className="input-icon">🔒</span>
          <input
            className="with-icon"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
          />
        </div>

        <div style={{ textAlign: "right", marginTop: -6 }}>
          <button className="link-btn" onClick={() => setPage("forgot")}>Forgot password?</button>
        </div>

        <div className="mt-24">
          <button
            className="btn-primary btn-full btn-lg"
            onClick={handleLogin}
            disabled={loading}
          >
            {loading ? "Signing in…" : "Log in"}
          </button>
        </div>

        <div className="auth-footer">
          Don't have an account?{" "}
          <button onClick={() => setPage("signup")}>Sign up</button>
        </div>
      </div>
    </div>
  );
}

export default Login;