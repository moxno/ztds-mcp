# Contributing to `ztds-mcp`

Thank you for contributing to the reference Zero-Trust Data Sanitization (ZTDS RFC v1.0) MCP server.

## Contribution Workflow

1. Fork `moxno/ztds-mcp` and create a feature branch from `main`.
2. Keep changes strictly scoped and free of third-party runtime dependencies (`"dependencies"` in `package.json` must remain empty).
3. Ensure all ZTDS RFC v1.0 invariants remain intact (zero network egress, local in-RAM session storage, deterministic bijective tokenization, explicit session zeroization).
4. Open a pull request against `main` with a concise summary of the behavior change and verification output.

## Coding Standards & Static Checks

- **Runtime:** Node.js `>= 18` using strict ES Modules (`"type": "module"`).
- **Linter & Warnings Gate:** All JavaScript files must pass ESLint with zero errors and zero warnings (`npx eslint --max-warnings=0 index.js test.js test-fuzz.js` using `eslint.config.mjs`, `@eslint/js`, and `eslint-plugin-security`).
- **Static Security Analysis:** Pull requests and `main` commits are scanned by CodeQL (`security-extended`) and ESLint security rules.

## Automated Testing Policy

Every major new feature, entity detector, protocol handler, or bug fix **must** include automated tests verifying expected behavior and regression protection:
- Add unit and protocol conformance tests to `test.js` (`npm test`).
- Add randomized / adversarial edge cases (fuzzing, ReDoS bounds, token injection resistance) to `test-fuzz.js` (`npm run fuzz`) using `node:assert/strict` assertions.
- Document test additions in your pull request description and verify all GitHub Actions CI checks pass before merge.
