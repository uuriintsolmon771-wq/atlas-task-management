import { useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { ErrorBox, Spinner, useToast } from "../components/Feedback";
import { errMsg, fmtDate } from "../utils";

export default function Profile() {
  const { setUser } = useAuth();
  const toast = useToast();
  const [me, setMe] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([api.get("/auth/me"), api.get("/tasks/stats")])
      .then(([m, s]) => { setMe(m.data); setName(m.data.name); setStats(s.data); })
      .catch((e) => setError(errMsg(e)));
  }, []);

  const save = async (ev) => {
    ev.preventDefault();
    setNameError("");
    if (!name.trim()) return setNameError("Нэрээ оруулна уу");
    if (name.trim().length > 100) return setNameError("Нэр 100 тэмдэгтээс хэтрэхгүй");
    setBusy(true);
    try {
      const r = await api.patch("/auth/me", { name: name.trim() });
      setMe(r.data);
      setUser((u) => ({ ...u, name: r.data.name }));
      toast("Нэр шинэчлэгдлээ");
    } catch (e) {
      setNameError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  if (error) return <ErrorBox message={error} />;
  if (!me || !stats) return <Spinner />;

  return (
    <div style={{ maxWidth: 760 }}>
      <div className="page-head"><h1>Profile</h1></div>

      <div className="card" style={{ padding: 24, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div className="avatar" style={{ width: 64, height: 64, fontSize: 26 }}>{me.name[0]}</div>
          <div>
            <h3 style={{ margin: 0 }}>{me.name}</h3>
            <div className="muted-text" style={{ marginTop: 2 }}>{me.email}</div>
          </div>
          <span className="pill status in-progress" style={{ marginLeft: "auto" }}>{me.role}</span>
        </div>
        <dl className="detail-grid">
          <dt>ID</dt><dd>{me.id}</dd>
          <dt>Бүртгүүлсэн</dt><dd>{fmtDate(me.createdAt)}</dd>
        </dl>
      </div>

      <div className="kpi-row" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
        {[["Нийт", stats.total], ["To Do", stats.todo], ["In Progress", stats.inProgress], ["Done", stats.done]].map(([l, n]) => (
          <div className="kpi" key={l} style={{ cursor: "default" }}>
            <span><div className="kpi-n">{n}</div><div className="kpi-l">{l}</div></span>
          </div>
        ))}
      </div>

      <form className="card" style={{ padding: 24 }} onSubmit={save} noValidate>
        <h3>Нэр өөрчлөх</h3>
        <label className={"field" + (nameError ? " has-err" : "")}>
          Нэр
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
          {nameError && <span className="err">{nameError}</span>}
        </label>
        <button className="btn-primary" disabled={busy || name.trim() === me.name}>{busy ? "Хадгалж байна..." : "Хадгалах"}</button>
      </form>
    </div>
  );
}