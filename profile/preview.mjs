import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const CARDS_DIR = path.join(__dirname, "cards");
const PORT = Number(process.env.PORT || 4173);

function renderStackHtml(config, mode) {
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);
  const img = (name, width, alt) =>
    `<img src="/cards/${name}-${mode}.svg" width="${width}" alt="${alt.replaceAll('"', "&quot;")}">`;

  const projectRows = [];
  for (let i = 0; i < projects.length; i += 2) {
    const row = projects
      .slice(i, i + 2)
      .map((p, o) => `<a href="${p.url}" target="_blank" rel="noreferrer">${img(`project-${i + o + 1}`, "49%", p.name)}</a>`)
      .join("");
    projectRows.push(`<div class="row pair">${row}</div>`);
  }

  const linkRow = links
    .map((l, i) => `<a href="${l.url}" target="_blank" rel="noreferrer">${img(`link-${i + 1}`, "23%", l.label)}</a>`)
    .join("");

  return `
  <section class="panel ${mode}">
    <div class="label">${mode === "light" ? "Light mode" : "Dark mode"} · GitHub README width (896px)</div>
    <article class="readme">
      <div class="row">${img("header", "100%", config.shortName)}</div>
      <div class="row">${img("about", "100%", "About")}</div>
      <div class="row">${img("stack", "100%", "Stack")}</div>
      <div class="row pair">
        ${img("stats", "49%", "Stats")}
        ${img("languages", "49%", "Languages")}
      </div>
      <div class="row">${img("streak", "100%", "Streak")}</div>
      <div class="row">${img("projects-header", "100%", "Projects")}</div>
      ${projectRows.join("\n")}
      <div class="row links">${linkRow}</div>
      <div class="row">${img("footer", "100%", "Footer")}</div>
    </article>
  </section>`;
}

function buildHtml(config) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${config.username} — Profile Cards Preview</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;background:#060a08;color:#e6f4ea;padding:24px}
  header{max-width:960px;margin:0 auto 20px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
  h1{font-size:18px;margin:0}
  .controls{display:flex;gap:8px}
  button{background:#122419;color:#e6f4ea;border:1px solid #264833;border-radius:8px;padding:7px 14px;cursor:pointer;font-family:inherit;font-size:13px}
  button.active{background:#1EA84C;border-color:#1EA84C;color:#05140a;font-weight:700}
  .grid{display:flex;flex-direction:column;gap:28px;max-width:960px;margin:0 auto}
  .panel{border-radius:16px;padding:24px;border:1px solid #264833}
  .panel.light{background:#ffffff;color:#1f2328;border-color:#d0d7de}
  .panel.dark{background:#0d1117;color:#e6edf3;border-color:#30363d}
  .label{font-size:12px;opacity:.7;margin-bottom:14px}
  .readme{width:100%;max-width:896px;margin:0 auto;display:flex;flex-direction:column;gap:12px}
  .row{width:100%;display:flex;justify-content:center;align-items:stretch}
  .row.pair{justify-content:space-between;gap:1.8%}
  .row.pair > img,.row.pair > a{width:49%;display:block}
  .row.pair > a > img{width:100%;display:block}
  .row.links{justify-content:space-between;gap:2.6%}
  .row.links > a{width:23%;display:block}
  .row.links > a > img{width:100%;display:block}
  img{display:block;height:auto}
  body.only-light .panel.dark,body.only-dark .panel.light{display:none}
</style>
</head>
<body>
<header>
  <h1>${config.username} — Animated SVG Profile Preview</h1>
  <div class="controls">
    <button class="active" data-mode="both">Both</button>
    <button data-mode="light">Light</button>
    <button data-mode="dark">Dark</button>
  </div>
</header>
<main class="grid">
  ${renderStackHtml(config, "light")}
  ${renderStackHtml(config, "dark")}
</main>
<script>
  const buttons = document.querySelectorAll('button[data-mode]');
  buttons.forEach(btn => btn.addEventListener('click', () => {
    buttons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.body.className = btn.dataset.mode === 'both' ? '' : 'only-' + btn.dataset.mode;
  }));
</script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const urlPath = (req.url || "/").split("?")[0];
    if (urlPath === "/" || urlPath === "/index.html") {
      const config = JSON.parse(await fs.readFile(CONFIG_PATH, "utf8"));
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(buildHtml(config));
      return;
    }
    if (urlPath.startsWith("/cards/") && urlPath.endsWith(".svg")) {
      const filename = path.basename(urlPath);
      const data = await fs.readFile(path.join(CARDS_DIR, filename));
      res.writeHead(200, { "Content-Type": "image/svg+xml; charset=utf-8" });
      res.end(data);
      return;
    }
    res.writeHead(404);
    res.end("Not found");
  } catch (err) {
    res.writeHead(500);
    res.end(String(err.message));
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Preview server running at http://127.0.0.1:${PORT}/`);
  console.log(`Root: ${ROOT}`);
});
