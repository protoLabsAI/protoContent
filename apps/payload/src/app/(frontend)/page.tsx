/**
 * Placeholder frontend. Phase 1 scaffold — the real marketing site lands in
 * Phase 8 of ADR 0001. This page exists so `pnpm dev` serves something at /.
 */

export default function HomePage() {
  return (
    <main
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "1.5rem",
        maxWidth: "640px",
        margin: "6rem auto",
        padding: "0 1.5rem",
        lineHeight: 1.6,
      }}
    >
      <h1 style={{ fontSize: "1.5rem", fontWeight: 600, margin: 0 }}>
        protoLabs.studio
      </h1>
      <p style={{ margin: 0, opacity: 0.85 }}>
        Marketing hub bootstrap. The frontend lands in ADR&nbsp;0001 Phase&nbsp;8.
      </p>
      <p style={{ margin: 0, opacity: 0.6, fontSize: "0.9rem" }}>
        Admin: <a href="/admin">/admin</a> · API:{" "}
        <a href="/api/voice-principles">/api/voice-principles</a>
      </p>
    </main>
  );
}
