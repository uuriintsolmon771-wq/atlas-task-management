import { Link } from "react-router";

export default function NotFound() {
  return (
    <div className="state-box">
      <h1 style={{ fontSize: 64 }}>404</h1>
      <p>Хуудас олдсонгүй.</p>
      <Link to="/dashboard" className="btn-primary" style={{ display: "inline-block", marginTop: 12 }}>Dashboard руу буцах</Link>
    </div>
  );
}
