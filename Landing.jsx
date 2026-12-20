import { useState } from "react";
import { searchTransport } from "../services/api";

function Landing({ setPage, setResults, travelDate, setTravelDate }) {
  const [source, setSource]           = useState("");
  const [destination, setDestination] = useState("");
  const [type, setType]               = useState("all");
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState("");

  const today = new Date().toISOString().split("T")[0];

  const handleSearch = async () => {
    setError("");
    if (!source.trim() || !destination.trim() || !travelDate) {
      setError("Please enter source, destination, and travel date.");
      return;
    }
    if (source.trim().toLowerCase() === destination.trim().toLowerCase()) {
      setError("Source and destination cannot be the same.");
      return;
    }
    setLoading(true);
    try {
      const res = await searchTransport(source.trim(), destination.trim(), type);
      setResults(res.data);
      setPage("results");
    } catch {
      setError("Search failed. Make sure the backend server is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleSwap = () => {
    const s = source, d = destination;
    setSource(d);
    setDestination(s);
  };

  return (
    <section className="hero-section">
      {/* Tag */}
      <div className="hero-tag">🎫 &nbsp; Instant Ticket Booking</div>

      {/* Headline */}
      <h1 className="hero-title">
        Your Journey <span className="gradient-text">Starts Here</span>
      </h1>
      <p className="hero-subtitle">
        Search trains and flights across India. Book in seconds, travel with confidence.
      </p>

      {/* Search Card */}
      <div className="search-card">
        <h3>🔍 &nbsp; Search Tickets</h3>

        {/* Transport type toggle */}
        <div className="type-toggle">
          <button
            className={`type-btn ${type === "all" ? "active" : ""}`}
            onClick={() => setType("all")}
          >
            🎫 All
          </button>
          <button
            className={`type-btn ${type === "train" ? "active" : ""}`}
            onClick={() => setType("train")}
          >
            🚂 Train
          </button>
          <button
            className={`type-btn ${type === "flight" ? "active" : ""}`}
            onClick={() => setType("flight")}
          >
            ✈️ Flight
          </button>
        </div>

        {/* Source / Destination row */}
        <div className="swap-row">
          <div className="input-group">
            <span className="input-icon">🛫</span>
            <input
              className="with-icon"
              placeholder="From city (e.g. Delhi)"
              value={source}
              onChange={(e) => setSource(e.target.value)}
            />
          </div>

          <button className="swap-btn" onClick={handleSwap} title="Swap">⇄</button>

          <div className="input-group">
            <span className="input-icon">🛬</span>
            <input
              className="with-icon"
              placeholder="To city (e.g. Mumbai)"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
          </div>
        </div>

        {/* Date picker row */}
        <div className="input-group mt-16">
          <span className="input-icon">📅</span>
          <input
            type="date"
            className="with-icon"
            value={travelDate}
            min={today}
            onChange={(e) => setTravelDate(e.target.value)}
            style={{ width: "100%", boxSizing: "border-box" }}
          />
        </div>

        {error && (
          <div style={{
            marginTop: 8,
            padding: "8px 12px",
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.3)",
            borderRadius: 8,
            fontSize: 13,
            color: "#f87171",
          }}>
            {error}
          </div>
        )}

        <div className="mt-16">
          <button
            className="btn-primary btn-full btn-lg"
            onClick={handleSearch}
            disabled={loading}
          >
            {loading ? "Searching…" : "🔍  Search Tickets"}
          </button>
        </div>
      </div>

      {/* Popular routes hint */}
      <div style={{ marginTop: 32, textAlign: "center" }}>
        <p style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 10 }}>
          Popular routes
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
          {[
            { from: "Delhi", to: "Mumbai" },
            { from: "Chennai", to: "Bangalore" },
            { from: "Kolkata", to: "Delhi" },
          ].map((r) => (
            <button
              key={r.from + r.to}
              className="btn-outline"
              style={{ fontSize: 13, padding: "7px 14px" }}
              onClick={() => { setSource(r.from); setDestination(r.to); }}
            >
              {r.from} → {r.to}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Landing;