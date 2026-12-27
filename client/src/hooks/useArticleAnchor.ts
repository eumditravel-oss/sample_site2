import { useEffect, useState } from "react";

export function useArticleAnchor(posts: ReadonlyArray<{ id: string }>) {
  const [ready, setReady] = useState(false);
  const [openId, setOpenId] = useState(posts[0]?.id ?? "");
  const [anchorId, setAnchorId] = useState("");

  useEffect(() => {
    setReady(true);
    function follow() {
      const id = window.location.hash.slice(1);
      if (!id) {
        setAnchorId("");
        setOpenId(posts[0]?.id ?? "");
        return;
      }
      if (!posts.some(post => post.id === id)) return;
      setOpenId(id);
      setAnchorId(id);
    }
    follow();
    window.addEventListener("hashchange", follow);
    return () => {
      window.removeEventListener("hashchange", follow);
    };
  }, [posts]);

  // Move focus only after the open article and its enabled button have committed.
  useEffect(() => {
    if (!ready || !anchorId || anchorId !== openId) return;
    const frame = requestAnimationFrame(() => {
      if (window.location.hash.slice(1) !== anchorId) return;
      const article = document.getElementById(anchorId);
      article?.scrollIntoView({ block: "start", behavior: "instant" });
      article?.querySelector("button")?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [anchorId, openId, ready]);

  function toggle(id: string) {
    setAnchorId("");
    setOpenId(id);
    const url = new URL(window.location.href);
    url.hash = id;
    window.history.replaceState(window.history.state, "", url);
  }
  return [openId, toggle, ready] as const;
}
