const fs = require('fs');
const fsp = fs.promises;
const path = require('path');

const root = __dirname;
const publicDir = path.join(root, 'public');
const quotesDir = path.join(publicDir, 'quotes');
const dataDir = path.join(publicDir, 'data');
const outputFile = path.join(dataDir, 'quotes.json');

function toPosix(filePath) {
  return filePath.split(path.sep).join('/');
}

function cleanTitle(input) {
  return String(input || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#39;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function titleFromFileName(fileName) {
  return path.basename(fileName, path.extname(fileName))
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim();
}

async function readTitle(absPath) {
  try {
    const html = await fsp.readFile(absPath, 'utf8');
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (titleMatch && cleanTitle(titleMatch[1])) return cleanTitle(titleMatch[1]);

    const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    if (h1Match && cleanTitle(h1Match[1])) return cleanTitle(h1Match[1]);
  } catch (err) {
    // Ignore unreadable files and use file name fallback.
  }
  return titleFromFileName(absPath);
}

async function ensureDefaultFolders() {
  const folders = [
    'Corrugated',
    'CZ-Purlin',
    'Double',
    'Embossing',
    'Floor-Decking',
    'Glazed',
    'IBR',
    'Ridge-Cap'
  ];

  await fsp.mkdir(quotesDir, { recursive: true });
  for (const folder of folders) {
    const dir = path.join(quotesDir, folder);
    await fsp.mkdir(dir, { recursive: true });
    const keep = path.join(dir, '.gitkeep');
    if (!fs.existsSync(keep)) await fsp.writeFile(keep, '');
  }
}

async function listHtmlFilesRecursive(dir) {
  const result = [];
  const entries = await fsp.readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = await listHtmlFilesRecursive(abs);
      result.push(...nested);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) {
      result.push(abs);
    }
  }

  return result;
}

async function buildData() {
  await ensureDefaultFolders();
  await fsp.mkdir(dataDir, { recursive: true });

  const categoryEntries = await fsp.readdir(quotesDir, { withFileTypes: true });
  const categories = [];

  for (const entry of categoryEntries) {
    if (!entry.isDirectory()) continue;

    const category = entry.name;
    const categoryPath = path.join(quotesDir, category);
    const htmlFiles = await listHtmlFilesRecursive(categoryPath);
    const quotes = [];

    for (const absPath of htmlFiles) {
      const stat = await fsp.stat(absPath);
      const relativeFromQuotes = toPosix(path.relative(quotesDir, absPath));
      const fileName = path.basename(absPath);
      quotes.push({
        title: await readTitle(absPath),
        fileName,
        category,
        // Clean customer URL, for example: /Corrugated/Glazed1.html
        // The real file is still stored under /public/quotes/Corrugated/Glazed1.html
        url: '/' + relativeFromQuotes.split('/').map(encodeURIComponent).join('/'),
        updatedAt: stat.mtime.toISOString().slice(0, 10)
      });
    }

    quotes.sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }));
    categories.push({
      name: category,
      count: quotes.length,
      quotes
    });
  }

  categories.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  const data = {
    company: 'Toppo Machinery Co., Ltd.',
    generatedAt: new Date().toISOString(),
    totalCategories: categories.length,
    totalQuotes: categories.reduce((sum, item) => sum + item.count, 0),
    categories
  };

  await fsp.writeFile(outputFile, JSON.stringify(data, null, 2), 'utf8');
  console.log(`Generated ${toPosix(path.relative(root, outputFile))}`);
  console.log(`Categories: ${data.totalCategories}, quotation files: ${data.totalQuotes}`);
}

buildData().catch(err => {
  console.error(err);
  process.exit(1);
});
