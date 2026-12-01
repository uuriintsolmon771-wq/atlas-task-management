import { useState } from "react";
import api from "../api/client";
import { useToast } from "../components/Feedback";
import { errMsg } from "../utils";
import { loadPrefs, savePrefs } from "../prefs";

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" };

export default function Settings() {
  const toast = useToast();
  const [prefs, setPrefs] = useState(loadPrefs);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);

  const updatePrefs = (patch) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    savePrefs(next);
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (ev) => {
    ev.preventDefault();
    setServerError("");
    const e = {};
    if (!form.currentPassword) e.currentPassword = "Одоогийн нууц үгээ оруулна уу";
    if (form.newPassword.length < 8) e.newPassword = "Нууц үг 8-аас доошгүй тэмдэгттэй байна";
    if (form.confirmPassword !== form.newPassword) e.confirmPassword = "Нууц үг таарахгүй байна";
    setErrors(e);
    if (Object.keys(e).length) return;

    setBusy(true);
    try {
      await api.patch("/auth/password", form);
      toast("Нууц үг амжилттай солигдлоо");
      setForm(EMPTY);
    } catch (err) {
      setServerError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const Field = (k, label) => (
    <label className={"field" + (errors[k] ? " has-err" : "")}>
      {label}
      <input type="password" autoComplete={k === "currentPassword" ? "current-password" : "new-password"} value={form[k]} onChange={set(k)} />
      {errors[k] && <span className="err">{errors[k]}</span>}
    </label>
  );

  return (
    <div style={{ maxWidth: 640 }}>
      <div className="page-head"><h1>Settings</h1></div>

      <div className="card" style={{ padding: 24, marginBottom: 16 }}>
        <h3>Харагдах байдал</h3>
        <label className="field">
          Загвар (theme)
          <select value={prefs.theme} onChange={(e) => updatePrefs({ theme: e.target.value })}>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <label className="switch-row">
          <span>Нягт хүснэгт (compact)</span>
          <input type="checkbox" checked={prefs.compact} onChange={(e) => updatePrefs({ compact: e.target.checked })} />
        </label>
        <p className="muted-text">Энэ тохиргоо зөвхөн таны browser дээр хадгалагдана.</p>
      </div>

      <form className="card" style={{ padding: 24 }} onSubmit={submit} noValidate>
        <h3>Нууц үг солих</h3>
        {serverError && <div className="form-error" role="alert">{serverError}</div>}
        {Field("currentPassword", "Одоогийн нууц үг")}
        {Field("newPassword", "Шинэ нууц үг (8+ тэмдэгт)")}
        {Field("confirmPassword", "Шинэ нууц үг давтах")}
        <button className="btn-primary" disabled={busy}>{busy ? "Солиж байна..." : "Нууц үг солих"}</button>
      </form>
    </div>
  );
}