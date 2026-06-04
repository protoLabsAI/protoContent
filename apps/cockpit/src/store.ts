import { create } from "zustand";

import { type Chain, createIdea, type Idea, list, loadChain, patch, type Stage } from "./lib";

interface CockpitState {
  ideas: Idea[];
  activeIdeaId: string | number | null;
  chain: Chain | null;
  stage: Stage;
  loading: boolean;
  error: string | null;

  loadIdeas: () => Promise<void>;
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
  ideas: [],
  activeIdeaId: null,
  chain: null,
  stage: "idea",
  loading: false,
  error: null,

  loadIdeas: async () => {
    set({ loading: true, error: null });
    try {
      const ideas = await list<Idea>("ideas", "limit=100&sort=-updatedAt&depth=0");
      set({ ideas, loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  openWorkspace: async (idea) => {
    set({ activeIdeaId: idea.id, loading: true, error: null, stage: "idea" });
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
    const key = `${collection}:${id}`;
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
