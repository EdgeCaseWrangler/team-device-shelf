#!/usr/bin/env node
// Is this page's lock still right? (The lock is the Content-Security-Policy line in <head>.)
//
//   node tests/page-lock.mjs [index.html]
//
// The lock lists a fingerprint (a SHA-256 hash) for each script the page may run. Change one
// character of a script and its fingerprint changes, so the browser would refuse to run it and
// the live page would stop working. This check runs before publishing, so a stale lock turns
// the check red here instead of breaking the page for visitors.
//
// To make a fresh lock after editing a script, run this from this project's folder:
//   node ../guild-kit/plugins/wardens/scripts/page-lock.mjs --write index.html
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const file = process.argv[2] || 'index.html';
const html = readFileSync(file, 'utf8');
const problems = [];

const lock = (html.match(/<meta[^>]+http-equiv\s*=\s*["']?content-security-policy[^>]*>/i) || [''])[0];
if (!lock) problems.push('there is no page lock');
if (/script-src[^;"]*'unsafe-(?:inline|eval)'/i.test(lock)) problems.push('the lock allows any inline script, so it protects nothing');

const inline = [...html.matchAll(/<script(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).filter((code) => code.trim());
const missing = inline.filter((code) => !lock.includes(`'sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}'`)).length;
if (lock && missing) problems.push(`${missing} script(s) changed since the lock was made`);

if (problems.length) {
  problems.forEach((p) => console.error(`✗ ${file}: ${p}`));
  console.error('\nTo fix: node ../guild-kit/plugins/wardens/scripts/page-lock.mjs --write index.html');
  process.exit(1);
}
console.log(`✓ ${file}: the page lock matches all ${inline.length} script(s).`);
