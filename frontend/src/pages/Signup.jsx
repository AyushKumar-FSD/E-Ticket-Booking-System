import { useState } from "react";
import { sendOtp as requestOtp, signupUser } from "../services/api";

function Signup({ setPage }) {
  const [name, setName]           = useState("");
  const [email, setEmail]         = useState("");
  const [password, setPassword]   = useState("");
  const [otp, setOtp]             = useState("");
  const [step, setStep]           = useState(1);
  const [sending, setSending]     = useState(false);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState("");

  const sendOtp = async () => {
    setError("");
    if (!name || !email || !password) {
      setError("Please fill in all fields.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSending(true);
    try {
      const res = await requestOtp({ name, email });
      if (res.data.success) {
        setStep(2);
      } else {
        setError(res.data.message || "Failed to send OTP.");
      }
    } catch {
      setError("Could not connect to server. If it was idle, wait a minute and try again.");
    } finally {
      setSending(false);
    }
  };

  const verifyOtp = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await signupUser({ name, email, password, otp });
      if (res.data.success) {
        alert("✅ Account created! Please log in.");
        setPage("login");
      } else {
        setError(res.data.message || "Signup failed. Email may already be registered.");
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
        <div className="auth-icon">✨</div>
        <h2>Create account</h2>
        <p className="auth-sub">Join thousands of happy travellers</p>

        {/* Step indicator */}
        <div className="step-indicator">
          <div className={`step-dot ${step === 1 ? "active" : ""}`} />
          <div className={`step-dot ${step === 2 ? "active" : ""}`} />
        </div>
        <p className="step-label">
          Step {step} of 2 — {step === 1 ? "Your Details" : "Verify Email"}
        </p>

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

        {/* STEP 1 — Details */}
        {step === 1 && (
          <>
            <div className="input-group has-label">
              <label>Full Name</label>
              <span className="input-icon">👤</span>
              <input
                className="with-icon"
                placeholder="Ayush Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="input-group has-label">
              <label>Email</label>
              <span className="input-icon">📧</span>
              <input
                className="with-icon"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="input-group has-label">
              <label>Password</label>
              <span className="input-icon">🔒</span>
              <input
                className="with-icon"
                type="password"
                placeholder="Min. 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="mt-24">
              <button className="btn-primary btn-full btn-lg" onClick={sendOtp} disabled={sending}>
                {sending ? "Sending…" : "Send OTP →"}
              </button>
            </div>
          </>
        )}

        {/* STEP 2 — OTP */}
        {step === 2 && (
          <>
            <p style={{ fontSize: 14, color: "var(--text-muted)", marginBottom: 20, textAlign: "center" }}>
              We sent a 6-digit OTP to{" "}
              <strong style={{ color: "var(--text)" }}>{email}</strong>
            </p>

            <div className="input-group has-label">
              <label>Enter OTP</label>
              <span className="input-icon">🔑</span>
              <input
                className="with-icon"
                placeholder="• • • • • •"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                style={{ fontSize: 22, letterSpacing: 8, textAlign: "center", paddingLeft: 16 }}
              />
            </div>

            <div className="mt-24">
              <button
                className="btn-primary btn-full btn-lg"
                onClick={verifyOtp}
                disabled={loading}
              >
                {loading ? "Creating account…" : "✅  Verify & Sign up"}
              </button>
            </div>

            <div className="text-center mt-12">
              <button className="btn-ghost" onClick={sendOtp} disabled={sending}>
                Resend OTP 🔁
              </button>
            </div>

            <div className="text-center mt-8" style={{ fontSize: 13, color: "var(--text-muted)" }}>
              <button
                style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: 13 }}
                onClick={() => { setStep(1); setError(""); setOtp(""); }}
              >
                ← Change details
              </button>
            </div>
          </>
        )}

        <div className="auth-footer">
          Already have an account?{" "}
          <button onClick={() => setPage("login")}>Log in</button>
        </div>
      </div>
    </div>
  );
}

export default Signup;