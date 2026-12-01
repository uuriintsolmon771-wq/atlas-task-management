import { useCallback, useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { ErrorBox, Spinner, useToast } from "../components/Feedback";
import { errMsg, fmtDay } from "../utils";

export default function Users() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setError("");
    api.get("/users").then((r) => setUsers(r.data)).catch((e) => setError(errMsg(e)));
  }, []);
  useEffect(load, [load]);

  const changeRole = async (u, role) => {
    try {
      const r = await api.patch(`/users/${u.id}/role`, { role });
      setUsers((list) => list.map((x) => (x.id === u.id ? r.data : x)));
      toast(`${u.name}: эрх ${role} боллоо`);
    } catch (e) {
      toast(errMsg(e), "error");
    }
  };

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!users) return <Spinner />;

  return (
    <div>
      <div className="page-head"><h1>Users</h1></div>
      <div className="card table-card table-scroll">
        <table>
          <thead><tr><th>ID</th><th>Нэр</th><th>Email</th><th>Эрх</th><th>Бүртгүүлсэн</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.id}</td>
                <td>{u.name}{u.id === me.id && <span className="muted-text"> (та)</span>}</td>
                <td>{u.email}</td>
                <td>
                  <select value={u.role} disabled={u.id === me.id} onChange={(e) => changeRole(u, e.target.value)}>
                    <option value="USER">USER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </td>
                <td>{fmtDay(u.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
