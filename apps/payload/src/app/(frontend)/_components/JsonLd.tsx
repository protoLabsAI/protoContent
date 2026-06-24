import React from "react";

/**
 * Inline a JSON-LD <script>. The data is app-built (see _lib/structured-data),
 * but blog title/excerpt come from the DB, so escape `<` to `<` — that
 * neutralizes a `</script>` breakout while keeping the JSON valid.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
