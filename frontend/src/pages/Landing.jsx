import { useEffect, useMemo, useRef, useState } from "react";
import { searchTransport, getCities } from "../services/api";

/* ---------- date helpers (local time, so India's early morning isn't "yesterday") ---------- */
const pad     = (n) => String(n).padStart(2, "0");
const toISO   = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const inDays  = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return toISO(d); };
const parse   = (iso) => new Date(`${iso}T00:00:00`);
const pretty  = (iso) =>
  parse(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const relative = (iso) => {
  const diff = Math.round((parse(iso) - parse(inDays(0))) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return `In ${diff} days`;
};

const MAX_DAYS_AHEAD = 120;
const QUICK_DATES = [
  { label: "Today", days: 0 },
  { label: "Tomorrow", days: 1 },
  { label: "Next week", days: 7 },
];

/* ---------- City field with suggestions ---------- */
function CityInput({ label, icon, value, onChange, cities, placeholder }) {
  const [open, setOpen]     = useState(false);
  const [active, setActive] = useState(0);
  const q = value.trim().toLowerCase();

  const options = useMemo(() => {
    const starts = cities.filter((c) => c.toLowerCase().startsWith(q));
    const has    = cities.filter((c) => !c.toLowerCase().startsWith(q) && c.toLowerCase().includes(q));
    return [...starts, ...has].slice(0, 6);
  }, [cities, q]);

  const pick = (c) => { onChange(c); setOpen(false); };

  const onKeyDown = (e) => {
    if (!open || options.length === 0) return;
    if (e.key === "ArrowDown")      { e.preventDefault(); setActive((i) => (i + 1) % options.length); }
    else if (e.key === "ArrowUp")   { e.preventDefault(); setActive((i) => (i - 1 + options.length) % options.length); }
    else if (e.key === "Enter")     { e.preventDefault(); pick(options[Math.min(active, options.length - 1)]); }
    else if (e.key === "Escape")    { setOpen(false); }
  };

  const showList = open && options.length > 0 && !(options.length === 1 && options[0].toLowerCase() === q);

  return (
    <div className="sc-field">
      <label className="sc-label">{icon} {label}</label>
      <input
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => { onChange(e.target.value); setActive(0); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {showList && (
        <ul className="ci-list">
          {options.map((c, i) => (
            <li
              key={c}
              className={`ci-item ${i === active ? "active" : ""}`}
              onMouseDown={(e) => { e.preventDefault(); pick(c); }}
            >
              {c}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- Date field: pretty box that opens the browser's date picker ---------- */
function DateField({ value, onChange, min, max }) {
  const ref = useRef(null);

  const openPicker = () => {
    const el = ref.current;
    if (!el) return;
    try { el.showPicker(); } catch { el.focus(); }
  };

  return (
    <div
      className="sc-field dp-field"
      role="button"
      tabIndex={0}
      onClick={openPicker}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPicker(); } }}
    >
      <span className="sc-label">📅 Travel date</span>
      <span className="dp-row">
        <span className="dp-value">{value ? pretty(value) : "Pick a date"}</span>
        {value && <span className="dp-hint">{relative(value)}</span>}
      </span>
      <input
        ref={ref}
        type="date"
        className="dp-native"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        tabIndex={-1}
        aria-hidden="true"
      />
    </div>
  );
}

function Landing({ setPage, setResults, travelDate, setTravelDate, search, setSearch }) {
  const { source, destination, type } = search;
  const setSource      = (v) => setSearch((s) => ({ ...s, source: v }));
  const setDestination = (v) => setSearch((s) => ({ ...s, destination: v }));
  const setType        = (v) => setSearch((s) => ({ ...s, type: v }));
  const [cities, setCities]           = useState([]);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState("");

  const today   = inDays(0);
  const maxDate = inDays(MAX_DAYS_AHEAD);

  useEffect(() => {
    getCities()
      .then((res) => Array.isArray(res.data) && setCities(res.data))
      .catch(() => {}); // suggestions are optional; typing still works
  }, []);

  // Default to tomorrow, and replace a date that has become past (e.g. after midnight)
  useEffect(() => {
    if (!travelDate || travelDate < today) setTravelDate(inDays(1));
  }, [travelDate, today, setTravelDate]);

  const canonical = (name) => cities.find((c) => c.toLowerCase() === name.trim().toLowerCase());

  const handleSearch = async () => {
    setError("");
    if (!source.trim() || !destination.trim()) {
      setError("Please enter both source and destination.");
      return;
    }
    if (source.trim().toLowerCase() === destination.trim().toLowerCase()) {
      setError("Source and destination cannot be the same.");
      return;
    }
    if (cities.length > 0) {
      const unknown = !canonical(source) ? source : !canonical(destination) ? destination : null;
      if (unknown) {
        setError(`We don't have "${unknown.trim()}" yet. Pick a city from the suggestions.`);
        return;
      }
    }
    if (!travelDate) {
      setError("Please pick a travel date.");
      return;
    }
    if (travelDate < today) {
      setError("Travel date can't be in the past.");
      return;
    }

    setLoading(true);
    try {
      const res = await searchTransport(
        canonical(source) || source.trim(),
        canonical(destination) || destination.trim(),
        type
      );
      setResults(res.data);
      setPage("results");
    } catch {
      setError("Search failed. If the server was idle, wait a minute and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSwap = () => setSearch((s) => ({ ...s, source: s.destination, destination: s.source }));

  const TYPES = [
    { id: "all", label: "🎫 All" },
    { id: "train", label: "🚂 Train" },
    { id: "flight", label: "✈️ Flight" },
  ];

  return (
    <section className="hero-section">
      <div className="hero-tag">🎫 &nbsp; Instant Ticket Booking</div>

      <h1 className="hero-title">
        Your Journey <span className="gradient-text">Starts Here</span>
      </h1>
      <p className="hero-subtitle">
        Search trains and flights across India. Book in seconds, travel with confidence.
      </p>

      {/* Search card */}
      <div className="search-card">
        <div className="sc-head">
          <h3>Plan your trip</h3>
          <p>Where are you headed?</p>
        </div>

        {/* Transport type */}
        <div className="sc-seg" role="tablist">
          {TYPES.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={type === t.id}
              className={type === t.id ? "active" : ""}
              onClick={() => setType(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* From / To */}
        <div className="sc-route">
          <CityInput
            label="From" icon="🛫" placeholder="Delhi"
            value={source} onChange={setSource} cities={cities}
          />
          <button className="sc-swap" onClick={handleSwap} title="Swap cities" aria-label="Swap cities">⇅</button>
          <CityInput
            label="To" icon="🛬" placeholder="Mumbai"
            value={destination} onChange={setDestination} cities={cities}
          />
        </div>

        {/* Date */}
        <DateField value={travelDate} onChange={setTravelDate} min={today} max={maxDate} />
        <div className="sc-chips">
          {QUICK_DATES.map((d) => (
            <button
              key={d.label}
              className={`sc-chip ${travelDate === inDays(d.days) ? "active" : ""}`}
              onClick={() => setTravelDate(inDays(d.days))}
            >
              {d.label}
            </button>
          ))}
        </div>

        {error && <div className="sc-error">{error}</div>}

        <button className="btn-primary btn-full btn-lg sc-go" onClick={handleSearch} disabled={loading}>
          {loading ? "Searching…" : "🔍  Search Tickets"}
        </button>
      </div>

      {/* Popular routes */}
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
              onClick={() => setSearch((s) => ({ ...s, source: r.from, destination: r.to }))}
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
