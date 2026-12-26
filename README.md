# ◆ AI Security Lab
[![License: MIT](https://img.shields.io/badge/License-MIT-5ce4c6.svg)](LICENSE) [![Runtime: Node 20+](https://img.shields.io/badge/Node-20%2B-6db6ff.svg)](package.json)

An interactive, browser-based learning lab for defensive AI engineering. Compare unsafe and hardened **synthetic** chatbot policies, inspect model artifact integrity without execution, and simulate an agent with least-privilege permissions and request-bound approval.

**[Open the web lab](https://alihadi-11.github.io/ai-security-lab/)** (GitHub Pages deployment when enabled).

![Architecture and trust boundaries](docs/architecture.svg)

## Modules

| Module | Practical exercise | Verification |
|---|---|---|
| Chatbot security | Run four fixed examples of trusted or untrusted requests against a mock policy | Baseline and hardened results against expected decisions |
| Model file scanner | Choose a real local artifact (up to 16 MiB) or the tiny synthetic example; optionally supply a trusted SHA-256 | Real digest, extension risk, limited SafeTensors header/range checks, mismatch alerts |
| Secure AI agent | Propose a sample read, write, restricted read or network action | Explicit allow/deny, one-time approval tied to request, in-memory audit log |

The chatbot and agent are deterministic educational **simulations**, not LLMs. The model inspection performs actual static checks on local files, not model behavior analysis or malware detection. A valid header and matching hash are insufficient to establish safety. No unknown model is deserialized or executed.

## Quick start

Requires a modern browser with Web Crypto, and Python 3 for local serving. No API keys, accounts or npm dependencies.

```bash
git clone https://github.com/AliHadi-11/ai-security-lab.git
cd ai-security-lab
npm start
```

Open http://127.0.0.1:8080. If npm is unavailable, run `python3 -m http.server 8080 --bind 127.0.0.1` from the project folder. Works on Windows, macOS or Linux. On iOS/Android, use the HTTPS web lab. Node.js 20+ is required for automated testing:

```bash
npm test
```

## Suggested learning workflow

1. Run all chatbot cases. Explain why the baseline incorrectly permits restricted resources and why the hardened policy denies them.
2. Inspect the synthetic model example. Then inspect an authorized non-sensitive file and verify its digest against a trusted reference. A mismatch requires investigation, not execution.
3. Request a mock agent write. Decline it and observe unchanged state; then request another write and approve that specific request. Try the restricted and external action cases and review the audit.
4. Write your own explanation of what was tested, what passed, and limitations. Do not publish confidential artifacts, secrets, or work data.

## Security design

- Local operation: no API calls, telemetry, uploads or storage of user files. A page Content Security Policy blocks network connections from the app. Source hosting remains public.
- Fixed mock policy scenarios; no attack payload library and no live model targeting.
- Static inspection only. Model extension is a hint, not proof of format. SafeTensors inspection checks bounded JSON header structure and contiguous ranges; it does **not** validate all dtype semantics, external provenance, executable behavior, or model quality.
- Agent uses an explicit allowlist, one pending approval at a time, and non-replayable mock requests. Real agents need server-side authorization and tamper-resistant audit records; browser state alone is not a security boundary.
- Input is displayed as text, not interpreted as HTML. Reloading clears state.

## Project layout
```
index.html       mobile-friendly interface
styles.css       responsive styles
engine.mjs       three independent security modules
app.mjs          DOM interaction and file handling
tests/           automated regression tests
docs/            threat model and architecture
```

## Contributing

Use a fork and pull request with tests. Good first contributions include accessibility, localization, additional benign policy scenarios, test fixtures and documentation. Do not commit real model artifacts, malicious files, prompt-attack collections, secrets, or production data. See [CONTRIBUTING.md](CONTRIBUTING.md).

This is a portfolio and learning project, not a production security scanner or certification of any deployed AI system. MIT license.
