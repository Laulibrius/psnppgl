import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import MarkdownIt from "markdown-it";
import { full as emoji } from "markdown-it-emoji";
import footnote from "markdown-it-footnote";
import githubAlerts from "markdown-it-github-alerts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "dist");
const require = createRequire(import.meta.url);
const githubAlertsColorsCss = require.resolve("markdown-it-github-alerts/styles/github-colors-light.css",);
const githubAlertsBaseCss = require.resolve("markdown-it-github-alerts/styles/github-base.css",);

const markdown = new MarkdownIt({ html: true, linkify: true })
  .use(emoji)
  .use(githubAlerts)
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
  <link rel="stylesheet" href="github.css">
  <link rel="stylesheet" href="github-alerts.css">
</head>
<body>
<div class="container-lg px-3 my-5 markdown-body">
${content}
</div>
</body>
</html>
`;

fs.writeFileSync(path.join(output, "index.html"), page);
fs.copyFileSync(path.join(root, "github.css"), path.join(output, "github.css"));
fs.appendFileSync(path.join(output, "github-alerts.css"), fs.readFileSync(githubAlertsColorsCss, "utf8"));
fs.appendFileSync(path.join(output, "github-alerts.css"), fs.readFileSync(githubAlertsBaseCss, "utf8"));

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
