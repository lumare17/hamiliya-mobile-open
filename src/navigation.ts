import { router } from "expo-router";
let requestId = 0;
// Every explicit library intent has its own key, including a repeated identical query.
// A normal tab switch preserves the visitor's filters and scroll position.
export function openLibrary({ query = "", kind = "Всё" } = {}) {
  router.push({
    pathname: kind === "Книги" ? "/library" : "/knowledge",
    params: { q: query, kind, request: `${Date.now()}-${++requestId}` },
  });
}
/** Keep project browsing inside the app; external checkout is handled separately. */
export function openProjectDestination(url: string) {
  if (url.includes("/music")) return router.push("/music");
  if (url.includes("/sacred-atlas")) return router.push("/sacred-atlas");
  if (url.includes("/news")) return router.push("/updates");
  if (url.includes("calculate-digital-values"))
    return router.push({ pathname: "/service", params: { kind: "codes" } });
  if (url.includes("certificate"))
    return router.push({ pathname: "/service", params: { kind: "gifts" } });
  if (url.includes("nutrition"))
    return router.push({ pathname: "/service", params: { kind: "nutrition" } });
  if (url.includes("hamiliya369.com")) return router.push("/neuro");
  if (url.includes("/apparel")) return router.push("/project/wear");
  if (url.includes("/books")) return openLibrary({ kind: "Книги" });
  if (url.includes("/courses") || url.includes("/teach/"))
    return router.push("/learning");
  if (url.includes("ob-akademii")) return router.push("/material/academy");
  if (url.includes("/trips")) return router.push("/project/trips");
  if (url.includes("info.hamiliya.global")) return openLibrary();
  return router.push("/projects");
}
