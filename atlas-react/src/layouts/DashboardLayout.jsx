import { useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router";
import { useAuth } from "../auth/AuthContext";
import { APP_NAME, APP_SUFFIX } from "../config";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const doSearch = (e) => {
    e.preventDefault();
    navigate(`/tasks?search=${encodeURIComponent(q.trim())}`);
  };

  const links = [
    { to: "/dashboard", text: "Dashboard", icon: "▣" },
    { to: "/tasks", text: "Tasks", icon: "✔", end: true },
    ...(user.role === "ADMIN" ? [{ to: "/users", text: "Users", icon: "☺" }] : []),
  ];

  return (
    <div className="app">
      <aside className="sidebar">
        <NavLink to="/dashboard" className="logo">◍ {APP_NAME} <small>{APP_SUFFIX}</small></NavLink>
        <div className="nav-group">
          <div className="nav-title">Menu</div>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>
              <span><i className="ni">{l.icon}</i>{l.text}</span>
            </NavLink>
          ))}
        </div>
                <div className="nav-group">
          <div className="nav-title">Account</div>
          {[{ to: "/profile", text: "Profile", icon: "☻" }, { to: "/settings", text: "Settings", icon: "⚙" }].map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>
              <span><i className="ni">{l.icon}</i>{l.text}</span>
            </NavLink>
          ))}
        </div>
      </aside>

      <div className="content">
        <header className="topbar">
          <form onSubmit={doSearch}>
            <input className="search" placeholder="Даалгавар хайх (Enter)" value={q} onChange={(e) => setQ(e.target.value)} />
          </form>
          <div className="topbar-right">
            <button className="btn-outline" onClick={() => navigate("/tasks/new")}>+ Create New</button>
                       <button className="user user-btn" onClick={() => navigate("/profile")} title="Profile">
              <div className="avatar">{user.name[0]}</div>
              <div>
                <div className="user-name">{user.name}</div>
                <div className="user-role">{user.role}</div>
              </div>
            </button>
            <button className="btn-outline" onClick={() => { logout(); navigate("/login"); }}>Logout</button>
          </div>
        </header>
        <main className="main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
