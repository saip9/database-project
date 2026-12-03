"use client";
import { useState } from "react";
import Header from "@/components/Header"
import Footer from "@/components/Footer"

export default function SqlInjection() {
  // can choose between vulnerable and safe mode
  const [mode, setMode] = useState<"vulnerable" | "safe">("vulnerable");
  const [name, setName] = useState("");
  const [tag, setTag] = useState("");
  const [out, setOut] = useState<any>(null);

  async function search(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const qs = new URLSearchParams({ name, tag });
    const res = await fetch(`/sql-injection/${mode}?${qs}`);
    setOut(await res.json());
  }

  return (
    <div >
      <Header /> 
      <h1>SQL Injection</h1>
      <form onSubmit={search}>
        <select value={mode} onChange={(e) => setMode(e.target.value as any)}>
          <option value="vulnerable">Vulnerable</option>
          <option value="safe">Prepared statement</option>
        </select><br />
        Name: <input value={name} onChange={(e) => setName(e.target.value)} /><br />
        Tag: <input value={tag} onChange={(e) => setTag(e.target.value)} /><br />
        <button type="submit">Search</button>
      </form>

      {out && (
        <>
          {out.query && <p><b>Query:</b> <code>{out.query}</code></p>}
          {out.error && <p style={{ color: "red" }}>Error: {out.error}</p>}
          <pre>{JSON.stringify(out.rows, null, 2)}</pre>
        </>
      )}
      <Footer />
    </div>
  );
}