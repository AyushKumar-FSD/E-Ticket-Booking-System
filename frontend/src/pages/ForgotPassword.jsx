import { useState } from "react";
import { forgotPassword, resetPassword } from "../services/api";

function ForgotPassword({ setPage }) {
  const [step, setStep]         = useState(1); // 1 email, 2 otp + new password, 3 done
  const [email, setEmail]       = useState("");
  const [otp, setOtp]           = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [info, setInfo]         = useState("");

  const sendOtp = async () => {
    setError("");
    setInfo("");
    if (!email) {
      setError("Please enter your email.");
      return;
    }
    setLoading(true);
    try {
      const res = await forgotPassword({ email });
      if (res.data.success) {
        setStep(2);
        setInfo("If this email is registered, we've sent a 6-digit OTP. Check your spam folder too.");
      } else {
        setError(res.data.message || "Could not send OTP.");
      }
    } catch {
      setError("Could not connect to server. If it was idle, wait a minute and try again.");
    } finally {
      setLoading(false);
    }
  };

  const reset = async () => {
    setError("");
    if (!otp || !password) {
      setError("Please enter the OTP and a new password.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await resetPassword({ email, otp, password });
      if (res.data.success) {
        setStep(3);
      } else {
        setError(res.data.message || "Could not reset password.");
      }
    } catch {
      setError("Could not connect to server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        {step < 3 && (
          <button className="back-btn" onClick={() => setPage("login")}>← Back to login</button>
        )}
        <div className="auth-icon">{step === 3 ? "✅" : "🔑"}</div>
        <h2>{step === 3 ? "Password updated" : "Reset password"}</h2>
        <p className="auth-sub">
          {step === 1 && "Enter your email and we'll send you an OTP"}
          {step === 2 && "Enter the OTP and choose a new password"}
          {step === 3 && "You can now log in with your new password"}
        </p>

        {step < 3 && (
          <>
            <div className="step-indicator">
              <div className={`step-dot ${step === 1 ? "active" : ""}`} />
              <div className={`step-dot ${step === 2 ? "active" : ""}`} />
            </div>
            <p className="step-label">
              Step {step} of 2 — {step === 1 ? "Your Email" : "New Password"}
            </p>
          </>
        )}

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

        {info && step === 2 && (
          <div style={{
            background: "rgba(108,99,255,0.12)",
            border: "1px solid rgba(108,99,255,0.35)",
            borderRadius: 8,
            padding: "10px 14px",
            marginBottom: 16,
            fontSize: 13,
            color: "#a5b4fc",
          }}>
            {info}
          </div>
        )}

        {/* STEP 1 — email */}
        {step === 1 && (
          <>
            <div className="input-group has-label">
              <label>Email</label>
              <span className="input-icon">📧</span>
              <input
                className="with-icon"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendOtp()}
              />
            </div>
            <div className="mt-24">
              <button className="btn-primary btn-full btn-lg" onClick={sendOtp} disabled={loading}>
                {loading ? "Sending…" : "Send OTP →"}
              </button>
            </div>
          </>
        )}

        {/* STEP 2 — OTP + new password */}
        {step === 2 && (
          <>
            <p style={{ fontSize: 14, color: "var(--text-muted)", marginBottom: 20, textAlign: "center" }}>
              Resetting password for <strong style={{ color: "var(--text)" }}>{email}</strong>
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

            <div className="input-group has-label">
              <label>New password</label>
              <span className="input-icon">🔒</span>
              <input
                className="with-icon"
                type="password"
                placeholder="Min. 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="input-group has-label">
              <label>Confirm new password</label>
              <span className="input-icon">🔒</span>
              <input
                className="with-icon"
                type="password"
                placeholder="Type it again"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && reset()}
              />
            </div>

            <div className="mt-24">
              <button className="btn-primary btn-full btn-lg" onClick={reset} disabled={loading}>
                {loading ? "Updating…" : "Reset password"}
              </button>
            </div>

            <div className="text-center mt-12">
              <button className="btn-ghost" onClick={sendOtp} disabled={loading}>
                Resend OTP 🔁
              </button>
            </div>

            <div className="text-center mt-8">
              <button
                className="link-btn"
                style={{ color: "var(--text-muted)" }}
                onClick={() => { setStep(1); setError(""); setInfo(""); setOtp(""); }}
              >
                ← Change email
              </button>
            </div>
          </>
        )}

        {/* STEP 3 — done */}
        {step === 3 && (
          <div className="mt-24">
            <button className="btn-primary btn-full btn-lg" onClick={() => setPage("login", { replace: true })}>
              Go to login
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default ForgotPassword;
