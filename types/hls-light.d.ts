// hls.js's lighter build (no subtitles or DRM) ships without types; it has the same default export.
declare module "hls.js/light" {
  export { default } from "hls.js";
}
