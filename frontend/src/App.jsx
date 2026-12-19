import { useState } from "react";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Results from "./pages/Results";
import Seats from "./pages/Seats";
import Summary from "./pages/Summary";
import Dashboard from "./pages/Dashboard";
import Navbar from "./components/Navbar";

function App() {
  const [page, setPage]                     = useState("landing");
  const [results, setResults]               = useState([]);
  const [selectedSeats, setSelectedSeats]   = useState([]);
  const [transportId, setTransportId]       = useState(null);
  const [selectedTransport, setSelectedTransport] = useState(null);
  const [travelDate, setTravelDate]         = useState("");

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
        />
      )}

      {page === "login"  && <Login  setPage={setPage} />}
      {page === "signup" && <Signup setPage={setPage} />}

      {page === "results" && (
        <Results
          results={results}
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