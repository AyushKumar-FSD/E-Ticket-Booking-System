function Results({ results, setPage, setTransportId }) {
  const getIcon = (type) => {
    if (!type) return "🚌";
    const t = type.toLowerCase();
    if (t.includes("train") || t.includes("rail")) return "🚂";
    if (t.includes("flight") || t.includes("air")) return "✈️";
    if (t.includes("bus")) return "🚌";
    return "🚍";
  };

  return (
    <div className="results-page">
      <h2>Available Transport</h2>
      <p className="results-sub">
        {results && results.length > 0
          ? `${results.length} option${results.length > 1 ? "s" : ""} found`
          : ""}
      </p>

      {results && results.length > 0 ? (
        results.map((r) => (
          <div key={r.id} className="transport-card">
            {/* Icon */}
            <div className="transport-icon">{getIcon(r.type)}</div>

            {/* Info */}
            <div className="transport-info">
              <div className="transport-route">
                {r.source} &nbsp;→&nbsp; {r.destination}
              </div>
              <div className="transport-type">{r.type || "Transport"}</div>
            </div>

            {/* Price */}
            <div className="price-badge">₹{r.price}</div>

            {/* Book */}
            <button
              className="btn-primary"
              onClick={() => {
                if (setTransportId) setTransportId(r.id);
                setPage("seats");
              }}
            >
              Book Now
            </button>
          </div>
        ))
      ) : (
        <div className="no-results">
          <div className="no-results-icon">🔍</div>
          <h3 style={{ marginBottom: 8 }}>No routes found</h3>
          <p style={{ color: "var(--text-muted)", fontSize: 14 }}>
            Try different source or destination cities.
          </p>
          <div className="mt-24">
            <button className="btn-outline" onClick={() => setPage("landing")}>
              ← Back to Search
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Results;