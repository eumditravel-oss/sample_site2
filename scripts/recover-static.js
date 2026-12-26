// Runs independently of the app bundle. Only the generated static HTML is used.
document.addEventListener("DOMContentLoaded", () => {
  if (document.documentElement.hasAttribute("data-site-ready")) return;
  const root = document.getElementById("root");
  const main = root?.querySelector("main");
  const fallback = document.getElementById("static-menu");
  if (!main || !fallback) return;
  const fragment = fallback.content.cloneNode(true);
  fragment.querySelector("button").addEventListener("click", () => location.reload());
  const sections = document.querySelectorAll("template[data-static-section]");
  main.querySelectorAll("noscript").forEach((node, i) => {
    if (sections[i]) node.replaceWith(sections[i].content.cloneNode(true));
  });
  main.querySelectorAll(".s2-news-article__body[hidden]").forEach(panel => { panel.hidden = false; });
  main.before(fragment);
});
