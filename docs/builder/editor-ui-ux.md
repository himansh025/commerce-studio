# Editor UI

One toolbar contains site/page and template selector, desktop/tablet/mobile widths, undo/redo, Preview, save status and Publish. Route changes preserve server drafts and prompt when an unsaved change cannot be flushed. Publish opens a validation summary and asks for explicit confirmation. Current live release remains visible there. Left navigation switches panes; selected node and inspector persist when switching pane. See [screen specifications](../design/editor-screens.md).

| Pane | Primary interactions and states |
|---|---|
| Sections | Grouped header/body/footer tree. Select, expand, rename, move, hide, duplicate and delete where eligible. Show mandatory roles and collapse shared regions. Insert by opening a contextual searchable preset picker with real thumbnails. |
| Blocks | Show eligible presets for selected parent and slot. Search by name/category, preview seeded structure, click to insert or drag. With no selection show available targets and a Select a container action. |
| Themes | Distinguish live and draft themes. Duplicate, edit tokens, compare preview, import/export and review migration status before apply. |
| Pages | Search by title/path/type. Create, change slug or template, preview and archive. Show which pages share a template before editing it; surface collisions inline. |
| Apps | Installed/pending/disabled, declared permissions, configuration and eligible placements. Owner-managed installation/revocation and actionable status on missing integration. |
| Assets | Grid/list, filters, upload progress, failure/retry, metadata, crop preview and usage. Replace an instance by ID; deletion reveals references and blocks if retained. |
| Canvas | Isolated preview, centered true viewport, selection outlines, insertion markers and pan/scroll. Edit mode intercepts commerce side effects. Preview mode restores native navigation within preview. |
| Inspector | Content, Layout, Style, Responsive and Advanced accordion groups. Field labels, inherited-value indicator, reset, error adjacent to field and summary for hidden fields. Disabled settings explain governing mode. |

Busy areas keep prior safe content visible with local progress feedback. Empty states give a supported action. Conflict status gives reload/compare/retry and an unsaved export path. Destructive edits requiring confirmation identify affected area and restore focus to a surviving sibling or add control. Undo is offered for normal edits.
