import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Splash, BootGate, BrandGradientDef } from "./splash";
import { Button } from "./primitives";

const meta: Meta = { title: "Components/Splash" };
export default meta;
type Story = StoryObj;

// A stand-in brand mark. Real apps pass their own logo; reference
// `url(#pl-brand-gradient)` to gradient-fill it to match the wordmark.
const Mark = ({ gradient }: { gradient?: boolean }) => (
  <svg viewBox="0 0 24 24" width="72" height="72" fill="none"
    stroke={gradient ? "url(#pl-brand-gradient)" : "var(--pl-color-accent)"}
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="8" width="16" height="12" rx="2" /><path d="M12 8V4H8" />
    <path d="M2 14h2M20 14h2M9 13v2M15 13v2" />
  </svg>
);

/** Brand bumper — gradient wordmark + matching gradient logo (the logo references
 *  the shipped `#pl-brand-gradient` def). Toggle the gradient off for solid. */
export const Brand: Story = {
  render: () => {
    function Demo() {
      const [gradient, setGradient] = useState(true);
      const [show, setShow] = useState(true);
      return (
        <div style={{ position: "relative", height: 360, border: "1px solid var(--pl-color-border)", borderRadius: 8, overflow: "hidden" }}>
          <BrandGradientDef />
          <div style={{ padding: 16, display: "flex", gap: 8 }}>
            <Button onClick={() => setShow((v) => !v)}>{show ? "Hide" : "Show"} splash</Button>
            <Button variant="ghost" onClick={() => setGradient((v) => !v)}>gradient: {String(gradient)}</Button>
          </div>
          {show && (
            <Splash gradient={gradient} word="protoLabs.studio" logo={<Mark gradient={gradient} />}
              className="pl-splash--demo" />
          )}
          <style>{`.pl-splash--demo{position:absolute}`}</style>
        </div>
      );
    }
    return <Demo />;
  },
};

/** Self-dismissing: holds, then fades out (the ORBIS path). Click to replay. */
export const SelfDismiss: Story = {
  render: () => {
    function Demo() {
      const [k, setK] = useState(0);
      return (
        <div style={{ position: "relative", height: 360, border: "1px solid var(--pl-color-border)", borderRadius: 8, overflow: "hidden" }}>
          <BrandGradientDef />
          <div style={{ padding: 16 }}><Button onClick={() => setK((n) => n + 1)}>Replay</Button></div>
          <Splash key={k} word="protoLabs.studio" logo={<Mark gradient />} holdMs={1500} fadeMs={550}
            className="pl-splash--demo" />
          <style>{`.pl-splash--demo{position:absolute}`}</style>
        </div>
      );
    }
    return <Demo />;
  },
};

/** Cold-start gate — mark + spinner + title + detail + an escape action. Toggle to
 *  the failed state: the spinner drops and the copy flips to error + Retry (announced
 *  via the gate's own `role="status"` live-region). */
export const Boot: Story = {
  render: () => {
    function Demo() {
      const [failed, setFailed] = useState(false);
      return (
        <div style={{ position: "relative", height: 360, border: "1px solid var(--pl-color-border)", borderRadius: 8, overflow: "hidden" }}>
          <div style={{ padding: 16, position: "relative", zIndex: 1 }}>
            <Button onClick={() => setFailed((v) => !v)}>state: {failed ? "failed" : "loading"}</Button>
          </div>
          <BootGate
            state={failed ? "failed" : "loading"}
            logo={<Mark gradient />}
            title={failed ? "ORBIS isn't responding" : "Starting ORBIS…"}
            detail={
              failed
                ? "The engine didn't come up. Check the logs, then retry."
                : "Warming up models — first launch can take a minute."
            }
            action={
              failed ? (
                <Button size="sm" onClick={() => setFailed(false)}>Retry</Button>
              ) : (
                <Button variant="ghost" size="sm">View logs</Button>
              )
            }
            className="pl-bootgate--demo"
          />
          <style>{`.pl-bootgate--demo{position:absolute}`}</style>
        </div>
      );
    }
    return <Demo />;
  },
};
