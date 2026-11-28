# Slot and nesting rules

Region arrays contain sections only, body max 30, header/footer max 8 each. Header and Footer types are singletons in their namesake regions. Announcement may enter header or body. Other catalog sections use body. A template can require a primary section by template kind; see [page templates](../themes/page-templates.md). Template-required and structural slot roles allow settings edits and eligible nested edits but forbid replacement, disable, move and deletion. The registry creates required roles at insertion and migration.

| Alias | Exact eligibility |
|---|---|
| content | Heading, Paragraph, Rich Text, Link, Badge, Image, Video, Icon, Group, Row, Column, Grid, Spacer, Divider, Button, Form, Accordion, Tabs, Countdown |
| panel | content except Form and Tabs |
| product parts | Product Image, Product Title, Product Price, Product Rating, Variant Picker, Add to Cart |
| collection parts | Collection Image, Collection Title, Collection Description |
| extension | approved App Block published for that slot |

Group/Row/Column/Grid accept content; contextual commerce and extension types require a dedicated slot. Every authored child can belong to only one slot. Max eight block levels below a section, 50 children per slot unless stricter, 200 descendants per section, 1,500 site snapshot nodes and 2 MiB canonical JSON per snapshot. Check insertion and cross-parent move against resulting whole-subtree depth. Reject self/descendant targets even if graph input was malformed. Same section moves may cross permitted containers. Cross-section moves additionally retain binding scope and required ancestors. Cross-template drag is disabled; copying a subtree into another template generates fresh IDs and revalidates every reference. Within a sibling list, drop can target any unlocked gap. Locks refer to slot roles, with a locked slot's boundaries excluded from insertion if that slot is fixed.

Future types in [catalog expansion](catalog-expansion.md) require explicit slot allowlist entries.
