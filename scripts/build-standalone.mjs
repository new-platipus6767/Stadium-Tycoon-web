import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const indexPath = path.join(distDir, 'index.html');
const outPath = path.join(root, 'public', 'Stadium-Tycoon.html');
const distCopyPath = path.join(distDir, 'Stadium-Tycoon.html');

if (!fs.existsSync(indexPath)) {
  throw new Error('dist/index.html not found. Run `vite build` first.');
}

let html = fs.readFileSync(indexPath, 'utf8');

// Inline CSS bundle
html = html.replace(
  /<link\s+rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/gi,
  (_match, href) => {
    const cleanHref = href.replace(/^\.?\//, '');
    const cssPath = path.join(distDir, cleanHref);
    if (!fs.existsSync(cssPath)) {
      throw new Error(`CSS asset not found: ${cssPath}`);
    }
    const css = fs.readFileSync(cssPath, 'utf8').replace(/<\/style/gi, '<\\/style');
    return `<style>\n${css}\n</style>`;
  },
);

// Inline JS bundle at the end of <body> so it executes cleanly with no external fetch
let inlinedScript = '';
html = html.replace(
  /<script\s+type="module"[^>]*src="([^"]+)"[^>]*><\/script>/gi,
  (_match, src) => {
    const cleanSrc = src.replace(/^\.?\//, '');
    const jsPath = path.join(distDir, cleanSrc);
    if (!fs.existsSync(jsPath)) {
      throw new Error(`JS asset not found: ${jsPath}`);
    }
    const js = fs.readFileSync(jsPath, 'utf8').replace(/<\/script/gi, '<\\/script');
    inlinedScript = `<script type="module">\n${js}\n</script>`;
    return '';
  },
);

if (!inlinedScript) {
  throw new Error('No module script found in dist/index.html to inline.');
}

// Keep Google Fonts optional; page renders cleanly offline with system fonts
html = html.replace('</body>', () => `${inlinedScript}\n  </body>`);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');
fs.writeFileSync(distCopyPath, html, 'utf8');

const sizeMb = (Buffer.byteLength(html, 'utf8') / (1024 * 1024)).toFixed(2);
console.log(`Generated standalone HTML: ${outPath} (${sizeMb} MB)`);
console.log(`Copied standalone HTML:    ${distCopyPath} (${sizeMb} MB)`);
