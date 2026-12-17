# Functional analysis

Optional generated response mode interprets explicit data-only JSON marker objects for uuid, integer range, boolean, synthetic name/email, choice, ISO timestamp and bounded repeat. Static mode preserves literal JSON marker objects. Generated mode works on default and rule responses and produces new data per request. Validate template shape and worst-case expansion before saving; cap output to 128 KiB and depth 32. UI explains supported markers.

Success: Generated mode produces JSON with valid UUID/integer/boolean/etc. Static mode returns marker objects unchanged.

Failure: Unknown/invalid generators and excessive expansion fail at save time. No scripts, template interpolation, external data, filesystem or network access.
