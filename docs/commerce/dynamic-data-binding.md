# Dynamic bindings

Binding descriptor contains source (page/product/variant/collection/site), field key, expected type and literal fallback. Registry allowlists each scope/field and compatible setting type. Resolution precedence is explicit authorized resource reference then inherited route/card context; never cross provider/site. Supported fields include text titles, rich descriptions, URLs, image refs, decimal amounts with currency, stock booleans and date instants as declared per catalog entry.

Provider timeouts or missing resources resolve optional values to literal fallback and show inspector warning; required known-invalid references block publish. Missing commerce capabilities disable purchase. Public renderer omits missing optional media and never exposes adapter errors or secrets. Preview defaults to deterministic fixtures, with explicit context switch for authorized live reads.
