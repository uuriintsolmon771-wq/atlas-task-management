import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../auth/AuthContext";
import { useToast } from "../components/Feedback";
import { errMsg } from "../utils";
import { APP_NAME, APP_SUFFIX } from "../config";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Нэрээ оруулна уу";
    if (!EMAIL_RE.test(form.email)) e.email = "Зөв email оруулна уу";
    if (form.password.length < 8) e.password = "Нууц үг 8-аас доошгүй тэмдэгттэй байна";
    if (form.confirmPassword !== form.password) e.confirmPassword = "Нууц үг таарахгүй байна";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setServerError("");
    if (!validate()) return;
    setBusy(true);
    try {
      await register({ ...form, name: form.name.trim(), email: form.email.trim() });
      toast("Амжилттай бүртгэгдлээ. Одоо нэвтэрнэ үү.");
      navigate("/login");
    } catch (err) {
      setServerError(errMsg(err)); // 409: Email is already registered
    } finally {
      setBusy(false);
    }
  };

  const Field = ({ k, label, type = "text", auto }) => (
    <label className={"field" + (errors[k] ? " has-err" : "")}>
      {label}
      <input type={type} autoComplete={auto} value={form[k]} onChange={set(k)} />
      {errors[k] && <span className="err">{errors[k]}</span>}
    </label>
  );

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={submit} noValidate>
        <div className="logo" style={{ paddingLeft: 0 }}>◍ {APP_NAME} <small>{APP_SUFFIX}</small></div>
        <h1>Бүртгүүлэх</h1>
        <p className="muted-text" style={{ marginBottom: 20 }}>Шинэ бүртгэл үүсгэнэ үү.</p>
        {serverError && <div className="form-error" role="alert">{serverError}</div>}

        {Field({ k: "name", label: "Нэр", auto: "name" })}
        {Field({ k: "email", label: "Email", type: "email", auto: "email" })}
        {Field({ k: "password", label: "Нууц үг (8+ тэмдэгт)", type: "password", auto: "new-password" })}
        {Field({ k: "confirmPassword", label: "Нууц үг давтах", type: "password", auto: "new-password" })}

        <button className="btn-primary" style={{ width: "100%" }} disabled={busy}>{busy ? "Бүртгэж байна..." : "Бүртгүүлэх"}</button>
        <p className="muted-text" style={{ textAlign: "center", marginTop: 16 }}>
          Бүртгэлтэй юу? <Link to="/login" style={{ color: "#1d4ed8" }}>Нэвтрэх</Link>
        </p>
      </form>
    </div>
  );
}
