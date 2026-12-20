function Navbar({ setPage }) {
  const rawUser = localStorage.getItem("user");
  const role    = localStorage.getItem("role");
  const userObj = rawUser ? JSON.parse(rawUser) : null;

  const getInitial = () => {
    if (role === "admin") return "A";
    if (userObj?.name) return userObj.name.charAt(0).toUpperCase();
    if (userObj?.email) return userObj.email.charAt(0).toUpperCase();
    return "";
  };

  const getDisplayName = () => {
    if (role === "admin") return "Admin";
    if (userObj?.name) return userObj.name;
    if (userObj?.email) return userObj.email.split("@")[0];
    return "";
  };

  return (
    <nav className="navbar">
      {/* Brand */}
      <div className="navbar-brand" onClick={() => setPage("landing")}>
        <div className="brand-icon">✈️</div>
        <h2>BookMyTicket</h2>
      </div>

      {/* Actions */}
      <div className="navbar-actions">
        {!userObj && !role ? (
          <>
            <button className="btn-outline" onClick={() => setPage("login")}>
              Log in
            </button>
            <button className="btn-primary" onClick={() => setPage("signup")}>
              Sign up
            </button>
          </>
        ) : (
          <>
            {/* User / Admin badge */}
            <div className="user-badge">
              <div className="avatar">{getInitial()}</div>
              <span>
                {role === "admin" ? "👑 " : ""}
                {getDisplayName()}
              </span>
            </div>

            {/* Dashboard — visible for both admin and user */}
            <button className="btn-outline" onClick={() => setPage("dashboard")}>
              {role === "admin" ? "Dashboard" : "My Bookings"}
            </button>

            <button
              className="btn-danger"
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
            >
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;