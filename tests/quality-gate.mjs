#!/usr/bin/env node
// ── Copied from EdgeCaseWrangler/guild-kit by join-wardens (quality-gate/quality-gate.mjs) ──
// Please don't edit this copy. Change the shared gate in guild-kit, then run
//   node tools/join-wardens.mjs <this project>
// so every project gets the fix. A hand edit here is replaced at the next sync.
// Shared gate fingerprint: 482e6b473f61018d

// The Wardens' shared Quality Gate: one automatic proofreader for every EdgeCaseWrangler
// project, so every demo is held to the same checks as the main site.
//
//   node quality-gate/quality-gate.mjs [project-folder]     (defaults to the current folder)
//
// Why one shared script instead of a copy in each repo: copies drift. Fix a check in one
// and the other five quietly keep the old version. One source means one fix lands everywhere.
// (Later this file moves to its own public repo, so public projects can run it too. That
// move waits on a yes and a check of the history for secrets.)
//
// Why a script instead of a checklist in my head: a checklist gets skipped at 11 PM.
// A script can't forget a step, and it fails loudly (exit code 1), which turns a GitHub
// run red so nothing broken gets published.
//
// It needs nothing installed: only Node's built-in modules.
//
// Settings: a project can add .wardens/quality-gate.json (or the older .guild/quality-gate.json) to skip folders, for example
//   { "skip": ["drafts", "vendor"] }
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { homedir } from 'node:os';

const root = resolve(process.argv[2] || process.cwd());
const configFile = ['.wardens', '.guild'].map((d) => join(root, d, 'quality-gate.json')).find((f) => existsSync(f)) || join(root, '.wardens', 'quality-gate.json');
let config = {};
try { if (existsSync(configFile)) config = JSON.parse(readFileSync(configFile, 'utf8')); }
catch { console.error(`Couldn't read ${relative(root, configFile)}: it needs to be valid JSON.`); process.exit(1); }

const problems = [];
const passes = [];
const reminders = [];
const check = (ok, pass, fail) => (ok ? passes : problems).push(ok ? pass : fail);

// Every web page and stylesheet gets checked. Skipped: git's own files, installed packages,
// tests, workflows, the Wardens' private folder and anything the project's config names.
const skip = new Set(['.git', '.github', '.wardens', '.guild', 'tests', 'node_modules', ...(config.skip || [])]);
const walk = (dir, ext) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? (skip.has(e.name) ? [] : walk(join(dir, e.name), ext)) : e.name.endsWith(ext) ? [join(dir, e.name)] : []);
// markup is the page minus its inline <script> blocks and code samples (<pre> and <code>).
// Those can show broken HTML on purpose as a lesson, and that text isn't part of the page.
const pages = walk(root, '.html').map((file) => {
  const html = readFileSync(file, 'utf8');
  const markup = html.replace(/<script\b(?![^>]*\ssrc=)[\s\S]*?<\/script>|<(pre|code)\b[\s\S]*?<\/\1>/gi, '');
  return { file, name: relative(root, file), html, markup };
});
const sheets = walk(root, '.css').map((file) => ({ file, name: relative(root, file), css: readFileSync(file, 'utf8') }));
const each = (fn) => pages.flatMap((p) => fn(p).map((x) => `${p.name}: ${x}`));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
console.log(`\nWardens' Quality Gate: ${relative(process.cwd(), root) || '.'}`);
console.log(`Checking ${plural(pages.length, 'page')} and ${plural(sheets.length, 'stylesheet')}.`);

// 1. No highlighted placeholders left. Placeholders are marked <mark class="ph"> so they
//    stand out while drafting. The live draft counter (id="ph-count") doesn't count.
const placeholders = each((p) => [...p.html.matchAll(/<mark class="ph"(?! id="ph-count")[^>]*>([\s\S]*?)<\/mark>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim()));
// The README counts too: it's the first thing a visitor to the repo reads.
const readmeFile = join(root, 'README.md');
const readme = existsSync(readmeFile) ? readFileSync(readmeFile, 'utf8') : '';
placeholders.push(...[...readme.matchAll(/<mark class="ph"[^>]*>([\s\S]*?)<\/mark>/g)].map((m) => 'README.md: ' + m[1].trim()));
check(placeholders.length === 0, 'No placeholders left', `${plural(placeholders.length, 'placeholder')} still highlighted:\n    - ${placeholders.join('\n    - ')}`);

// 2. Every page declares its language, so screen readers pronounce it correctly.
//    Only the first <html> tag counts: a page saved from another tool can arrive wrapped
//    inside a second, empty document, and then screen readers get the wrapper's language.
const docs = (p) => p.markup.match(/<html\b[^>]*>/gi) || [];
const noLang = pages.filter((p) => !/\slang="[a-z-]+"/i.test(docs(p)[0] || '')).map((p) => p.name);
const wrapped = pages.filter((p) => docs(p).length > 1).map((p) => p.name);
check(noLang.length === 0 && wrapped.length === 0, 'Page language is set (one document per page)',
  [noLang.length ? `These pages need a lang attribute on their first <html> tag: ${noLang.join(', ')}` : '',
   wrapped.length ? `These pages hold more than one <html> document: ${wrapped.join(', ')}` : ''].filter(Boolean).join('\n    '));

// 3. Every image has alt text (empty alt="" is right for pure decoration).
//    A practice page can leave a bug in on purpose for learners to find. Those tags carry
//    data-planted-bug, so the gate counts them and lets them pass.
const imgs = pages.flatMap((p) => [...p.markup.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]));
const planted = imgs.filter((t) => /\sdata-planted-bug\b/.test(t)).length;
const noAlt = each((p) => [...p.markup.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]).filter((t) => !/\salt=/.test(t) && !/\sdata-planted-bug\b/.test(t)));
check(noAlt.length === 0, `Every image has alt text (${plural(imgs.length, 'image')} checked${planted ? `, ${planted} left out on purpose as practice bugs` : ''})`,
  `${plural(noAlt.length, 'image')} missing alt text:\n    - ${noAlt.join('\n    - ')}`);

// 4. Every #anchor link points at an id that exists on the same page.
//    A page may switch views by its own hash: href="#hunt" shows the section id="view-hunt".
const badAnchors = each((p) => {
  const ids = new Set([...p.markup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  return [...p.markup.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]).filter((a) => !ids.has(a) && !ids.has('view-' + a));
});
check(badAnchors.length === 0, 'All in-page links land somewhere', `Links to missing ids: ${badAnchors.join(', ')}`);

// 5. Every local file a page or stylesheet loads actually exists (paths count from that
//    file's own folder, the same way a browser reads them).
const isLocal = (u) => !/^(?:[a-z]+:|\/\/|#)/i.test(u);
// A path starting with "/" counts from the site's top folder, like a browser on GitHub Pages.
const target = (fromFile, u) => { let clean = u.split(/[?#]/)[0]; try { clean = decodeURI(clean); } catch { /* keep as written */ } return clean.startsWith('/') ? join(root, clean) : join(dirname(fromFile), clean); };
const localRefs = [
  ...pages.flatMap((p) => [...p.markup.matchAll(/(?:data-src|src|href)="([^"]+)"/g)].map((m) => m[1]).filter(isLocal)
    .map((u) => ({ from: p.name, path: target(p.file, u) }))),
  ...[...pages.map((p) => ({ name: p.name, file: p.file, text: p.html })), ...sheets.map((s) => ({ name: s.name, file: s.file, text: s.css }))]
    .flatMap((f) => [...f.text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((m) => m[1]).filter(isLocal)
      .map((u) => ({ from: f.name, path: target(f.file, u) })))
];
const missing = [...new Set(localRefs.filter((r) => !existsSync(r.path)).map((r) => `${r.from} → ${relative(root, r.path)}`))];
check(missing.length === 0, `Every local file exists (${plural(localRefs.length, 'link')} checked)`, `Missing files:\n    - ${missing.join('\n    - ')}`);

// 6. Nothing loads from another site: no trackers, no font services, no CDN scripts.
//    Why: every outside request tells another company who visited, and breaks the page if
//    that site goes down. Plain <a href> links out are fine; they only load when clicked.
const outside = [
  ...each((p) => [
    ...[...p.html.matchAll(/<(?:script|link|img|iframe|source|audio|video|embed|object)\b[^>]*\s(?:src|href|data)="((?:https?:)?\/\/[^"]+)"/gi)].map((m) => m[1]),
    ...[...p.html.matchAll(/url\(\s*["']?((?:https?:)?\/\/[^"')]+)/g)].map((m) => m[1]),
    ...[...p.html.matchAll(/@import/g)].map(() => '@import in a style block')
  ]),
  ...sheets.flatMap((s) => [
    ...[...s.css.matchAll(/url\(\s*["']?((?:https?:)?\/\/[^"')]+)/g)].map((m) => `${s.name}: ${m[1]}`),
    ...[...s.css.matchAll(/@import\s+(?:url\()?["']?(?:https?:)?\/\//g)].map(() => `${s.name}: @import from another site`)
  ])
];
check(outside.length === 0, 'No outside requests', `Loads from other sites:\n    - ${outside.join('\n    - ')}`);

// 7. NDA guard: client names from past contracts must never appear.
//    The list never sits in a repo. It comes from, in order: the PRIVATE_NAMES environment
//    variable (a GitHub repository secret), the project's .wardens/private-names.txt (or the older .guild/) or
//    tests/private-names.txt (both kept out of git by .gitignore), or ~/.wardens/private-names.txt (or the older ~/.guild/).
//    Only a count is ever printed, never a name, so a hit can't leak through the log itself.
const nameSources = [process.env.PRIVATE_NAMES || '',
  ...[join(root, '.wardens', 'private-names.txt'), join(root, '.guild', 'private-names.txt'), join(root, 'tests', 'private-names.txt'), join(homedir(), '.wardens', 'private-names.txt'), join(homedir(), '.guild', 'private-names.txt')]
    .filter(existsSync).map((f) => readFileSync(f, 'utf8'))];
const names = [...new Set(nameSources.join('\n').split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith('#')))];
if (names.length) {
  const lower = [...pages.map((p) => p.html), ...sheets.map((s) => s.css), readme].join('\n').toLowerCase();
  const hits = names.filter((n) => lower.includes(n.toLowerCase()));
  check(hits.length === 0, `None of ${plural(names.length, 'private name')} appear`, `Private names found: ${hits.length} (names hidden on purpose; run Thorne to see where)`);
} else {
  reminders.push('No private names list found, so read the pages by eye for client names before publishing');
}

// 8. Sound waits for a click. No <audio> or <video> may autoplay (WCAG 1.4.2), and audio
//    uses preload="none" so it doesn't download for visitors who never press play.
const media = pages.flatMap((p) => [...p.html.matchAll(/<(?:audio|video)\b[^>]*>/gi)].map((m) => m[0]));
const autoplay = media.filter((t) => /\sautoplay\b/i.test(t));
const preloads = media.filter((t) => /^<audio/i.test(t) && !/preload="none"/i.test(t));
check(autoplay.length === 0 && preloads.length === 0, `Sound waits for a click (${plural(media.length, 'media tag')} checked)`,
  `Media problems: ${autoplay.length} set to autoplay, ${preloads.length} audio tags without preload="none"`);

console.log('');
passes.forEach((p) => console.log('  ✓ ' + p));
problems.forEach((p) => console.log('  ✗ ' + p));
reminders.forEach((p) => console.log('  ! ' + p));
console.log(problems.length ? `\n${plural(problems.length, 'thing')} to fix before this can publish.\n` : '\nQuality Gate passed. Clear to publish.\n');
process.exit(problems.length ? 1 : 0);
