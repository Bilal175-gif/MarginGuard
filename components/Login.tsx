"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, PlayCircle, ShieldCheck } from "lucide-react";
import { useDemo } from "@/lib/demo";
import { DEMO_VISUALS, PERSONAS } from "@/lib/media";
import Brand from "./Brand";

export default function Login() {
  const demo = useDemo(),
    router = useRouter(),
    [email, setEmail] = useState("owner@marginguard.demo"),
    [password, setPassword] = useState("demo1234"),
    [show, showPassword] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 6) {
      setError("Enter a valid email and a password of at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      const role = email.toLowerCase().includes("clerk") ? "Clerk" : "Owner";
      await demo.login(role);
      router.push(role === "Clerk" ? "/clerk/dashboard" : "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mg-login">
      <section className="mg-login-story">
        <Brand />
        <div>
          <span className="mg-kicker">IntraTech 3.0 · Financial operations</span>
          <h1>
            Every order.
            <br />
            Every rupee.
            <br />
            <em>Accounted for.</em>
          </h1>
          <p>
            See what your courier paid, what each order earned, and where margin slipped away.
          </p>
          <div className="mg-login-showcase">
            <img
              src={DEMO_VISUALS.hero}
              alt="MarginGuard COD reconciliation and margin protection preview"
              className="mg-login-hero-img"
            />
            <div className="mg-login-ai-strip">
              <img src={PERSONAS.AI.avatar} alt={PERSONAS.AI.name} />
              <span>
                <b>Mina · Product Guide</b> is ready inside with a 60-second interactive walkthrough.
              </span>
            </div>
          </div>
          <div className="mg-login-proof">
            <ShieldCheck size={20} /> Day 1 interactive demonstration ·{" "}
            <Link
              href="/demo"
              style={{ color: "#A0E0EF", textDecoration: "underline", display: "inline-flex", alignItems: "center", gap: 4 }}
            >
              <PlayCircle size={15} /> Watch How-to-Use Demo
            </Link>
          </div>
        </div>
        <small>MarginGuard · Pakistani e-commerce finance</small>
      </section>

      <main className="mg-login-form">
        <div className="mg-login-box">
          <span className="mg-kicker">Welcome back</span>
          <h2>Sign in to MarginGuard</h2>
          <p>Use a demo persona avatar below to explore the workspace.</p>
          <form onSubmit={submit}>
            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
              />
            </label>
            <label>
              Password
              <span className="mg-password">
                <input
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => showPassword(!show)}
                  aria-label={show ? "Hide password" : "Show password"}
                >
                  {show ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </label>
            {error && (
              <div className="mg-error" role="alert">
                {error}
              </div>
            )}
            <button className="mg-primary mg-wide" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"} <ArrowRight size={17} />
            </button>
          </form>

          <div className="mg-demo-logins">
            <span>Quick demo access · Click a persona avatar</span>
            <div className="mg-persona-grid">
              <button
                type="button"
                className={`mg-persona-btn ${!email.toLowerCase().includes("clerk") ? "selected" : ""}`}
                onClick={() => {
                  setEmail("owner@marginguard.demo");
                  setPassword("demo1234");
                  setError("");
                }}
              >
                <img src={PERSONAS.Owner.avatar} alt={PERSONAS.Owner.name} />
                <div>
                  <b>{PERSONAS.Owner.name}</b>
                  <small>Business Owner</small>
                </div>
              </button>
              <button
                type="button"
                className={`mg-persona-btn ${email.toLowerCase().includes("clerk") ? "selected" : ""}`}
                onClick={() => {
                  setEmail("clerk@marginguard.demo");
                  setPassword("demo1234");
                  setError("");
                }}
              >
                <img src={PERSONAS.Clerk.avatar} alt={PERSONAS.Clerk.name} />
                <div>
                  <b>{PERSONAS.Clerk.name}</b>
                  <small>Billing Clerk</small>
                </div>
              </button>
            </div>
            <Link
              href="/demo"
              style={{
                width: "100%",
                textAlign: "center",
                marginTop: 6,
                fontSize: 13,
                fontWeight: 600,
                color: "#005A9C",
              }}
            >
              Or explore the Interactive How-to-Use Demo first →
            </Link>
          </div>
          <small>Demo credentials and sessions are simulated in this browser.</small>
        </div>
      </main>
    </div>
  );
}
