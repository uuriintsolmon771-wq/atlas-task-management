import { isOverdue, priorityLabel, statusLabel } from "../utils";

const STATUS_CLASS = { TODO: "to-do", IN_PROGRESS: "in-progress", DONE: "complete" };

export function StatusBadge({ status }) {
  return <span className={`pill status ${STATUS_CLASS[status]}`}>● {statusLabel(status)}</span>;
}

export function PriorityBadge({ priority }) {
  return <span className={`pill priority ${priority.toLowerCase()}`}>{priorityLabel(priority)}</span>;
}

export function OverdueBadge({ task }) {
  return isOverdue(task) ? <span className="pill status overdue" style={{ marginLeft: 6 }}>Overdue</span> : null;
}
