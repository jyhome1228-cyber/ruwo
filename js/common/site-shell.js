// Resolve URLs from this module, not the current document or origin root.
const siteRoot = new URL("../../", import.meta.url);
async function mount(id, file) {
  const target = document.getElementById(id);
  if (!target) return;
  try {
    const response = await fetch(new URL(file, siteRoot));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const template = document.createElement("template");
    template.innerHTML = await response.text();
    // These fragments are trusted, versioned, same-origin project files.
    for (const link of template.content.querySelectorAll("[data-site-path]")) {
      link.href = new URL(link.dataset.sitePath || "./", siteRoot).href;
    }
    for (const image of template.content.querySelectorAll("[data-site-src]")) {
      image.src = new URL(image.dataset.siteSrc, siteRoot).href;
    }
    target.replaceChildren(template.content);
  } catch (error) {
    // Keep the static fallback usable if fetch is unavailable or fails.
    console.warn(`RUWO shell: ${id} retained its fallback`, error);
  }
}
await Promise.all([
  mount("site-header", "components/header.html"),
  mount("site-footer", "components/footer.html"),
]);
