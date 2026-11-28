# Design tokens

Separate editor UI tokens from storefront tokens. Store semantic names (surface, text, accent, border, spacing, radius, font) mapped to validated values. CSS variables resolve at theme/section boundaries. Avoid hardcoded colors in reusable renderer. Version token names and migrate deprecated keys; support dark color schemes and contrast checks.
