import { Button } from "@protolabsai/ui/primitives";
import { useEffect, useState } from "react";

import { Dashboard } from "./components/Dashboard";
import { Drawer } from "./components/Drawer";
import { Inbox } from "./components/Inbox";
import { OfflineBar } from "./components/OfflineBar";
import { Workspace } from "./components/Workspace";
import { getConfig, IS_PLUGIN, setConfig } from "./lib";
import { useCockpit } from "./store";

function ConnectBar() {
  const [base, setBase] = useState(getConfig().base);
  const [key, setKey] = useState(getConfig().key);
  const loadIdeas = useCockpit((s) => s.loadIdeas);
  const loadInbox = useCockpit((s) => s.loadInbox);
  const loadBoard = useCockpit((s) => s.loadBoard);
  const error = useCockpit((s) => s.error);

  const connect = () => {
    setConfig(base, key);
    void loadIdeas();
    void loadInbox();
    void loadBoard();
  };

  return (
    <div className="connect">
      <span>Payload</span>
      <input className="pl-field__input grow" value={base} onChange={(e) => setBase(e.target.value)} placeholder="https://protolabs.studio" />
      <input className="pl-field__input" value={key} onChange={(e) => setKey(e.target.value)} placeholder="operator API key" type="password" />
      <Button onClick={connect}>Connect</Button>
      {error ? <span style={{ color: "var(--pl-color-status-error)" }}>{error}</span> : null}
    </div>
  );
}

export function App() {
  const loadIdeas = useCockpit((s) => s.loadIdeas);
  const loadInbox = useCockpit((s) => s.loadInbox);
  const loadBoard = useCockpit((s) => s.loadBoard);
  const view = useCockpit((s) => s.view);

  useEffect(() => {
    // Plugin mode: auth + base come from the console (bearer + proxy), so bootstrap
    // immediately. Standalone: only once an operator key has been entered.
    if (IS_PLUGIN || getConfig().key) {
      void loadIdeas();
      void loadInbox();
      void loadBoard();
    }
  }, [loadIdeas, loadInbox, loadBoard]);

  return (
    <div className="app">
      <Drawer />
      <div className="main">
        <OfflineBar />
        {IS_PLUGIN ? null : <ConnectBar />}
        {view === "board" ? <Dashboard /> : view === "inbox" ? <Inbox /> : <Workspace />}
      </div>
    </div>
  );
}
