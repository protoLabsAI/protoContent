import { create } from "zustand";

import {
  type BoardCard,
  type BoardStage,
  type Chain,
  combineIdeas,
  createIdea,
  type Idea,
  killIdea,
  loadBoard,
  loadChain,
  loadInbox,
  loadWorkspaces,
  patch,
  promoteIdea,
  type Stage,
} from "./lib";

type View = "inbox" | "board" | "workspace";

interface CockpitState {
  view: View;
  /** Workspace ideas (accepted + promoted) — the drawer. */
  ideas: Idea[];
  /** Triage inbox (raw + refined) + its multi-select. */
  inbox: Idea[];
  inboxSel: Set<string | number>;
  board: Record<BoardStage, BoardCard[]> | null;
  activeIdeaId: string | number | null;
  chain: Chain | null;
  stage: Stage;
  loading: boolean;
  /** A gate's agent is writing the next stage — we're polling for it to land. */
  generating: boolean;
  error: string | null;

  setView: (view: View) => void;
  loadIdeas: () => Promise<void>;
  loadInbox: () => Promise<void>;
  loadBoard: () => Promise<void>;
  openWorkspace: (idea: Idea) => Promise<void>;
  newWorkspace: (title: string) => Promise<void>;
  setStage: (stage: Stage) => void;
  refreshChain: () => Promise<void>;
  /** Advance a gate (PATCH a status); the pipeline's afterChange agentHooks do the rest. */
  gate: (collection: string, id: string | number, data: Record<string, unknown>) => Promise<void>;
  /** Debounced field save (PATCH) for editor edits. */
  saveField: (collection: string, id: string | number, data: Record<string, unknown>) => void;

  // ── inbox triage ──
  toggleInboxSel: (id: string | number) => void;
  clearInboxSel: () => void;
  /** Promote one spark → a workspace (accepted), then open it. */
  promoteToWorkspace: (idea: Idea) => Promise<void>;
  /** Soft-kill one spark (vanishes from the inbox). */
  killSpark: (id: string | number) => Promise<void>;
  /** Combine the selected sparks into one workspace, then open it. */
  combineSelected: () => Promise<void>;
}

const saveTimers = new Map<string, ReturnType<typeof setTimeout>>();

export const useCockpit = create<CockpitState>((set, get) => ({
  view: "board",
  ideas: [],
  inbox: [],
  inboxSel: new Set(),
  board: null,
  activeIdeaId: null,
  chain: null,
  stage: "idea",
  loading: false,
  generating: false,
  error: null,

  setView: (view) => set({ view }),

  loadIdeas: async () => {
    set({ loading: true, error: null });
    try {
      const ideas = await loadWorkspaces();
      set({ ideas, loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  loadInbox: async () => {
    set({ loading: true, error: null });
    try {
      const inbox = await loadInbox();
      set({ inbox, loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  loadBoard: async () => {
    set({ loading: true, error: null });
    try {
      const board = await loadBoard();
      set({ board, loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  openWorkspace: async (idea) => {
    set({ activeIdeaId: idea.id, view: "workspace", loading: true, error: null, stage: "idea" });
    try {
      const chain = await loadChain(idea);
      set({ chain, loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  newWorkspace: async (title) => {
    // A hand-created idea goes straight to a workspace (accepted), not the inbox.
    const idea = await createIdea(title, "accepted");
    await get().loadIdeas();
    await get().openWorkspace(idea);
  },

  setStage: (stage) => set({ stage }),

  refreshChain: async () => {
    const { chain } = get();
    if (!chain) return;
    try {
      const fresh = await loadChain(chain.idea);
      set({ chain: fresh });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  gate: async (collection, id, data) => {
    const prev = get().chain;
    const prevCuts = prev?.cuts.length ?? 0;
    // What downstream doc does this gate's agentHook produce? Promote → outline,
    // lock outline → draft, lock draft → cuts. (Cut-approve has no agent doc.)
    const arrived =
      collection === "ideas"
        ? (c: Chain) => Boolean(c.outline)
        : collection === "outlines"
          ? (c: Chain) => Boolean(c.draft)
          : collection === "drafts"
            ? (c: Chain) => c.cuts.length > prevCuts
            : null;
    set({ loading: true, generating: Boolean(arrived), error: null });
    try {
      await patch(collection, id, data);
      if (arrived && prev) {
        // The agent (jon over A2A) takes ~30–120s — poll until it writes the
        // next stage instead of refreshing once and flashing empty. Each poll
        // updates the chain, so the operator watches the stage appear.
        const deadline = Date.now() + 120_000;
        while (Date.now() < deadline) {
          await new Promise((r) => setTimeout(r, 2500));
          const fresh = await loadChain(prev.idea);
          set({ chain: fresh });
          if (arrived(fresh)) break;
        }
      } else {
        await new Promise((r) => setTimeout(r, 600));
        await get().refreshChain();
      }
      await get().loadIdeas();
      set({ loading: false, generating: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false, generating: false });
    }
  },

  saveField: (collection, id, data) => {
    // Key by field set too — editing the title and the body of the same draft
    // must not clobber each other inside the debounce window.
    const key = `${collection}:${id}:${Object.keys(data).sort().join(",")}`;
    const existing = saveTimers.get(key);
    if (existing) clearTimeout(existing);
    saveTimers.set(
      key,
      setTimeout(() => {
        patch(collection, id, data).catch((err) => set({ error: (err as Error).message }));
        saveTimers.delete(key);
      }, 600),
    );
  },

  toggleInboxSel: (id) =>
    set((s) => {
      const next = new Set(s.inboxSel);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { inboxSel: next };
    }),

  clearInboxSel: () => set({ inboxSel: new Set() }),

  promoteToWorkspace: async (idea) => {
    set({ loading: true, error: null });
    try {
      await promoteIdea(idea.id);
      await Promise.all([get().loadInbox(), get().loadIdeas()]);
      get().clearInboxSel();
      await get().openWorkspace({ ...idea, idea_status: "accepted" });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  killSpark: async (id) => {
    try {
      await killIdea(id);
      set((s) => {
        const sel = new Set(s.inboxSel);
        sel.delete(id);
        return { inbox: s.inbox.filter((i) => i.id !== id), inboxSel: sel };
      });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  combineSelected: async () => {
    const { inbox, inboxSel } = get();
    const picked = inbox.filter((i) => inboxSel.has(i.id));
    if (picked.length < 2) return;
    set({ loading: true, error: null });
    try {
      const merged = await combineIdeas(picked);
      await Promise.all([get().loadInbox(), get().loadIdeas()]);
      get().clearInboxSel();
      await get().openWorkspace(merged);
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },
}));
