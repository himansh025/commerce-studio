# Security

Threat model: tenant breakout, XSS, malicious upload, SSRF, forged iframe messages, privilege escalation and publish races. Enforce authz, schema validation, CSP, output escaping, sanitization, upload limits, URL allowlists and origin checks. Never expose secrets client-side. Audit publish/install/role changes. Test adversarial inputs and cross-tenant access before release.
