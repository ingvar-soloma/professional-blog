---
title: "Guarding Design Systems: Automated CSS Token Linting with Git Hooks"
date: "2026-07-08"
readTime: "5 min read"
summary: "Learn how to implement a zero-dependency design token linter in frontend projects. We walk through a static analysis guard using custom Node.js scripts, Git pre-push hooks, and GitHub Actions to prevent style degradation and enforce design systems."
tags:
  - angular
  - css
  - designsystem
  - webdev
  - frontend
  - cicd
  - git
  - automation
visibility: public
---

In fast-paced software development teams, design system decay is a common, silent issue. Without strict checks, developers accidentally introduce hardcoded hex colors, arbitrary pixel paddings, or leaky component styles. Over time, this breaks dark mode support, degrades layouts, and turns CSS code reviews into a tedious check for raw styling values.

To solve this with **minimum maintenance overhead**, we built an automated, zero-dependency static analysis pipeline. Here is how you can set it up in your project.

---

## 🏗️ The Problem: Design System Decay

Consider a standard component stylesheet where a developer writes:
```scss
.chat__input {
  background: #fff;
  padding: 17px;
  font-size: 15px;
}
```

This simple block introduces three violations:
1. **Raw Hex Color (`#fff`)**: Hardcoding colors directly breaks themes (like Dark Mode).
2. **Arbitrary Pixel Values (`17px`, `15px`)**: These bypass the defined design spacing grid and typography hierarchy.
3. **Leaky Styles**: If not scoped properly, they can leak and break visual encapsulation.

---

## 🛡️ The Approach: Automated Token Verification

Our guard ensures that styles strictly consume a **Three-Tier CSS Custom Properties Architecture**:
1. **Primitives**: Raw color scales and layout values (`--color-blue-500: #3b82f6;`).
2. **Semantics**: Functional aliases mapping meaning to themes (`--color-primary: var(--color-blue-500);`).
3. **Component Level**: Specific property overrides.

To enforce this, we built a lightweight Node.js static analyzer that scans component SCSS files.

```mermaid
graph TD
    A[Developer writes code] --> B{Git Commit & Push}
    B -->|Pre-Push Hook Checks Styles| C{Violations Found?}
    C -->|Yes| D[Abort Push & Print Report to stderr]
    C -->|No| E[Push to GitHub]
    E --> F{CI/CD GitHub Action}
    F -->|Fail| G[Block Merge / Notify Team]
    F -->|Pass| H[Deploy to Staging/Production]
```

---

## 💻 1. The Linter Script (`lint-design-tokens.mjs`)

This Node.js script checks all `.scss` stylesheets in the source tree. It blocks hardcoded hex values, raw pixel measurements (except for layout-safe borders and outlines like `1px` or `3px`), and raw color helper functions.

> [!TIP]
> On validation failures, we redirect the output to `stderr` (via `console.error`) instead of `stdout`. This ensures that Git does not suppress or swallow the error report when the linter is triggered inside Git hooks.

```javascript
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SEARCH_DIRS = [path.join(__dirname, '../apps/frontend/src/app')];
const FILE_EXT = '.scss';

const HEX_COLOR_REGEX = /#[0-9a-fA-F]{3,8}\b/;
const PX_VALUE_REGEX = /\b(?!1px\b)(?!2px\b)(?!3px\b)\d+px\b/;
const COLOR_FUNC_REGEX = /\b(rgb|rgba|hsl|hsla)\(/;

let errorsFound = 0;
const violationsByFile = {};

// ... Directory walking logic ...

function lintFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');

  lines.forEach((line, index) => {
    if (line.trim().startsWith('//') || line.trim().startsWith('/*')) return;
    const lineNumber = index + 1;
    const relativePath = path.relative(path.join(__dirname, '..'), filePath);

    let errorMsg = null;
    let tip = null;

    if (HEX_COLOR_REGEX.test(line)) {
      errorMsg = `Hardcoded hex color found: "${line.trim()}"`;
      tip = 'Use semantic tokens like var(--color-surface) or var(--color-primary).';
    } else if (PX_VALUE_REGEX.test(line)) {
      errorMsg = `Hardcoded px value found: "${line.trim()}"`;
      tip = 'Use layout spacing tokens var(--space-*) or border-radius var(--radius-*).';
    } else if (COLOR_FUNC_REGEX.test(line) && !line.includes('box-shadow:')) {
      errorMsg = `Hardcoded color function found: "${line.trim()}"`;
      tip = 'Declare color overrides in the semantic design token layer.';
    }

    if (errorMsg) {
      const rel = path.relative(path.join(__dirname, '..'), filePath);
      if (!violationsByFile[rel]) violationsByFile[rel] = [];
      violationsByFile[rel].push({ line: lineNumber, message: errorMsg, tip });
      errorsFound++;
    }
  });
}

// ... Execute check and print report ...
```

---

## ⚙️ 2. Local Enforcement (Git Pre-Push Hook)

To catch errors before they are shared with the team, we configure a local pre-push hook in `.git/hooks/pre-push`:

```bash
#!/bin/sh
echo "Running design tokens lint check before push..."
node solution-system/scripts/lint-design-tokens.mjs

if [ $? -ne 0 ]; then
  echo "Design tokens lint failed. Push aborted."
  exit 1
fi

exit 0
```

Make it executable:
```bash
chmod +x .git/hooks/pre-push
```

Now, any attempt to run `git push` with un-tokenized values aborts the transaction immediately and outputs a detailed error:

```text
🛡️  DESIGN SYSTEM LINT CHECK
────────────────────────────────────────────────────────────────────────
📁 File: apps/frontend/src/app/chat/chat-page.scss
  ❌ Line 100: Hardcoded hex color found: "background: #000;"
     ↳ Tip: Use semantic tokens like var(--color-surface) or var(--color-primary).
────────────────────────────────────────────────────────────────────────
 FAIL  Found 1 design token violations. Please use design system variables.
```

---

## ☁️ 3. Continuous Integration Gate (GitHub Actions)

As a final guard, we run the token linter automatically on every Pull Request via GitHub Actions (`.github/workflows/lint-styles.yml`):

```yaml
name: Lint Design Tokens

on:
  push:
    branches: [ main, master, dev ]
  pull_request:
    branches: [ main, master, dev ]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: 18

      - name: Run Design Tokens Lint
        run: node solution-system/scripts/lint-design-tokens.mjs
```

---

## 📝 Conclusion

By combining static analysis with local hooks and CI/CD pipelines, we guarantee:
- **Style Isolation**: View encapsulation is preserved because layout hacks are caught early.
- **Theme Stability**: Dark Mode and custom themes never break due to rogue colors.
- **Cleaner Code Reviews**: The compiler automatically guards the design system, allowing senior engineers to focus on logic and system design.
