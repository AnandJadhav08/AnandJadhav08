import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CARDS_DIR = path.join(__dirname, "cards");

// Simple XML well-formedness checker for generated SVGs
function checkXmlWellFormed(xml) {
  const cleaned = xml.replace(/<!--[\s\S]*?-->/g, "").replace(/<\?[\s\S]*?\?>/g, "");
  const stack = [];
  const tagRe = /<\/?([a-zA-Z_][\w:.-]*)(?:\s+(?:[^>"'/]|"[^"]*"|'[^']*'|\/(?!>))*)?\s*(\/?)>/g;
  let match;
  let lastIndex = 0;

  while ((match = tagRe.exec(cleaned)) !== null) {
    const textBetween = cleaned.slice(lastIndex, match.index);
    // Reject unescaped '&' outside entities
    if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(textBetween)) {
      return `Unescaped '&' near: ${textBetween.slice(0, 40)}`;
    }
    lastIndex = tagRe.lastIndex;

    const full = match[0];
    const name = match[1];
    const selfClosing = match[2] === "/";
    if (full.startsWith("</")) {
      const top = stack.pop();
      if (top !== name) {
        return `Mismatched closing tag </${name}> (expected </${top || "none"}>)`;
      }
    } else if (!selfClosing) {
      stack.push(name);
    }
  }

  if (stack.length > 0) {
    return `Unclosed tags: ${stack.join(", ")}`;
  }
  return null;
}

async function main() {
  const files = (await fs.readdir(CARDS_DIR)).filter((f) => f.endsWith(".svg")).sort();
  if (files.length === 0) {
    console.error("No SVG files found in profile/cards/");
    process.exit(1);
  }

  let failed = 0;
  let totalBytes = 0;

  for (const file of files) {
    const content = await fs.readFile(path.join(CARDS_DIR, file), "utf8");
    const size = Buffer.byteLength(content, "utf8");
    totalBytes += size;
    const issues = [];

    const xmlErr = checkXmlWellFormed(content);
    if (xmlErr) issues.push(`XML: ${xmlErr}`);
    if (/<script\b/i.test(content)) issues.push("Contains <script>");
    if (/:hover\b/i.test(content)) issues.push("Contains :hover");
    if (!content.includes("font/woff2;base64,")) issues.push("Missing embedded base64 WOFF2 font");
    if (!content.includes("prefers-reduced-motion")) issues.push("Missing prefers-reduced-motion");
    if (!content.includes("viewBox=")) issues.push("Missing viewBox");

    const externalUrls = content.match(/https?:\/\/[^\s"'<>)]+/gi) || [];
    const badUrls = externalUrls.filter((u) => !u.startsWith("http://www.w3.org/2000/svg"));
    if (badUrls.length > 0) issues.push(`External URL(s): ${badUrls.join(", ")}`);

    if (issues.length > 0) {
      failed += 1;
      console.error(`FAIL ${file} (${(size / 1024).toFixed(1)} KB): ${issues.join(" | ")}`);
    } else {
      console.log(`OK   ${file} (${(size / 1024).toFixed(1)} KB)`);
    }
  }

  console.log(`\nChecked ${files.length} SVG cards (${(totalBytes / 1024).toFixed(1)} KB total).`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
