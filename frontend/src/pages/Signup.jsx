import { useState } from "react";
import { sendEmail } from "../services/email";
import { signupUser } from "../services/api";

function Signup({ setPage }) {
  const [name, setName]           = useState("");
  const [email, setEmail]         = useState("");
  const [password, setPassword]   = useState("");
  const [otp, setOtp]             = useState("");
  const [generatedOtp, setGeneratedOtp] = useState(null);
  const [step, setStep]           = useState(1);
  const [expiry, setExpiry]       = useState(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState("");

  const generateOTP = () => Math.floor(100000 + Math.random() * 900000);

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

    const newOtp = generateOTP();
    setGeneratedOtp(newOtp);
    setExpiry(Date.now() + 60000);

    try {
      await sendEmail(name, email, `Your OTP for BookMyTicket is: ${newOtp}. Valid for 60 seconds.`);
      setStep(2);
    } catch {
      setError("Failed to send OTP. Please check your email and try again.");
    }
  };

  const verifyOtp = async () => {
    setError("");
    if (Date.now() > expiry) {
      setError("OTP has expired. Please request a new one.");
      return;
    }
    if (parseInt(otp) !== generatedOtp) {
      setError("Invalid OTP. Please try again.");
      return;
    }

    setLoading(true);
    try {
      const res = await signupUser({ name, email, password });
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
              <button className="btn-primary btn-full btn-lg" onClick={sendOtp}>
                Send OTP →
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
              <button className="btn-ghost" onClick={sendOtp}>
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