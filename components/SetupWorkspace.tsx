"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Brand from "./Brand";
import "./live.css";

export default function SetupWorkspace() {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitted = useRef(false);
  const router = useRouter();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || submitted.current) return;
    submitted.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/workspace", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        cache:"no-store",
        body:JSON.stringify({name}),
      });
      const body = await response.json();
      if (!response.ok) throw Error(body.error || "Could not create workspace.");
      const role = body.data?.role;
      const destination = role === "clerk" ? "/clerk/dashboard" : "/dashboard";
      router.replace(destination);
      router.refresh();
      window.setTimeout(() => window.location.assign(destination), 100);
    } catch (caught) {
      submitted.current = false;
      setError(caught instanceof Error ? caught.message : "Could not create workspace.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="live-setup">
      <Link href="/"><Brand /></Link>
      <div className="live-auth-card">
        <span className="live-kicker">ONE LAST STEP</span>
        <h1>Create your organization</h1>
        <p>Your organization keeps its orders, settlements and financial records separate from other teams.</p>
        <form onSubmit={submit}>
          <label>
            Organization name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              maxLength={100}
              required
              disabled={busy}
              placeholder="Your store name"
            />
          </label>
          {error && <div className="live-message" role="alert">{error}</div>}
          <button className="live-primary" disabled={busy}>
            {busy ? "Creating…" : "Create workspace →"}
          </button>
        </form>
      </div>
    </main>
  );
}
