import { useBrowserLocation, type BrowserLocationHook } from "wouter/use-browser-location";

// Match the directory URLs served by Pages on links, history events and refreshes.
export function directoryUrl(href: string) {
  return href.replace(
    /^(\/[^?#]*?)([?#].*)?$/,
    (_, path: string, suffix = "") => (path.endsWith("/") || /\.[\w]+$/.test(path) ? path : path + "/") + suffix
  );
}

export const useDirectoryLocation: BrowserLocationHook = options => {
  const [path, navigate] = useBrowserLocation(options);
  return [
    path.replace(/\/index\.html$/, "/"),
    (url, opts) => navigate(typeof url === "string" ? directoryUrl(url) : url, opts),
  ];
};
