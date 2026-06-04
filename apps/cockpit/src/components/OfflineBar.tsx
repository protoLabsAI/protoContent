/**
 * OfflineBar — a top strip shown when the browser goes offline. The cockpit
 * writes straight to Payload, so offline means edits and gates won't land; the
 * operator should know before they keep typing. (Offline-tolerant write queueing
 * is a later feature; this just surfaces the state.)
 */

import { useEffect, useState } from "react";

export function OfflineBar() {
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  if (online) return null;
  return <div className="offline-bar">Offline — edits and gates won’t reach Payload until you reconnect.</div>;
}
