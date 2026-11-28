# History

Every committed command records a forward and inverse operation plus before/after selection. Collapse edits to one field within 750 ms into one entry; never merge moves or structural changes. Cap at 100 transactions per open document. Undo validates inverse on current state and autosaves as a new revision; redo mirrors it. New edit clears redo. Reload starts with a fresh local history; stored revisions remain available separately.

Track local edit sequence and highest acknowledged revision. One write in flight per document; edits made during an in-flight save queue behind it. On conflict freeze auto retry, retain pending changes, compare with latest and replay only operations whose preconditions still hold after user review. Reset history on adopting another base; keep a downloadable unsaved snapshot. Restore selection only if node survives.
