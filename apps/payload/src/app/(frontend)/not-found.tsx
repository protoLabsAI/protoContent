import Link from "next/link";
import { Eyebrow } from "@protolabsai/ui/primitives";
import { Container, Section } from "@protolabsai/ui/layout";
import { HeroActions, Lead } from "@protolabsai/ui/marketing";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <Section>
      <Container>
        <Eyebrow>404</Eyebrow>
        <h1>No page at this path.</h1>
        <Lead>The link is dead or the page moved. Here&apos;s where to go instead.</Lead>
        <HeroActions>
          <Link href="/" className="pl-btn pl-btn--primary">
            Home
          </Link>
          <Link href="/blog" className="pl-btn">
            Breakdowns
          </Link>
        </HeroActions>
      </Container>
    </Section>
  );
}
