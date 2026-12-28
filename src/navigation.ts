import { pagePath } from "./site.js";
export { pagePath } from "./site.js";

export function initializeNavigation(applyPage: (document: Document, url: URL) => void, notify: (message: string) => void): void {
  const canonical = pagePath(location.pathname);
  if (canonical && location.pathname !== canonical) {
    history.replaceState(history.state, "", `${canonical}${location.search}${location.hash}`);
  }
  let request: AbortController | undefined;
  let currentSearch = location.search;
  let scrollTimer = 0;
  history.scrollRestoration = "manual";
  document.addEventListener("mode-change", () => { currentSearch = location.search; });

  function rememberScroll(): void {
    clearTimeout(scrollTimer);
    if (pagePath(location.pathname) === document.body.dataset.path && location.search === currentSearch) {
      history.replaceState({ scroll: scrollY }, "");
    }
  }
  addEventListener("scroll", () => {
    clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(rememberScroll, 100);
  }, { passive: true });
  addEventListener("scrollend", rememberScroll);
  function scroll(url: URL, saved?: number): void {
    if (saved !== undefined) {
      window.scrollTo({ top: saved, behavior: "instant" });
      document.getElementById("main")?.focus({ preventScroll: true });
      return;
    }
    const target = url.hash ? document.getElementById(url.hash.slice(1)) : null;
    if (target) {
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      target.scrollIntoView({ behavior: "instant", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
      document.getElementById("main")?.focus({ preventScroll: true });
    }
  }
  async function navigate(url: URL, push: boolean, saved?: number): Promise<void> {
    request?.abort();
    const controller = new AbortController();
    request = controller;
    const currentPage = document.body.dataset.path;
    if (pagePath(url.pathname) === currentPage && url.search === currentSearch) {
      if (push) history.pushState(null, "", url);
      scroll(url, saved);
      document.getElementById("main")?.removeAttribute("aria-busy");
      document.dispatchEvent(new Event("page-change"));
      return;
    }
    document.getElementById("main")?.setAttribute("aria-busy", "true");
    try {
      const response = await fetch(url, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]) });
      if (!response.ok) throw new Error(`Page request failed (${response.status}).`);
      const next = new DOMParser().parseFromString(await response.text(), "text/html");
      if (!next.getElementById("human-view") || !next.getElementById("agent-content") || !next.body.dataset.page) throw new Error("The requested page is incomplete.");
      if (controller.signal.aborted) return;
      if (push) history.pushState(null, "", url);
      applyPage(next, url);
      currentSearch = url.search;
      scroll(url, saved);
      document.dispatchEvent(new Event("page-change"));
    } catch (error) {
      if (controller.signal.aborted) return;
      notify(`${error instanceof Error ? error.message : "Page navigation failed."} Opening the page normally.`);
      location.assign(url.href);
    } finally {
      if (request === controller) document.getElementById("main")?.removeAttribute("aria-busy");
    }
  }
  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
    const anchor = event.target.closest("a");
    if (!(anchor instanceof HTMLAnchorElement) || anchor.target || anchor.hasAttribute("download")) return;
    const url = new URL(anchor.href);
    const path = pagePath(url.pathname);
    if (url.origin !== location.origin || !path) return;
    url.pathname = path;
    event.preventDefault();
    rememberScroll();
    const guide = document.getElementById("guide");
    if (guide instanceof HTMLDialogElement && guide.open) guide.close();
    void navigate(url, true);
  });
  addEventListener("popstate", event => {
    const saved: unknown = event.state?.scroll;
    void navigate(new URL(location.href), false, typeof saved === "number" ? saved : undefined);
  });
}
