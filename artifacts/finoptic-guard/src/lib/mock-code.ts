import type { Issue } from "./scanner";

// Rule name → environment variable name
const RULE_ENV_MAP: Record<string, string> = {
  "OpenAI API Key":                       "OPENAI_API_KEY",
  "Anthropic API Key":                    "ANTHROPIC_API_KEY",
  "AWS Access Key ID":                    "AWS_ACCESS_KEY_ID",
  "AWS Secret Access Key":                "AWS_SECRET_ACCESS_KEY",
  "Pinecone API Key":                     "PINECONE_API_KEY",
  "Hardcoded Password":                   "DB_PASSWORD",
  "Hardcoded Secret / Secret Key":        "SECRET_KEY",
  "JWT Secret":                           "JWT_SECRET",
  "Hardcoded Auth Token / Bearer Token":  "AUTH_TOKEN",
  "Generic API Key Assignment":           "API_KEY",
  "Raw Email Address in Code":            "ADMIN_EMAIL",
};

// Shadow AI library → approved gateway import
const SHADOW_REWRITES: Record<string, string> = {
  "langchain — Shadow AI Framework":           "import { aiClient } from '@company/ai-gateway';",
  "@langchain/core — Shadow AI Framework":     "import { aiClient } from '@company/ai-gateway';",
  "llama-index — Shadow AI Framework":         "import { aiClient } from '@company/ai-gateway';",
  "openai — Direct SDK (unvetted)":            "import { aiClient } from '@company/ai-gateway';",
  "@anthropic-ai/sdk — Direct SDK (unvetted)": "import { aiClient } from '@company/ai-gateway';",
  "replicate — Unauthorised AI Platform":      "import { aiClient } from '@company/ai-gateway';",
  "cohere-ai — Unauthorised AI SDK":           "import { aiClient } from '@company/ai-gateway';",
  "@huggingface/inference — Unauthorised SDK": "import { aiClient } from '@company/ai-gateway';",
  "together-ai — Unauthorised AI Platform":    "import { aiClient } from '@company/ai-gateway';",
};

/**
 * Given a detected issue, return a safe rewritten version of the flagged line
 * that replaces the hardcoded secret/PII with a process.env reference.
 * Returns null when no automated rewrite is applicable.
 */
export function generateSafeMockCode(issue: Issue): string | null {
  const line = issue.lineContent.trim();

  // ── Shadow AI library: swap with approved gateway import ──────────────────
  const shadowRewrite = SHADOW_REWRITES[issue.ruleName];
  if (shadowRewrite) return shadowRewrite;

  // ── PEM private key: reference from env / vault ───────────────────────────
  if (issue.ruleName === "Private Key Header (PEM)") {
    return "const privateKey = process.env.PRIVATE_KEY; // Load from secure vault or HSM";
  }

  // ── PII-in-fetch rules: suggest masking wrapper ───────────────────────────
  if (issue.ruleName === "Email Sent to AI API") {
    return "const safePayload = maskPII(payload); // Strip email before sending to AI API\nawait fetch(endpoint, { body: JSON.stringify(safePayload) });";
  }
  if (issue.ruleName === "Password in Request Body") {
    return "// Never send raw passwords to external services.\n// Hash server-side; omit from AI payloads entirely.";
  }
  if (issue.ruleName === "Credit Card Number in API Call") {
    return "const token = await vault.tokenize(cardNumber); // PCI vault tokenisation\nawait fetch(endpoint, { body: JSON.stringify({ cardToken: token }) });";
  }
  if (issue.ruleName === "Phone Number in API Call") {
    return "const masked = maskPhone(phoneNumber); // e.g. '+1 *** *** 5678'\nawait fetch(endpoint, { body: JSON.stringify({ phone: masked }) });";
  }
  if (issue.ruleName === "Social Security Number (SSN)") {
    return "const redacted = '***-**-' + ssn.slice(-4); // Redact before any processing";
  }

  // ── Env-var-replaceable secrets ───────────────────────────────────────────
  const envVar = RULE_ENV_MAP[issue.ruleName];
  if (!envVar) return null;

  // Try: replace any quoted string ≥4 chars with the process.env reference
  let rewritten = line.replace(/(['"])[^'"]{4,}\1/, `process.env.${envVar}`);

  // Fallback: bare AWS access key ID (no quotes)
  if (rewritten === line) {
    rewritten = line.replace(/AKIA[0-9A-Z]{16}/, `process.env.${envVar}`);
  }

  // Fallback: replace everything after the last = or : sign
  if (rewritten === line) {
    rewritten = line.replace(/([=:])\s*\S+$/, `$1 process.env.${envVar}`);
  }

  // Final fallback: generic env read
  if (rewritten === line) {
    rewritten = `const value = process.env.${envVar};`;
  }

  return rewritten;
}
