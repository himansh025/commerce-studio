# Block architecture

A BlockDefinition registers type, version, visibility, settings schema, defaults, slots, render capability and migrations. Instances store ID, type/version, settings, style, responsive overrides and children by slot. Public blocks are discoverable; private blocks only in explicit slots; locked blocks cannot move/delete. Repeater card templates render one editable definition over data, never persist duplicate instances per product. Unknown definitions block publish. Distinguish editable text fields from storefront input blocks.
