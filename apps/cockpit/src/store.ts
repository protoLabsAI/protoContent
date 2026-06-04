import { create } from "zustand";

import {
  type BoardCard,
  type BoardStage,
  type Chain,
  createIdea,
  type Idea,
  list,
  loadBoard,
  loadChain,
  patch,
  type Stage,
} from "./lib";

type View = "board" | "workspace";

interface CockpitState {
  view: View;
  ideas: Idea[];
  board: Record<BoardStage, BoardCard[]> | null;
  activeIdeaId: string | number | null;
  chain: Chain | null;
  stage: Stage;
  loading: boolean;
  error: string | null;

  setView: (view: View) => void;
  loadIdeas: () => Promise<void>;
  loadBoard: () => Promise<void>;
  openWorkspace: (idea: Idea) => Promise<void>;
  newWorkspace: (title: string) => Promise<void>;
  setStage: (stage: Stage) => void;
  refreshChain: () => Promise<void>;
  /** Advance a gate (PATCH a status); the pipeline's afterChange agentHooks do the rest. */
  gate: (collection: string, id: string | number, data: Record<string, unknown>) => Promise<void>;
  /** Debounced field save (PATCH) for editor edits. */
  saveField: (collection: string, id: string | number, data: Record<string, unknown>) => void;
}

const saveTimers = new Map<string, ReturnType<typeof setTimeout>>();

export const useCockpit = create<CockpitState>((set, get) => ({
  view: "board",
  ideas: [],
  board: null,
  activeIdeaId: null,
  chain: null,
  stage: "idea",
  loading: false,
  error: null,

  setView: (view) => set({ view }),

  loadIdeas: async () => {
    set({ loading: true, error: null });
    try {
      const ideas = await list<Idea>("ideas", "limit=100&sort=-updatedAt&depth=0");
      set({ ideas, loading: false });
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
    const idea = await createIdea(title);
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
    set({ loading: true });
    try {
      await patch(collection, id, data);
      // Give the pipeline's agent hook a beat to write the next stage, then reload.
      await new Promise((r) => setTimeout(r, 1200));
      await get().refreshChain();
      await get().loadIdeas();
      set({ loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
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
}));
