// Ambient types for the no-build plugin-kit subpath exports of @protolabsai/ui.
// The kit ships as plain ESM (.js) + a flattened stylesheet with no .d.ts, so we
// declare the surface the cockpit consumes here.
declare module "@protolabsai/ui/plugin-kit.js" {
  export function initPluginView(
    onInit?: (e: { token: string | null; theme?: unknown }) => void,
  ): { getToken: () => string | null };
  export function getToken(): string | null;
  export function apiUrl(path: string): string;
  export function apiFetch(input: string | Request, init?: RequestInit): Promise<Response>;
}

declare module "@protolabsai/ui/plugin-kit.css";
