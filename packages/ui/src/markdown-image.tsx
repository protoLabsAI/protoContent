import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
} from "react";
import { Lightbox } from "./overlays";

/** Per-button switches for the image action cluster `<Markdown>` renders on every
 *  image (top-right, hover/focus-revealed — always visible on touch). All default
 *  **on**; set a flag to `false` to drop that button. Mirrors the `controls` prop
 *  pattern for streamdown's code/table/mermaid chrome. */
export type ImageControlsConfig = {
  /** Fetch → blob → save (streamdown's built-in download semantics). Default `true`. */
  download?: boolean;
  /** Open the image in the DS `Lightbox` fullscreen overlay. Default `true`. */
  fullscreen?: boolean;
  /** `window.open(src, "_blank", "noopener")`. Default `true`. */
  openInNewTab?: boolean;
};

/** Wired by `<Markdown>` (from its `imageControls` prop) so `MarkdownImage` stays a
 *  stable component reference for streamdown's `components` map — an inline closure
 *  would remount every image on each streaming tick. */
export const ImageControlsContext = createContext<ImageControlsConfig | undefined>(undefined);

const FILE_EXT_RE = /\.[^/.]+$/;

/** Port of streamdown's built-in image-download semantics (`MarkdownImage` replaces
 *  the built-in component wholesale, which removes its bottom-right download button):
 *  fetch → blob → anchor save. The filename is the URL's last path segment when it
 *  carries a usable extension (≤ 4 chars); otherwise `alt`/segment/"image" plus an
 *  extension inferred from the blob MIME. Any failure falls back to opening the
 *  source in a new tab. */
async function downloadImage(src: string, alt: string | undefined): Promise<void> {
  try {
    const blob = await (await fetch(src)).blob();
    const segment = new URL(src, window.location.origin).pathname.split("/").pop() ?? "";
    const pathExt = segment.split(".").pop();
    let filename: string;
    if (segment.includes(".") && pathExt !== undefined && pathExt.length <= 4) {
      filename = segment;
    } else {
      const mime = blob.type;
      let ext = "png";
      if (mime.includes("jpeg") || mime.includes("jpg")) ext = "jpg";
      else if (mime.includes("png")) ext = "png";
      else if (mime.includes("svg")) ext = "svg";
      else if (mime.includes("gif")) ext = "gif";
      else if (mime.includes("webp")) ext = "webp";
      filename = `${(alt || segment || "image").replace(FILE_EXT_RE, "")}.${ext}`;
    }
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  } catch {
    window.open(src, "_blank");
  }
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 2.5v8M4.75 7.25 8 10.5l3.25-3.25M2.75 13.5h10.5" />
    </svg>
  );
}

function FullscreenIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 2.75H2.75V6M10 2.75h3.25V6M6 13.25H2.75V10M10 13.25h3.25V10" />
    </svg>
  );
}

function NewTabIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M7 3.5H3.5v9h9V9M9.75 2.75h3.5v3.5M13 3 7.75 8.25" />
    </svg>
  );
}

type MarkdownImageProps = ComponentProps<"img"> & {
  /** hast node injected by streamdown/react-markdown — stripped, never a DOM prop. */
  node?: unknown;
};

/**
 * The markdown kit's image renderer, wired into streamdown via `components={{ img }}`
 * by `<Markdown>` (consumer `components` still win). Preserves streamdown's stable
 * hooks — `data-streamdown="image-wrapper"` / `"image"` / `"image-fallback"` — so the
 * existing markdown.css rules and selector pins keep matching, and reimplements its
 * load/error tracking (broken image → fallback text, no dead chrome).
 *
 * On top it renders the action cluster (`.pl-md-img-actions`): download, fullscreen
 * (DS `Lightbox`), open-in-new-tab — gated per-surface by `ImageControlsContext`
 * (the `imageControls` prop on `<Markdown>`).
 */
export function MarkdownImage({
  node: _node,
  className,
  src,
  alt,
  style,
  onLoad,
  onError,
  ...rest
}: MarkdownImageProps) {
  const config = useContext(ImageControlsContext);
  const show = {
    download: config?.download !== false,
    fullscreen: config?.fullscreen !== false,
    openInNewTab: config?.openInNewTab !== false,
  };

  const ref = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // A cached image can complete before React attaches the load/error listeners —
  // recover the real state from the DOM on mount (streamdown does the same).
  useEffect(() => {
    const el = ref.current;
    if (el?.complete) {
      const ok = el.naturalWidth > 0;
      setLoaded(ok);
      setErrored(!ok);
    }
  }, []);

  const handleLoad = useCallback<NonNullable<ComponentProps<"img">["onLoad"]>>(
    (e) => {
      setLoaded(true);
      setErrored(false);
      onLoad?.(e);
    },
    [onLoad],
  );
  const handleError = useCallback<NonNullable<ComponentProps<"img">["onError"]>>(
    (e) => {
      setLoaded(false);
      setErrored(true);
      onError?.(e);
    },
    [onError],
  );

  const srcStr = typeof src === "string" ? src : undefined;
  if (!srcStr) return null;

  // With explicit dimensions the layout is stable, so chrome shows pre-load and the
  // fallback never swaps in (streamdown's rules). Otherwise: chrome only once loaded,
  // fallback text once errored.
  const hasDims = rest.width != null || rest.height != null;
  const broken = errored && !hasDims;
  const anyControl = show.download || show.fullscreen || show.openInNewTab;
  const showActions = (loaded || hasDims) && !errored && anyControl;

  return (
    <div data-streamdown="image-wrapper">
      <img
        {...rest}
        data-streamdown="image"
        ref={ref}
        src={srcStr}
        alt={alt}
        className={className}
        style={broken ? { ...style, display: "none" } : style}
        onLoad={handleLoad}
        onError={handleError}
      />
      {broken && <span data-streamdown="image-fallback">Image not available</span>}
      {showActions && (
        <div className="pl-md-img-actions">
          {show.download && (
            <button
              type="button"
              title="Download image"
              aria-label="Download image"
              onClick={() => void downloadImage(srcStr, alt)}
            >
              <DownloadIcon />
            </button>
          )}
          {show.fullscreen && (
            <button
              type="button"
              title="View fullscreen"
              aria-label="View fullscreen"
              onClick={() => setLightboxOpen(true)}
            >
              <FullscreenIcon />
            </button>
          )}
          {show.openInNewTab && (
            <button
              type="button"
              title="Open in new tab"
              aria-label="Open in new tab"
              onClick={() => window.open(srcStr, "_blank", "noopener")}
            >
              <NewTabIcon />
            </button>
          )}
        </div>
      )}
      {show.fullscreen && (
        <Lightbox open={lightboxOpen} onClose={() => setLightboxOpen(false)} src={srcStr} alt={alt} />
      )}
    </div>
  );
}
