# Drag and drop

Payload: source node or preset, source parent, destination parent/slot/index and revision. Validate type, locks, depth, capacity, cycle and permissions. Use axis-aware before/after/inside targets, pointer and keyboard sensors, overlay ghost, autoscroll and explicit invalid feedback. Commit one atomic move on drop; cancellation leaves document unchanged. Adjust same-parent index after removal. Cross-frame geometry must account for scroll and zoom. Test cross-group move, empty slot, invalid ancestor drop, touch, keyboard and undo.
