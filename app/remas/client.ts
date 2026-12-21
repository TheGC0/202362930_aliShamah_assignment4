/* activity log (shown on Ali's dashboard) */
export function track(type: string, detail?: string) {
  fetch("/api/remas/event", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, detail }),
    keepalive: true,
  }).catch(() => {});
}

/* saved state lives in the database (see app/api/remas/route.ts) */
const pending: Record<string, ReturnType<typeof setTimeout>> = {};
export function save(key: string, v: unknown) {
  clearTimeout(pending[key]);
  pending[key] = setTimeout(() => {
    fetch("/api/remas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value: v }),
      keepalive: true,
    }).catch(() => {});
  }, 400);
}

export const shortDate = (t: number) =>
  new Date(t).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { day: "numeric", month: "long" });
