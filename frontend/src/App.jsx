import { useCallback, useEffect, useState } from "react";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import Results from "./pages/Results";
import Seats from "./pages/Seats";
import Summary from "./pages/Summary";
import Dashboard from "./pages/Dashboard";
import Navbar from "./components/Navbar";

function App() {
  const [page, setPageState]              = useState("landing");
  const [results, setResults]               = useState([]);
  const [selectedSeats, setSelectedSeats]   = useState([]);
  const [transportId, setTransportId]       = useState(null);
  const [selectedTransport, setSelectedTransport] = useState(null);
  const [travelDate, setTravelDate]         = useState("");
  // search form values live here so "Back to search" brings the previous search back
  const [search, setSearch]                 = useState({ source: "", destination: "", type: "all" });

  // Every page change is also a browser-history entry, so the browser/phone Back button
  // goes to the previous page of the app instead of leaving the site.
  const setPage = useCallback((p, { replace = false } = {}) => {
    setPageState(p);
    window.scrollTo(0, 0);
    if (replace || window.history.state?.page === p) window.history.replaceState({ page: p }, "");
    else window.history.pushState({ page: p }, "");
  }, []);

  useEffect(() => {
    window.history.replaceState({ page: "landing" }, "");
    const onPop = (e) => setPageState(e.state?.page || "landing");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const role    = localStorage.getItem("role");
  const rawUser = localStorage.getItem("user");
  const userObj = rawUser ? JSON.parse(rawUser) : null;
  const userId  = userObj?.id ?? null;

  const handleSelectTransport = (transport) => {
    setTransportId(transport.id);
    setSelectedTransport(transport);
    setSelectedSeats([]);
    setPage("seats");
  };

  return (
    <div>
      <Navbar setPage={setPage} />

      {page === "landing" && (
        <Landing 
          setPage={setPage} 
          setResults={setResults} 
          travelDate={travelDate}
          setTravelDate={setTravelDate}
          search={search}
          setSearch={setSearch}
        />
      )}

      {page === "login"  && <Login  setPage={setPage} />}
      {page === "signup" && <Signup setPage={setPage} />}
      {page === "forgot" && <ForgotPassword setPage={setPage} />}

      {page === "results" && (
        <Results
          results={results}
          travelDate={travelDate}
          setPage={setPage}
          setTransportId={(id) => {
            const t = results.find((r) => r.id === id);
            setSelectedTransport(t || null);
            setTransportId(id);
            setSelectedSeats([]);
          }}
        />
      )}

      {page === "seats" && (
        <Seats
          setPage={setPage}
          selectedSeats={selectedSeats}
          setSelectedSeats={setSelectedSeats}
          transportId={transportId}
          travelDate={travelDate}
        />
      )}

      {page === "summary" && (
        <Summary
          selectedSeats={selectedSeats}
          setPage={setPage}
          transportId={transportId}
          selectedTransport={selectedTransport}
          userId={userId}
          travelDate={travelDate}
        />
      )}

      {/* 🔐 Role-based dashboard */}
      {page === "dashboard" &&
        (role === "admin" || role === "user" ? (
          <Dashboard setPage={setPage} />
        ) : (
          <Login setPage={setPage} />
        ))}
    </div>
  );
}

export default App;