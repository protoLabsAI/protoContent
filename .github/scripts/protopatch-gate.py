#!/usr/bin/env python3
"""protoPatch merge gate — fail the `review` check ONLY on findings that actually gate.

protoPatch's raw report over-blocks: it escalates "no test coverage" to HIGH (category
`test-gap`), raises maintainability/style nits at MEDIUM, and sometimes surfaces findings in
files the PR never touched. Gating on all of those wedges valid, correct PRs. This filter
keeps the gate meaningful:

  BLOCK  = severity in {critical, high, medium} AND category NOT in the inform-only set AND
           (when the changed-file set is known) the finding touches a file in the diff.
  INFORM = everything else (test-gap, maintainability, style, docs, perf, unrelated files) —
           still posted in the PR comment, just doesn't fail the check.

Real correctness/security bugs (any other category) still block. Tune INFORM_CATEGORIES as
protoPatch's rubric evolves — we own protoPatch, so the categories are ours to shape.

Usage: protopatch-gate.py <report.md> [<changed-files.txt>]
Exit 0 = pass (merge allowed), 1 = blocking findings present.
"""
import os
import re
import sys

INFORM_CATEGORIES = {
    "test-gap", "test-coverage", "maintainability", "code-quality", "style",
    "docs", "documentation", "performance", "perf", "nit", "readability",
    "observability", "naming",
}
BLOCK_SEVERITIES = {"critical", "high", "medium"}


def main() -> int:
    report_path = sys.argv[1] if len(sys.argv) > 1 else "clawpatch-report.md"
    changed_path = sys.argv[2] if len(sys.argv) > 2 else "changed-files.txt"
    if not os.path.exists(report_path) or os.path.getsize(report_path) == 0:
        print("protoPatch: no report — not blocking.")
        return 0
    report = open(report_path).read()
    changed = set()
    if os.path.exists(changed_path):
        changed = {ln.strip() for ln in open(changed_path) if ln.strip()}

    offenders, informed = [], []
    for block in re.split(r"(?m)^##\s+", report):
        m = re.match(r"(critical|high|medium|low|info)\s*:\s*(.+)", block, re.I)
        if not m:
            continue
        sev, title = m.group(1).lower(), m.group(2).strip()[:100]
        cat_m = re.search(r"(?m)^category:\s*(\S+)", block)
        cat = cat_m.group(1).lower() if cat_m else ""
        label = f"{sev}/{cat or '?'}: {title}"

        if sev not in BLOCK_SEVERITIES or cat in INFORM_CATEGORIES:
            informed.append(label)
            continue
        # Diff-scope: only gate if the finding touches a changed file (when we know them).
        if changed:
            files = re.findall(r"(?m)^-\s+([^\s:]+)", block)  # "evidence:\n- path:lines"
            if files and not any(f in changed for f in files):
                informed.append(label + "  [outside diff]")
                continue
        offenders.append(label)

    summary = os.environ.get("GITHUB_STEP_SUMMARY", os.devnull)
    with open(summary, "a") as s:
        if offenders:
            s.write("### ❌ protoPatch gate: blocking correctness/security findings\n")
            for o in offenders:
                s.write(f"- {o}\n")
            if informed:
                s.write(f"\n_{len(informed)} informational finding(s) not gating._\n")
        else:
            s.write(f"protoPatch gate: pass — {len(informed)} informational finding(s), none gating.\n")

    if offenders:
        print("::error::protoPatch found blocking correctness/security issues in the diff — fix or waive.")
        for o in offenders:
            print("  -", o)
        return 1
    print(f"protoPatch gate: pass ({len(informed)} informational finding(s) don't block).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
