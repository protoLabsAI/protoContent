import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "./internal";

/** The one gradient — the tagline word treatment. Foundation §1 + §13. */
export function GradientText({ children }: { children: ReactNode }) {
  return <span className="pl-gradient-text">{children}</span>;
}

/** Hero header — put an <h1> + <Lead> + <HeroActions> inside. */
export function Hero({ className, ...rest }: HTMLAttributes<HTMLElement>) {
  return <header className={cx("pl-hero", className)} {...rest} />;
}
/** Button row under the hero lead. */
export function HeroActions({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-hero__cta", className)} {...rest} />;
}

/** Large muted intro paragraph (hero size). */
export function Lead({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cx("pl-lead", className)} {...rest} />;
}

/** Section heading — self-contained h2 (doesn't rely on a global reset). */
export function Heading({ className, ...rest }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cx("pl-heading", className)} {...rest} />;
}

/** Muted paragraph that introduces a section (body size). */
export function SectionIntro({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cx("pl-section-intro", className)} {...rest} />;
}

/** Numbered process list — wrap Step children. */
export function Steps({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-steps", className)} {...rest} />;
}
export function Step({ n, title, children }: { n: ReactNode; title: ReactNode; children: ReactNode }) {
  return (
    <div className="pl-step">
      <div className="pl-step__num">{n}</div>
      <div>
        <div className="pl-step__title">{title}</div>
        <div className="pl-step__body">{children}</div>
      </div>
    </div>
  );
}

/** Checklist — wrap Check children. The ✓ mark is rendered for you. */
export function Checks({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-checks", className)} {...rest} />;
}
export function Check({ children, mark = "✓" }: { children: ReactNode; mark?: ReactNode }) {
  return (
    <div className="pl-check">
      <span className="pl-check__mark" aria-hidden>
        {mark}
      </span>
      <span>{children}</span>
    </div>
  );
}

/** Two-column deliverable cards (left-border, mono title). */
export function Deliverables({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-deliverables", className)} {...rest} />;
}
export function Deliverable({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="pl-deliverable">
      <div className="pl-deliverable__title">{title}</div>
      <div className="pl-deliverable__body">{children}</div>
    </div>
  );
}

/** Blog index list — wrap PostItem children. */
export function PostList({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-post-list", className)} {...rest} />;
}
export type PostItemProps = { meta?: ReactNode; title: ReactNode; excerpt?: ReactNode; href: string };
export function PostItem({ meta, title, excerpt, href }: PostItemProps) {
  return (
    <a className="pl-post-item" href={href}>
      {meta != null && <div className="pl-post-item__meta">{meta}</div>}
      <div className="pl-post-item__title">{title}</div>
      {excerpt != null && <div className="pl-post-item__excerpt">{excerpt}</div>}
    </a>
  );
}

/** Long-form rich-text wrapper (blog post body, docs). */
export function Prose({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("pl-prose", className)} {...rest} />;
}

// ── Changelog (release timeline) — the standard marketing changelog layout ────

/** Changelog timeline — newest first. Wrap ChangelogEntry children. */
export function Changelog({ className, ...rest }: HTMLAttributes<HTMLOListElement>) {
  return <ol className={cx("pl-changelog", className)} {...rest} />;
}

/** One release on the timeline. `latest` accents the dot + version pill. Put
 *  ChangelogChange children inside. */
export function ChangelogEntry({
  version,
  date,
  latest,
  href,
  children,
}: {
  version: ReactNode;
  date?: ReactNode;
  latest?: boolean;
  /** Links the version pill (e.g. to the GitHub release / download). */
  href?: string;
  children: ReactNode;
}) {
  return (
    <li className={cx("pl-changelog__entry", latest && "pl-changelog__entry--latest")}>
      <span className="pl-changelog__dot" aria-hidden />
      <div className="pl-changelog__body">
        <div className="pl-changelog__meta">
          {href ? (
            <a className="pl-changelog__version" href={href}>
              {version}
            </a>
          ) : (
            <span className="pl-changelog__version">{version}</span>
          )}
          {date != null && <span className="pl-changelog__date">{date}</span>}
          {latest && <span className="pl-changelog__latest">latest</span>}
        </div>
        <div className="pl-changelog__changes">{children}</div>
      </div>
    </li>
  );
}

/** A single change line. Flat (em-dash) for user-facing notes, or pass a `tag`
 *  (added / changed / fixed / removed) for a technical changelog. */
export function ChangelogChange({
  tag,
  children,
}: {
  tag?: "added" | "changed" | "fixed" | "removed";
  children: ReactNode;
}) {
  return (
    <div className="pl-changelog__change">
      {tag ? (
        <span className={cx("pl-changelog__tag", `pl-changelog__tag--${tag}`)}>{tag}</span>
      ) : (
        <span className="pl-changelog__bullet" aria-hidden>
          —
        </span>
      )}
      <span>{children}</span>
    </div>
  );
}
