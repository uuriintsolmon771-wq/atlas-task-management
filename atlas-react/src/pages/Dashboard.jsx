import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import api from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { ErrorBox, Spinner } from "../components/Feedback";
import { PriorityBadge, StatusBadge } from "../components/Badges";
import { errMsg, fmtDay } from "../utils";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setError("");
    setStats(null);
    Promise.all([api.get("/tasks/stats"), api.get("/tasks", { params: { limit: 5, sortBy: "createdAt", order: "desc" } })])
      .then(([s, t]) => { setStats(s.data); setRecent(t.data.items); })
      .catch((e) => setError(errMsg(e)));
  }, []);
  useEffect(load, [load]);

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!stats) return <Spinner />;

  const kpis = [
    { label: "Нийт", n: stats.total, to: "/tasks", bg: "#eaf0ff", fg: "#1d4ed8", icon: "Σ" },
    { label: "To Do", n: stats.todo, to: "/tasks?status=TODO", bg: "#f3f4f6", fg: "#4b5563", icon: "○" },
    { label: "In Progress", n: stats.inProgress, to: "/tasks?status=IN_PROGRESS", bg: "#dbeafe", fg: "#1d4ed8", icon: "◐" },
    { label: "Done", n: stats.done, to: "/tasks?status=DONE", bg: "#d1fae5", fg: "#047857", icon: "✓" },
  ];
  const pct = (n) => (stats.total ? Math.round((n / stats.total) * 100) : 0);
  const bars = [
    { label: "To Do", n: stats.todo },
    { label: "In Progress", n: stats.inProgress },
    { label: "Done", n: stats.done },
  ];

  return (
    <div>
      <div className="hero">
        <div>
          <h1>Сайн байна уу, {user.name}!</h1>
          <p>
            {user.role === "ADMIN" ? "Нийт системийн статистик." : "Танд хамаарах даалгаврын статистик."}{" "}
            {stats.overdue > 0 ? `${stats.overdue} даалгаврын хугацаа хэтэрсэн байна.` : "Хугацаа хэтэрсэн даалгавар алга."}
          </p>
        </div>
        <button className="btn-white" onClick={() => navigate("/tasks/new")}>+ Шинэ даалгавар</button>
      </div>

      <div className="kpi-row five">
        {kpis.map((k) => (
          <button key={k.label} className="kpi" onClick={() => navigate(k.to)}>
            <span className="kpi-icon" style={{ background: k.bg, color: k.fg }}>{k.icon}</span>
            <span><div className="kpi-n">{k.n}</div><div className="kpi-l">{k.label}</div></span>
          </button>
        ))}
        <div className="kpi" style={{ cursor: "default" }}>
          <span className="kpi-icon" style={{ background: "#fee2e2", color: "#b91c1c" }}>!</span>
          <span><div className="kpi-n" style={{ color: stats.overdue ? "#b91c1c" : undefined }}>{stats.overdue}</div><div className="kpi-l">Хугацаа хэтэрсэн</div></span>
        </div>
      </div>

      <div className="ov-grid">
        <div className="card ov-card">
          <div className="card-head"><h3>Төлвөөр</h3></div>
          {bars.map((b) => (
            <div className="bar-row" key={b.label}>
              <span>{b.label}</span>
              <div className="bar"><div style={{ width: `${pct(b.n)}%` }} /></div>
              <b>{b.n}</b>
            </div>
          ))}
        </div>

        <div className="card ov-card">
          <div className="card-head"><h3>Сүүлд үүссэн</h3><Link to="/tasks">Бүгдийг харах</Link></div>
          {recent.length === 0 && <p className="muted-text">Даалгавар алга.</p>}
          {recent.map((t) => (
            <div className="up-row" key={t.id} style={{ gridTemplateColumns: "1fr auto auto" }}>
              <div className="up-main">
                <Link to={`/tasks/${t.id}`}>{t.title}</Link>
                <span>{t.assignee?.name || "Хариуцагчгүй"} · {fmtDay(t.dueDate)}</span>
              </div>
              <StatusBadge status={t.status} />
              <PriorityBadge priority={t.priority} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
