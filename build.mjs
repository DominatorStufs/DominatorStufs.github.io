import { mkdir, copyFile, readdir } from 'node:fs/promises';
import { build } from 'esbuild';
await mkdir('public', { recursive: true });
for (const file of ['index.html', 'work.html', 'about.html', 'skills.html', 'contact.html', 'github.html', 'style.css', 'script.js', 'github.js', 'repos.json', 'profile.json', 'llms.txt', 'og-image.png', 'sitemap.xml', 'robots.txt']) await copyFile(file, `public/${file}`);
// Include Google Search Console HTML-file verification files when present.
const verificationFiles = (await readdir('.')).filter((file) => /^google[a-z0-9-]+\.html$/i.test(file));
for (const file of verificationFiles) await copyFile(file, `public/${file}`);
await build({ entryPoints: ['scene.js'], bundle: true, minify: true, outfile: 'public/scene.bundle.js', target: ['es2020'] });
