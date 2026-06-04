import { useEffect, useState } from "react";

import { Drawer } from "./components/Drawer";
import { Workspace } from "./components/Workspace";
import { getConfig, setConfig } from "./lib";
import { useCockpit } from "./store";

function ConnectBar() {
  const [base, setBase] = useState(getConfig().base);
  const [key, setKey] = useState(getConfig().key);
  const loadIdeas = useCockpit((s) => s.loadIdeas);
  const error = useCockpit((s) => s.error);

  const connect = () => {
    setConfig(base, key);
    void loadIdeas();
  };

  return (
    <div className="connect">
      <span>Payload</span>
      <input className="grow" value={base} onChange={(e) => setBase(e.target.value)} placeholder="https://protolabs.studio" />
      <input value={key} onChange={(e) => setKey(e.target.value)} placeholder="operator API key" type="password" />
      <button className="btn" onClick={connect}>
        Connect
      </button>
      {error ? <span style={{ color: "var(--err)" }}>{error}</span> : null}
    </div>
  );
}

export function App() {
  const loadIdeas = useCockpit((s) => s.loadIdeas);
  useEffect(() => {
    if (getConfig().key) void loadIdeas();
  }, [loadIdeas]);

  return (
    <div className="app">
      <Drawer />
      <div className="main">
        <ConnectBar />
        <Workspace />
      </div>
    </div>
  );
}
