import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "../auth/AuthContext";
import { errMsg } from "../utils";
import { APP_NAME, APP_SUFFIX } from "../config";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);

  const validate = () => {
    const e = {};
    if (!EMAIL_RE.test(form.email)) e.email = "Зөв email оруулна уу";
    if (!form.password) e.password = "Нууц үгээ оруулна уу";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setServerError("");
    if (!validate()) return;
    setBusy(true);
    try {
      await login(form.email.trim(), form.password);
      navigate(location.state?.from || "/dashboard", { replace: true });
    } catch (err) {
      setServerError(err.response?.status === 429 ? "Хэт олон оролдлого. 1 минутын дараа дахин оролдоно уу." : errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={submit} noValidate>
        <div className="logo" style={{ paddingLeft: 0 }}>◍ {APP_NAME} <small>{APP_SUFFIX}</small></div>
        <h1>Нэвтрэх</h1>
        <p className="muted-text" style={{ marginBottom: 20 }}>Бүртгэлтэй email, нууц үгээрээ нэвтэрнэ үү.</p>

        {serverError && <div className="form-error" role="alert">{serverError}</div>}

        <label className={"field" + (errors.email ? " has-err" : "")}>
          Email
          <input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          {errors.email && <span className="err">{errors.email}</span>}
        </label>
        <label className={"field" + (errors.password ? " has-err" : "")}>
          Нууц үг
          <input type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          {errors.password && <span className="err">{errors.password}</span>}
        </label>

        <button className="btn-primary w-full" style={{ width: "100%" }} disabled={busy}>{busy ? "Нэвтэрч байна..." : "Нэвтрэх"}</button>
        <p className="muted-text" style={{ textAlign: "center", marginTop: 16 }}>
          Бүртгэлгүй юу? <Link to="/register" style={{ color: "#1d4ed8" }}>Бүртгүүлэх</Link>
        </p>
      </form>
    </div>
  );
}
