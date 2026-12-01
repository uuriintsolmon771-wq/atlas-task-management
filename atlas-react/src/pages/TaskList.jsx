import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import api from "../api/client";
import { ConfirmDialog, ErrorBox, Spinner, useToast } from "../components/Feedback";
import { OverdueBadge, PriorityBadge, StatusBadge } from "../components/Badges";
import { PRIORITIES, STATUSES, errMsg, fmtDate, fmtDay, isOverdue } from "../utils";

export default function TaskList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();

  const search = params.get("search") || "";
  const status = params.get("status") || "";
  const priority = params.get("priority") || "";
  const assignedTo = params.get("assignedTo") || "";
  const sortBy = params.get("sortBy") || "createdAt";
  const order = params.get("order") || "desc";
  const page = Number(params.get("page") || 1);

  const [data, setData] = useState(null);
  const [stats, setStats] = useState(null);
  const [assignees, setAssignees] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState(search);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // URL-ийн param-ыг шинэчилнэ (filter өөрчлөгдөхөд page=1)
  const update = (patch, resetPage = true) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (resetPage) next.delete("page");
    setParams(next);
  };

  // Header-ийн хайлтаас ирсэн ?search= өөрчлөлтийг input-д тусгана
  useEffect(() => setSearchText(search), [search]);

  // Хайлтыг 300ms debounce
  useEffect(() => {
    if (searchText === search) return;
    const t = setTimeout(() => update({ search: searchText.trim() }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    api.get("/tasks", { params: { search: search || undefined, status: status || undefined, priority: priority || undefined, assignedTo: assignedTo || undefined, sortBy, order, page, limit: 10 } })
      .then((r) => setData(r.data))
      .catch((e) => setError(errMsg(e)))
      .finally(() => setLoading(false));
    api.get("/tasks/stats").then((r) => setStats(r.data)).catch(() => {});
  }, [search, status, priority, assignedTo, sortBy, order, page]);
  useEffect(load, [load]);

  useEffect(() => {
    api.get("/users/assignees").then((r) => setAssignees(r.data)).catch(() => {});
  }, []);

  const toggleSort = (col) => {
    if (sortBy === col) update({ order: order === "asc" ? "desc" : "asc" }, false);
    else update({ sortBy: col, order: "asc" }, false);
  };
  const arrow = (col) => (sortBy === col ? (order === "asc" ? " ↑" : " ↓") : "");

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/tasks/${toDelete.id}`);
      toast("Даалгавар устгагдлаа");
      setToDelete(null);
      // Сүүлийн хуудасны сүүлийн мөр байсан бол өмнөх хуудас руу
      if (data.items.length === 1 && page > 1) update({ page: String(page - 1) }, false);
      else load();
    } catch (e) {
      toast(errMsg(e), "error");
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const rows = data?.items || [];
  const pages = data?.totalPages || 1;
  const statCount = { TODO: stats?.todo, IN_PROGRESS: stats?.inProgress, DONE: stats?.done };

  return (
    <div>
      <div className="page-head">
        <h1>Tasks</h1>
        <button className="btn-primary" onClick={() => navigate("/tasks/new")}>+ Create New Task</button>
      </div>

      <div className="filters">
        <input placeholder="Нэрээр хайх" value={searchText} onChange={(e) => setSearchText(e.target.value)} />
        <select value={status} onChange={(e) => update({ status: e.target.value })}>
          <option value="">All Status</option>
          {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select value={priority} onChange={(e) => update({ priority: e.target.value })}>
          <option value="">All Priority</option>
          {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
        <select value={assignedTo} onChange={(e) => update({ assignedTo: e.target.value })}>
          <option value="">All Assignees</option>
          {assignees.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </div>

      <div className="stat-row" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        {STATUSES.map((s) => (
          <button key={s.value} className={"stat" + (status === s.value ? " on" : "")}
            onClick={() => update({ status: status === s.value ? "" : s.value })}>
            <span>{s.label}</span><b>{statCount[s.value] ?? "–"}</b>
          </button>
        ))}
      </div>

      <div className="card table-card">
        {error ? <ErrorBox message={error} onRetry={load} /> : (
          <>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th><button className="sort-btn" onClick={() => toggleSort("title")}>Title{arrow("title")}</button></th>
                    <th><button className="sort-btn" onClick={() => toggleSort("status")}>Status{arrow("status")}</button></th>
                    <th><button className="sort-btn" onClick={() => toggleSort("priority")}>Priority{arrow("priority")}</button></th>
                    <th>Assignee</th>
                    <th><button className="sort-btn" onClick={() => toggleSort("dueDate")}>Due{arrow("dueDate")}</button></th>
                    <th><button className="sort-btn" onClick={() => toggleSort("createdAt")}>Created{arrow("createdAt")}</button></th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && <tr><td colSpan={7}><Spinner /></td></tr>}
                  {!loading && rows.map((t) => (
                    <tr key={t.id}>
                      <td><Link to={`/tasks/${t.id}`}>{t.title}</Link></td>
                      <td><StatusBadge status={t.status} /><OverdueBadge task={t} /></td>
                      <td><PriorityBadge priority={t.priority} /></td>
                      <td>{t.assignee?.name || "—"}</td>
                      <td className={isOverdue(t) ? "due-over" : ""}>{fmtDay(t.dueDate)}</td>
                      <td title={fmtDate(t.createdAt)}>{fmtDay(t.createdAt)}</td>
                      <td>
                        <Link className="link-btn" to={`/tasks/${t.id}`}>Харах</Link>
                        {t.permissions.canEdit && <Link className="link-btn" to={`/tasks/${t.id}/edit`}>Засах</Link>}
                        {t.permissions.canDelete && <button className="link-btn danger" onClick={() => setToDelete(t)}>Устгах</button>}
                      </td>
                    </tr>
                  ))}
                  {!loading && rows.length === 0 && <tr><td colSpan={7} className="empty">Даалгавар олдсонгүй</td></tr>}
                </tbody>
              </table>
            </div>

            <div className="table-foot">
              <div className="pager">
                <button disabled={page <= 1} onClick={() => update({ page: String(page - 1) }, false)}>‹</button>
                {Array.from({ length: pages }, (_, i) => (
                  <button key={i} className={page === i + 1 ? "cur" : ""} onClick={() => update({ page: String(i + 1) }, false)}>{i + 1}</button>
                ))}
                <button disabled={page >= pages} onClick={() => update({ page: String(page + 1) }, false)}>›</button>
              </div>
              <span className="total">Total {data?.total ?? 0} Data</span>
            </div>
          </>
        )}
      </div>

      {toDelete && (
        <ConfirmDialog
          title="Даалгавар устгах уу?"
          message={`"${toDelete.title}" даалгаврыг устгана. Энэ үйлдлийг буцаах боломжгүй.`}
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
