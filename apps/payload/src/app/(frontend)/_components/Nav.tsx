import Link from "next/link";

export function Nav() {
  return (
    <header className="nav">
      <div className="nav-inner">
        <Link href="/" className="nav-brand" aria-label="protoLabs.studio home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/protolabs-logo.svg" alt="protoLabs.studio" />
        </Link>
        <nav className="nav-links" aria-label="Primary">
          <Link href="/work">Work</Link>
          <Link href="/blog">Blog</Link>
          <Link href="/consulting">Consulting</Link>
          <Link href="/admin">Admin</Link>
          <a href="https://github.com/protoLabsAI" target="_blank" rel="noreferrer noopener">
            GitHub
          </a>
        </nav>
      </div>
    </header>
  );
}
