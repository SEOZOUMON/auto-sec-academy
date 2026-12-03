const memberPath = /^\/(parcours|modules|labs|commands|account|profile|verifier|demo)(?:\/|$)/;

export function safeReturnPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u0020]/.test(value)) return "/parcours";
  try {
    const base = "https://autosec.invalid";
    const url = new URL(value, base);
    if (url.origin === base && memberPath.test(url.pathname)) return url.pathname + url.search + url.hash;
  } catch {
    // Invalid destinations return to the course overview.
  }
  return "/parcours";
}
