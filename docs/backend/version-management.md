# Versions and migration

Track document schema, component schema, theme registry, pack, bridge protocol and API versions independently. Revisions reference parent and immutable snapshot hash. Releases pin registry/renderer compatibility and keep resolved definitions or a supported runtime available. Migration functions advance one version at a time, deterministic with fixtures, stable IDs and authored settings. Transform imports or draft copies before inserting. Any unknown version, invalid reference or failed transform produces a bounded diagnostic and preserves previous artifacts.

A deployment that removes support for retained releases must first produce replacement releases or retain a runtime for old versions. Verify rollback compatibility before rollout. History restore creates a new migrated revision from the selected version; prior records remain inspectable. Test two generations, skipped versions, repeated attempt and ambiguous migration failures.
