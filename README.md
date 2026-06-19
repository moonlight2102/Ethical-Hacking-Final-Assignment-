# MyEduConnect Malaysia Secondary School Online Edtech Sandbox

This platform draft represents a fully functional React + Express prototype application engineered to support classroom educational flows and provide mock simulation vulnerabilities for laboratory analysis.

## Malaysian Curriculum Highlights
- **KSSM Standard Integrated**: Courses mapped specifically to Malaysian Form 1-5 syllabi subjects including Matematik, English Writing, Biology and Sejarah.
- **Malaysian FPX Billing Portal**: Simulation billing checkout panel for secondary subscription plans.
- **Differentiated Portal Views**: Portals specific to Student, Teacher, and Ministry Admin profiles.

## Intended Target Vulnerabilities (Auditing Laboratory)
To support development security audits, the following OWASP-aligned flaws have been implemented incrementally in the backend server script:
1. **SQL Injection (Classic OR bypasses)**: Search inputs and auth handlers concatenate strings directly (`' OR 1=1 --` triggers custom bypass displays).
2. **Stored XSS (Cross Site Scripting)**: Raw reviews allow HTML/scripts without sanitization and are loaded back directly through the container block.
3. **IDOR (Record Enumeration)**: Dynamic user lookups and transaction history endpoints bypass ownership checks strictly on incremental user ID variables.
4. **Weak Core Cryptography**: School student credentials stored securely but raw in clear text passwords hashes inside the physical memory.
5. **Cleartext Sensitive Parameter Leaks**: Secret configurations and backdoors are accessible on an unprotected `/api/debug-env-leaked-endpoint-secret-configs` address.

---

## Technical Start & Deployment Guide

Follow these simple phases to host, start, and run the sandbox platform locally:

### 1. Installation of Workspace Packages
Ensure Node.js is installed locally, then trigger commands to download core libraries:
```bash
npm install
```

### 2. Booting Developer Server Mode
Start the live full-stack Express + React application mapping:
```bash
npm run dev
```
The console will report completion, then look up the browser at `http://localhost:3000` to interact.

### 3. Production Compilation & Launch
To test bundles in high-performance production mode inside isolated sandboxes, execute:
```bash
npm run build
npm start
```
The application will bundle client assets, compile the backend server to `dist/server.cjs` with `esbuild`, and boot the server directly inside port `3000`.

---
*Notice: For secure laboratory instruction. Developed exclusively as educational training resources.*
