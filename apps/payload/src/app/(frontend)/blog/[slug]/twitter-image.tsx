// Twitter falls back to the nearest twitter-image (the root landing card) when a
// route has none — so the per-post card needs to be the twitter image too. Same
// card as opengraph-image.tsx; re-export it rather than duplicate.
export { default, alt, size, contentType } from "./opengraph-image";
