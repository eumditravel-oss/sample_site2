import { useEffect, useState } from "react";

export function useArticleAnchor(posts: ReadonlyArray<{ id: string }>) {
  const [ready, setReady] = useState(false);
  const [openId, setOpenId] = useState(posts[0]?.id ?? "");
  useEffect(() => {
    setReady(true);
    let frame = 0;
    function follow() {
      const id = window.location.hash.slice(1);
      if (!id) {
        setOpenId(posts[0]?.id ?? "");
        return;
      }
      if (!posts.some(post => post.id === id)) return;
      setOpenId(id);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const article = document.getElementById(id);
        article?.scrollIntoView({ block: "start", behavior: "instant" });
        article?.querySelector("button")?.focus({ preventScroll: true });
      });
    }
    follow();
    window.addEventListener("hashchange", follow);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", follow);
    };
  }, [posts]);

  function toggle(id: string) {
    setOpenId(id);
    const url = new URL(window.location.href);
    url.hash = id;
    window.history.replaceState(window.history.state, "", url);
  }
  return [openId, toggle, ready] as const;
}
