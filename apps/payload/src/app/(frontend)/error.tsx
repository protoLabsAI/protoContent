"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Eyebrow } from "@protolabsai/ui/primitives";
import { Container, Section } from "@protolabsai/ui/layout";
import { HeroActions, Lead } from "@protolabsai/ui/marketing";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface to the server logs; no client error tracking is wired yet.
    console.error(error);
  }, [error]);

  return (
    <Section>
      <Container>
        <Eyebrow>Error</Eyebrow>
        <h1>Something broke on our end.</h1>
        <Lead>The page hit a server error. We log these; try again, or head back.</Lead>
        <HeroActions>
          <button type="button" onClick={reset} className="pl-btn pl-btn--primary">
            Try again
          </button>
          <Link href="/" className="pl-btn">
            Home
          </Link>
        </HeroActions>
      </Container>
    </Section>
  );
}
