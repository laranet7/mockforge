// Render the in-app guide into offline bilingual Markdown from the same source.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chapters } from '../apps/frontend/src/app/guide-content.ts';

const check = process.argv.includes('--check');
const outputDir = new URL('../docs/user-guide/', import.meta.url);
const languages = ['en', 'es'];
const commonBase = 'http://127.0.0.1:3000/mock/demo-store/dev';
const languageKey = { JSON: 'json', 'cURL': 'bash', Shell: 'sh', URL: 'text', PowerShell: 'powershell', TypeScript: 'ts', JavaScript: 'js', 'C#': 'csharp', Java: 'java' };
if (!check) mkdirSync(fileURLToPath(outputDir), { recursive: true });
const ids = new Set();
for (const chapter of chapters) {
  if (ids.has(chapter.id)) throw new Error('Duplicate chapter id: ' + chapter.id);
  ids.add(chapter.id);
  for (const pair of [chapter.title, chapter.summary, ...chapter.blocks.flatMap(block => block.kind === 'steps' ? block.items : block.kind === 'code' ? [block.label] : [block.text])]) {
    for (const lang of languages) if (!pair[lang]?.trim()) throw new Error('Missing translation: ' + chapter.id + ' (' + lang + ')');
  }
  for (const block of chapter.blocks) {
    if (block.kind === 'code' && block.language === 'JSON') JSON.parse(block.code);
  }
}
for (const lang of languages) {
  const en = lang === 'en';
  const lines = [en ? '# MockForge user guide' : '# Guía de usuario de MockForge', '', en ? '[Español](es.md)' : '[English](en.md)', '',
    '<!-- Generated from apps/frontend/src/app/guide-content.ts; edit the source and run pnpm docs:generate. -->', '',
    en ? 'The application includes the same guide at http://127.0.0.1:4200/guide. In the app, use **Create demo project** to load the example resources in a fresh namespace. These offline snippets assume the manual project and environment documented below.' :
      'La aplicación incluye esta misma guía en http://127.0.0.1:4200/guide. Dentro de la app, usa **Crear proyecto de ejemplo** para cargar los recursos de ejemplo en un espacio nuevo. Los fragmentos sin conexión usan el proyecto y ambiente manuales descritos a continuación.', ''];
  for (const chapter of chapters) lines.push('- [' + chapter.title[lang] + '](#' + chapter.id + ')');
  for (const chapter of chapters) {
    lines.push('', '<a id="' + chapter.id + '"></a>', '## ' + chapter.title[lang], '', chapter.summary[lang]);
    for (const block of chapter.blocks) {
      lines.push('');
      if (block.kind === 'steps') lines.push(...block.items.map((item, i) => (i + 1) + '. ' + item[lang]));
      else if (block.kind === 'note') lines.push('> **' + (en ? 'Keep in mind' : 'Ten en cuenta') + ':** ' + block.text[lang]);
      else if (block.kind === 'code') lines.push('**' + block.label[lang] + '**', '', '```' + (languageKey[block.language] ?? 'text'), block.code.replaceAll('__MOCK_QA_BASE__', commonBase.replace(/\/dev$/, '/qa')).replaceAll('__MOCK_BASE__', commonBase), '```');
      else lines.push(block.text[lang]);
    }
  }
  const file = new URL(lang + '.md', outputDir);
  const output = lines.join('\n') + '\n';
  if (check) {
    if (readFileSync(file, 'utf8') !== output) throw new Error('Stale user guide: ' + lang + '. Run pnpm docs:generate.');
  } else writeFileSync(file, output);
}
console.log(check ? 'Guide translations, JSON snippets and generated Markdown are current.' : 'Generated English and Spanish user guides.');
