import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import api from "../api/client";
import { ConfirmDialog, ErrorBox, Spinner, useToast } from "../components/Feedback";
import { OverdueBadge, PriorityBadge, StatusBadge } from "../components/Badges";
import { STATUSES, errMsg, fmtDate, isOverdue } from "../utils";

export default function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [task, setTask] = useState(null);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError("");
    api.get(`/tasks/${id}`).then((r) => setTask(r.data)).catch((e) => setError(errMsg(e)));
  }, [id]);
  useEffect(load, [load]);

  const changeStatus = async (status) => {
    try {
      const r = await api.patch(`/tasks/${id}/status`, { status });
      setTask(r.data);
      toast("Төлөв шинэчлэгдлээ");
    } catch (e) {
      toast(errMsg(e), "error");
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/tasks/${id}`);
      toast("Даалгавар устгагдлаа");
      navigate("/tasks", { replace: true });
    } catch (e) {
      toast(errMsg(e), "error");
      setConfirm(false);
      setBusy(false);
    }
  };

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!task) return <Spinner />;

  return (
    <div style={{ maxWidth: 820 }}>
      <div className="page-head">
        <h1>{task.title}</h1>
        <div className="actions">
          {task.permissions.canEdit && <button className="btn-outline" onClick={() => navigate(`/tasks/${id}/edit`)}>Засах</button>}
          {task.permissions.canDelete && <button className="btn-danger" onClick={() => setConfirm(true)}>Устгах</button>}
        </div>
      </div>

      <div className="card" style={{ padding: 24 }}>
        <div className="actions" style={{ alignItems: "center" }}>
          <StatusBadge status={task.status} /><OverdueBadge task={task} /><PriorityBadge priority={task.priority} />
        </div>

        <dl className="detail-grid">
          <dt>Тайлбар</dt><dd style={{ whiteSpace: "pre-wrap" }}>{task.description || "—"}</dd>
          <dt>Хариуцагч</dt><dd>{task.assignee?.name || "—"}</dd>
          <dt>Үүсгэсэн</dt><dd>{task.creator?.name}</dd>
          <dt>Due date</dt><dd className={isOverdue(task) ? "due-over" : ""}>{fmtDate(task.dueDate)}</dd>
          <dt>Үүсгэсэн огноо</dt><dd>{fmtDate(task.createdAt)}</dd>
          <dt>Сүүлд шинэчилсэн</dt><dd>{fmtDate(task.updatedAt)}</dd>
          {task.permissions.canChangeStatus && (
            <>
              <dt>Төлөв өөрчлөх</dt>
              <dd>
                <select value={task.status} onChange={(e) => changeStatus(e.target.value)}>
                  {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </dd>
            </>
          )}
        </dl>
      </div>

      <p style={{ marginTop: 16 }}><Link to="/tasks" style={{ color: "#1d4ed8" }}>← Жагсаалт руу буцах</Link></p>

      {confirm && (
        <ConfirmDialog
          title="Даалгавар устгах уу?"
          message={`"${task.title}" даалгаврыг устгана. Энэ үйлдлийг буцаах боломжгүй.`}
          busy={busy}
          onConfirm={remove}
          onCancel={() => setConfirm(false)}
        />
      )}
    </div>
  );
}
