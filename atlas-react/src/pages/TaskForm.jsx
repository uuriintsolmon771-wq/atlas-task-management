import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import api from "../api/client";
import { ErrorBox, Spinner, useToast } from "../components/Feedback";
import { PRIORITIES, STATUSES, errMsg, fromLocalInput, toLocalInput } from "../utils";

const EMPTY = { title: "", description: "", priority: "MEDIUM", dueDate: "", assignedTo: "", status: "TODO" };

export default function TaskForm() {
  const { id } = useParams();
  const editing = !!id;
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState(EMPTY);
  const [assignees, setAssignees] = useState([]);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(editing);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get("/users/assignees").then((r) => setAssignees(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!editing) return;
    setLoading(true);
    api.get(`/tasks/${id}`)
      .then((r) => {
        const t = r.data;
        if (!t.permissions.canEdit) { setLoadError("Та энэ даалгаврыг засах эрхгүй."); return; }
        setForm({
          title: t.title,
          description: t.description || "",
          priority: t.priority,
          dueDate: toLocalInput(t.dueDate),
          assignedTo: t.assignedTo ? String(t.assignedTo) : "",
          status: t.status,
        });
      })
      .catch((e) => setLoadError(errMsg(e)))
      .finally(() => setLoading(false));
  }, [id, editing]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = "Нэр заавал оруулна";
    else if (form.title.length > 255) e.title = "Нэр 255 тэмдэгтээс хэтрэхгүй";
    if (form.dueDate && isNaN(new Date(form.dueDate))) e.dueDate = "Огноо буруу байна";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setServerError("");
    if (!validate()) return;
    const body = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      priority: form.priority,
      dueDate: fromLocalInput(form.dueDate),
      assignedTo: form.assignedTo ? Number(form.assignedTo) : null,
    };
    if (editing) body.status = form.status;

    setBusy(true);
    try {
      const r = editing ? await api.patch(`/tasks/${id}`, body) : await api.post("/tasks", body);
      toast(editing ? "Өөрчлөлт хадгалагдлаа" : "Даалгавар үүслээ");
      navigate(`/tasks/${r.data.id}`);
    } catch (err) {
      setServerError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;
  if (loadError) return <ErrorBox message={loadError} />;

  return (
    <div style={{ maxWidth: 720 }}>
      <div className="page-head"><h1>{editing ? "Даалгавар засах" : "Шинэ даалгавар"}</h1></div>
      <form className="card" style={{ padding: 24 }} onSubmit={submit} noValidate>
        {serverError && <div className="form-error" role="alert">{serverError}</div>}

        <label className={"field" + (errors.title ? " has-err" : "")}>
          Нэр *
          <input value={form.title} onChange={set("title")} maxLength={300} />
          {errors.title && <span className="err">{errors.title}</span>}
        </label>

        <label className="field">
          Тайлбар
          <textarea rows={4} value={form.description} onChange={set("description")} />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4" style={{ display: "grid" }}>
          <label className="field">
            Priority
            <select value={form.priority} onChange={set("priority")}>
              {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </label>
          <label className={"field" + (errors.dueDate ? " has-err" : "")}>
            Due date
            <input type="datetime-local" value={form.dueDate} onChange={set("dueDate")} />
            {errors.dueDate && <span className="err">{errors.dueDate}</span>}
          </label>
          <label className="field">
            Хариуцагч
            <select value={form.assignedTo} onChange={set("assignedTo")}>
              <option value="">— Хариуцагчгүй —</option>
              {assignees.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </label>
          {editing && (
            <label className="field">
              Status
              <select value={form.status} onChange={set("status")}>
                {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
          )}
        </div>

        <div className="actions" style={{ marginTop: 8 }}>
          <button className="btn-primary" disabled={busy}>{busy ? "Хадгалж байна..." : "Хадгалах"}</button>
          <button type="button" className="btn-outline" onClick={() => navigate(-1)} disabled={busy}>Болих</button>
        </div>
      </form>
    </div>
  );
}
