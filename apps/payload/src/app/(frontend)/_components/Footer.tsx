import Link from "next/link";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="footer">
      <div className="container">
        <div>
          <div style={{ fontFamily: "var(--font-mono)", color: "var(--fg)" }}>
            protoLabs.studio
          </div>
          <div style={{ marginTop: "0.3rem", fontSize: 12 }}>
            We build systems that build themselves.
          </div>
          <div style={{ marginTop: "0.6rem", fontSize: 12 }}>
            © {year} · MIT · PWYW
          </div>
        </div>
        <div style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap" }}>
          <Link href="/work">Work</Link>
          <Link href="/blog">Blog</Link>
          <Link href="/consulting">Consulting</Link>
          <a href="https://github.com/protoLabsAI" target="_blank" rel="noreferrer noopener">GitHub</a>
        </div>
      </div>
    </footer>
  );
}
