import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import MarkdownIt from "markdown-it";
import { full as emoji } from "markdown-it-emoji";
import footnote from "markdown-it-footnote";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "dist");
const markdown = new MarkdownIt({ html: true, linkify: true })
  .use(emoji)
  .use(footnote);

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

const source = fs.readFileSync(path.join(root, "README.md"), "utf8");
const content = markdown.render(source);
const page = `<!doctype html>
<html lang="en-US">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>psnppgl</title>
  <style>
    body { max-width: 900px; margin: 2rem auto; padding: 0 1rem; font: 16px/1.6 system-ui, sans-serif; color: #24292f; }
    a { color: #0969da; }
    blockquote { margin-left: 0; padding-left: 1rem; border-left: 3px solid #d0d7de; color: #57606a; }
    code { padding: .15em .35em; background: #f6f8fa; border-radius: 4px; }
    details { margin: 1rem 0; }
  </style>
</head>
<body>
<main>
${content}
</main>
</body>
</html>
`;

fs.writeFileSync(path.join(output, "index.html"), page);

for (const name of fs.readdirSync(root)) {
  const sourcePath = path.join(root, name);
  if (
    name.startsWith("ps_") &&
    name.endsWith(".json") &&
    fs.statSync(sourcePath).isFile()
  ) {
    fs.copyFileSync(sourcePath, path.join(output, name));
  }
}
