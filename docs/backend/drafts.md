# Draft lifecycle

Each document has a mutable head pointer and immutable revisions. On edit, optimistic state reflects validated commands. Debounce write 750 ms, flush on explicit save/navigation and before publish. A document has one request in flight. CAS with If-Match changes head and creates revision in one transaction; duplicate client edit ID returns original result. Retry network/429/5xx with bounded exponential delay and jitter, keep visible status and never discard local edits.

Statuses are Saved, Unsaved, Saving, Offline, Conflict and Save failed. Restore after reconnect where revision matches; conflict requires compare/review and explicit retry. Keep unsaved browser recovery in user/workspace-scoped local storage only for configuration (no credentials), clear on signout, and prompt before opening recovery. Use [history](../builder/history-engine.md) for local editing behavior.
