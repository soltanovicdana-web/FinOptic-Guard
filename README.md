# FinOptic Guard

[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)](https://opensource.org/licenses/MIT)
[![Security: Local-First](https://img.shields.io/badge/Security-Local--First-22c55e?style=flat-square)](#)
[![Zero Telemetry](https://img.shields.io/badge/Telemetry-Zero-22c55e?style=flat-square)](#)
[![Built with Vite](https://img.shields.io/badge/Built%20with-Vite-646cff?style=flat-square)](https://vitejs.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square)](https://www.typescriptlang.org)

> **FinOptic Guard** is a premium, 100% air-gapped, privacy-first AI Security & Compliance Scanner that runs entirely inside your browser. Zero servers. Zero telemetry. Your source code, API secrets, and corporate data never leave your machine — not even for a millisecond.

---

## What It Does

Modern engineering teams ship AI-integrated code fast. That speed creates a class of security failures that traditional SAST tools miss entirely: hardcoded LLM API keys, prompt injection vectors, unmasked PII flowing into model requests, unapproved shadow-AI dependencies, and more.

FinOptic Guard catches all of it — locally, instantly, without sending a single byte to any server.

---

## Key Capabilities

**Prompt Injection Guard**
Deep client-side regex parsing matrix isolates and flags system-prompt override attempts, role confusion payloads, and jailbreak patterns embedded in your source files.

**PII Masking Engine**
Automatically detects and highlights Emails, Credit Card numbers, Phone Numbers, and Social Security Numbers before they can leak into model context or API request logs.

**Secret & Credential Detector**
Identifies hardcoded OpenAI, Anthropic, AWS, Pinecone, and other AI provider keys with line-level precision. Generates a safe replacement snippet with a single click.

**Shadow AI Dependency Auditor**
Scans `package.json` and import statements for unapproved or unvetted AI libraries being used outside your organization's approved gateway.

**Enterprise Compliance Reports**
Generates pixel-perfect, dark-mode PDF compliance certificates with severity breakdowns, finding details, and remediation guidance — ready to share with security or compliance teams.

**Safe Code Generator**
For every detected issue, FinOptic Guard generates a corrected code snippet on the spot: env-var rewrites, PII masking patterns, and gateway import replacements — no manual lookup required.

---

## Security Score

Every scan produces a 0–100 security score with color-coded severity tiers (Critical / High / Medium / Low / Info). Scores are computed client-side using a weighted rule matrix and stored only in your browser's `localStorage`. History is capped at 5 scans and can be wiped at any time.

---

## Screenshots

> Drop zone, issue list, and compliance report all render in a permanent obsidian dark theme with neon green and sharp red accents.

---

## Local Developer Setup

```bash
# Clone the repository
git clone https://github.com/<your-username>/finoptic-guard.git
cd finoptic-guard

# Install dependencies (requires Node 20+)
npm install

# Start the local security sandbox
npm run dev
```

Open `http://localhost:5173` in your browser. No environment variables required. No accounts. No network calls.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 + Vite 6 |
| Language | TypeScript 5.9 |
| Styling | Tailwind CSS v4 |
| State | Zustand (localStorage-persisted) |
| Animation | Framer Motion |
| PDF Export | jsPDF |
| Icons | Lucide React |
| Routing | Wouter |

---

## Scan Rules

FinOptic Guard ships with 20+ built-in detection rules across six categories:

- **Secrets** — API keys, JWT secrets, auth tokens, hardcoded passwords
- **PII** — Emails, credit cards, phone numbers, SSNs
- **Prompt Safety** — Injection patterns, role overrides, jailbreak templates
- **Dependencies** — Unapproved AI libraries, unvetted model clients
- **Data Handling** — Passwords in request bodies, emails sent to AI endpoints
- **Configuration** — Insecure model parameters, missing rate limits

All rules are defined in `src/lib/scanner.ts` and can be extended or customized locally.

---

## Privacy Guarantee

- No analytics, no crash reporting, no telemetry of any kind
- No network requests are made during a scan
- All scan history lives exclusively in `localStorage` and can be cleared from the UI
- The PDF export is generated entirely in-browser via jsPDF
- No login, no account, no cookies

---

## Contributing

Pull requests are welcome. To add a new detection rule, open `src/lib/scanner.ts` and append an entry to the `RULES` array. Each rule requires:

```ts
{
  id: string,
  name: string,
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info',
  category: string,
  description: string,
  regex: RegExp,
  remediation: string,
}
```

To add a corresponding safe-code snippet for the new rule, add a case in `src/lib/mock-code.ts`.

---

## License

MIT — free to use, fork, and build on.

---

*Created by a 16-year-old infrastructure developer obsessed with open-source privacy. Part of the FinOptic ecosystem.*
