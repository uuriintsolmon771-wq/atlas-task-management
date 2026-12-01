export const STATUSES = [
  { value: "TODO", label: "To Do" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "DONE", label: "Done" },
];
export const PRIORITIES = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
];
export const statusLabel = (v) => STATUSES.find((s) => s.value === v)?.label || v;
export const priorityLabel = (v) => PRIORITIES.find((s) => s.value === v)?.label || v;

/** Axios алдаанаас хэрэглэгчид харуулах мессеж гаргана (NestJS: message нь string эсвэл string[]) */
export function errMsg(err, fallback = "Алдаа гарлаа. Дахин оролдоно уу.") {
  if (!err.response) return "Сервертэй холбогдож чадсангүй.";
  const m = err.response.data?.message;
  if (Array.isArray(m)) return m.join(". ");
  if (typeof m === "string") return m;
  return fallback;
}

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleString("mn-MN", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";
export const fmtDay = (d) => (d ? new Date(d).toLocaleDateString("mn-MN") : "—");

export const isOverdue = (t) => t.status !== "DONE" && t.dueDate && new Date(t.dueDate) < new Date();

// ISO <-> <input type="datetime-local">
export const toLocalInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
export const fromLocalInput = (v) => (v ? new Date(v).toISOString() : null);
