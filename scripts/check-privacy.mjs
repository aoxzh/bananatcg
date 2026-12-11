#!/usr/bin/env node
/**
 * Pre-publish privacy, secret & copyright hygiene scanner for BananaTCG.
 * Run before `git commit` or `git push`: `npm run check:privacy`
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();

const IGNORE_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'dist-pages',
  'local-samples',
  'tasks',
  'output',
  'tmp',
  '.cache',
]);

const TEXT_EXTENSIONS = new Set([
  '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx',
  '.json', '.jsonc', '.md', '.txt', '.html', '.css',
  '.svg', '.yml', '.yaml', '.sh', '.ps1', '.env', '.example',
]);

const RULES = [
  {
    name: 'Windows absolute user path',
    regex: /[A-Za-z]:\\Users\\[^\\\s"'`]+/g,
  },
  {
    name: 'Windows forward-slash user path',
    regex: /[A-Za-z]:\/Users\/[^\/\s"'`]+/g,
  },
  {
    name: 'macOS / Linux absolute home path',
    regex: /(?:\/Users\/|\/home\/)[a-zA-Z0-9._-]+\//g,
  },
  {
    name: 'Google / Gemini API key',
    regex: /\bAIza[0-9A-Za-z\-_]{30,}\b/g,
  },
  {
    name: 'OpenAI / OpenRouter / Relay secret key',
    regex: /\bsk-(?:or-v1-|proj-)?[0-9A-Za-z\-_]{20,}\b/g,
  },
  {
    name: 'Private key block',
    regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g,
  },
];

const FORBIDDEN_TRACKED_PATTERNS = [
  /^\.env($|\.(?!example$))/,
  /^local-samples\//,
  /(^|\/)(BT\d+-\d+|EX\d+-\d+|ST\d+-\d+).*\.png$/i,
];

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

const findings = [];

for (const file of walk(ROOT)) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  if (rel === 'scripts/check-privacy.mjs') continue;

  for (const pat of FORBIDDEN_TRACKED_PATTERNS) {
    if (pat.test(rel)) {
      findings.push({ file: rel, rule: 'Forbidden local/secret/copyrighted file', match: rel });
    }
  }

  const ext = path.extname(file).toLowerCase();
  if (!TEXT_EXTENSIONS.has(ext) && path.basename(file) !== '.gitignore') continue;

  const stat = fs.statSync(file);
  if (stat.size > 5 * 1024 * 1024) continue;

  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);

  for (const rule of RULES) {
    lines.forEach((line, idx) => {
      const m = line.match(rule.regex);
      if (m) {
        for (const hit of m) {
          // Allow documented generic placeholders in docs
          if (
            /\/Users\/<|\/home\/<|C:\\Users\\<|C:\/Users\/</i.test(line) ||
            hit.includes('<username>') ||
            hit.includes('<your')
          ) {
            continue;
          }
          findings.push({
            file: `${rel}:${idx + 1}`,
            rule: rule.name,
            match: hit.length > 48 ? `${hit.slice(0, 24)}...${hit.slice(-8)}` : hit,
          });
        }
      }
    });
  }
}

// Check git tracked files & git email if inside a git repository
let gitInfo = null;
if (fs.existsSync(path.join(ROOT, '.git'))) {
  try {
    const tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' })
      .split(/\r?\n/)
      .filter(Boolean);
    for (const rel of tracked) {
      for (const pat of FORBIDDEN_TRACKED_PATTERNS) {
        if (pat.test(rel)) {
          findings.push({ file: rel, rule: 'Forbidden file tracked in Git', match: rel });
        }
      }
    }
    const email = execSync('git config user.email', { cwd: ROOT, encoding: 'utf8' }).trim();
    gitInfo = { email, isNoreply: email.endsWith('@users.noreply.github.com') };
  } catch {
    // ignore if git user.email is unset
  }
}

if (findings.length > 0) {
  console.error(`\n[PRIVACY CHECK FAILED] Found ${findings.length} issue(s):\n`);
  for (const f of findings) {
    console.error(`  - [${f.rule}] ${f.file} -> ${f.match}`);
  }
  console.error('\nFix these before committing or pushing to GitHub.\n');
  process.exit(1);
}

console.log('[PRIVACY CHECK PASSED] No local paths, API secrets, or forbidden sample files found.');
if (gitInfo && !gitInfo.isNoreply) {
  console.log(
    `[TIP] Your current git user.email is not a GitHub noreply address. Before pushing publicly, consider:\n` +
      `      git config user.email "<id>+<username>@users.noreply.github.com"`
  );
}
