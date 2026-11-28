# Extension SDK

Versioned manifest fields: extensionKey, manifestVersion, SDK version range, placements[] (id, slot IDs, settings schema, renderer mode, size bounds), requestedScopes[], declaredOrigins[] and integrity metadata. Reject wildcard origins, unknown scopes and invalid bounds. Cap rendered settings and message size at 64 KiB. Extension context includes locale, placement and explicitly granted resource projection. Installation tokens are short-lived and audience/site/placement-bound, with immediate revocation check for privileged calls.

Provide fixture harness for register, configure, render, revoke and fallback. Breaking changes require new major protocol and explicit upgrade; existing release pins manifest version. Review telemetry and provider data processing terms before production third-party use.
