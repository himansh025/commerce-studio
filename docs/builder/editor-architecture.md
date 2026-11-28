# Editor architecture

Separate persistent document, transient UI state and command history. Commands create validated transactions with inverse operations; editor selectors subscribe by node ID. Inspector, layer tree and canvas share selection. Draft API uses base revision; dirty indicator reflects acknowledged saves. Error boundary isolates failed components; unknown types render safe fallback in editor and block publish.

Subscribe to node-ID selectors. Frame failures offer resync. See [package boundaries](../05-project-structure.md), [history](history-engine.md) and [canvas protocol](canvas-engine.md).
