/**
 * Deterministic Seeded Fuzz & Dynamic Analysis Suite for ztds-mcp
 * Runs with Node strict assertions enabled to verify Invariants 1-3 and ReDoS bounds.
 */

import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import {
  handleMessage,
  sanitizeText,
  restoreText,
  auditText,
  resetSessionStore
} from './index.js';

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function randomDigits(rng, count) {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    out += String(Math.floor(rng() * 10));
  }
  return out;
}

function randomAlphaNum(rng, count) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < count; i += 1) {
    out += chars[Math.floor(rng() * chars.length)];
  }
  return out;
}

function makeSyntheticEmail(rng, idx) {
  const domains = ['example.org', 'hospital.test', 'corp-mail.invalid', 'clinic.example'];
  return `user${idx}.${randomAlphaNum(rng, 5).toLowerCase()}@${pick(rng, domains)}`;
}

function makeSyntheticApiKey(rng) {
  const kind = Math.floor(rng() * 3);
  if (kind === 0) {
    return ['sk', 'proj', randomAlphaNum(rng, 24)].join('-');
  }
  if (kind === 1) {
    return ['ghp', randomAlphaNum(rng, 36)].join('_');
  }
  return ['AIza', randomAlphaNum(rng, 35)].join('');
}

function makeSyntheticCard(rng) {
  const sep = pick(rng, ['-', ' ']);
  return `4${randomDigits(rng, 3)}${sep}${randomDigits(rng, 4)}${sep}${randomDigits(rng, 4)}${sep}${randomDigits(rng, 4)}`;
}

function makeSyntheticPhone(rng) {
  return pick(rng, [
    `+1-415-555-${randomDigits(rng, 4)}`,
    `+44 20 7946 ${randomDigits(rng, 4)}`,
    `555-019-${randomDigits(rng, 4)}`
  ]);
}

async function runFuzzSuite() {
  const rng = createRng(0x5a7d5001);
  const iterations = 520;
  const maxTotalMs = 15000;
  const startAll = performance.now();

  for (let i = 0; i < iterations; i += 1) {
    const sessionId = `fuzz-sess-${i % 25}`;
    resetSessionStore(sessionId);

    const secrets = [];
    const fragments = [];
    const noisePool = [
      'Process order #992104 cleanly.',
      'Unicode RTL проверка שלום こんにちは [SAFE_TAG].',
      'Nested brackets [[[literal]]] ] [ untouched.',
      'Line1\nLine2\tTabbed segment.'
    ];

    const itemCount = 1 + (i % 4);
    for (let k = 0; k < itemCount; k += 1) {
      const mode = (i + k) % 4;
      let secret;
      if (mode === 0) {
        secret = makeSyntheticEmail(rng, i * 10 + k);
      } else if (mode === 1) {
        secret = makeSyntheticApiKey(rng);
      } else if (mode === 2) {
        secret = makeSyntheticCard(rng);
      } else {
        secret = makeSyntheticPhone(rng);
      }
      secrets.push(secret);
      fragments.push(`${pick(rng, noisePool)} ${secret}`);
    }

    const inputText = fragments.join(' | ');
    const sanitized = sanitizeText(inputText, sessionId);
    assert.equal(typeof sanitized.sanitizedText, 'string');
    assert.ok(sanitized.entitiesMasked >= 1, `Expected entities masked on iteration ${i}`);

    for (const secret of secrets) {
      assert.ok(!sanitized.sanitizedText.includes(secret), `Invariant 1 leak on iteration ${i}`);
    }

    const restored = restoreText(sanitized.sanitizedText, sessionId);
    assert.equal(restored.restoredText, inputText, `Invariant 2 roundtrip mismatch on iteration ${i}`);

    const audited = auditText(sanitized.sanitizedText);
    assert.equal(audited.totalEntitiesFound, 0, `Sanitized output failed audit on iteration ${i}`);

    resetSessionStore(sessionId);
    const afterZeroize = restoreText(sanitized.sanitizedText, sessionId);
    assert.equal(afterZeroize.restoredText, sanitized.sanitizedText, `Invariant 3 zeroization failed on ${i}`);
  }

  // Adversarial empty, whitespace, ReDoS, and malformed JSON-RPC checks
  const boundaryInputs = [
    '',
    '   \n\t   ',
    'a'.repeat(20000),
    '1'.repeat(20000),
    '@'.repeat(5000),
    '[]'.repeat(4000)
  ];

  for (const sample of boundaryInputs) {
    const t0 = performance.now();
    const res = sanitizeText(sample, 'fuzz-boundary');
    const elapsed = performance.now() - t0;
    assert.ok(elapsed < 500, `ReDoS / latency budget exceeded: ${elapsed.toFixed(1)}ms`);
    assert.equal(restoreText(res.sanitizedText, 'fuzz-boundary').restoredText, sample);
    resetSessionStore('fuzz-boundary');
  }

  const badRpc1 = await handleMessage({ jsonrpc: '2.0', id: 901, method: 'tools/call', params: { name: 'unknown_tool', arguments: {} } });
  assert.ok(badRpc1.error || badRpc1.result?.isError, 'Unknown tool must return structured error');

  const badRpc2 = await handleMessage({ jsonrpc: '2.0', id: 902, method: 'unknown/method', params: {} });
  assert.ok(badRpc2.error, 'Unknown JSON-RPC method must return JSON-RPC error');

  const totalElapsed = performance.now() - startAll;
  assert.ok(totalElapsed < maxTotalMs, `Fuzz suite too slow: ${totalElapsed.toFixed(1)}ms`);
  console.log(`[PASS] Executed ${iterations} randomized fuzz iterations + boundary/ReDoS/JSON-RPC checks in ${totalElapsed.toFixed(1)}ms.`);
}

runFuzzSuite().catch((err) => {
  console.error('[FAIL] Fuzz suite failed:', err);
  process.exit(1);
});
