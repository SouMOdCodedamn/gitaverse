// Prefix for files under /public when the site is served from a sub-path (GitHub Pages).
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const dataUrl = (path: string) => `${BASE_PATH}/data/${path}`;
