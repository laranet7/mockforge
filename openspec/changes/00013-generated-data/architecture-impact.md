# Architecture impact

Optional generated response mode interprets explicit data-only JSON marker objects for uuid, integer range, boolean, synthetic name/email, choice, ISO timestamp and bounded repeat. Static mode preserves literal JSON marker objects. Generated mode works on default and rule responses and produces new data per request. Validate template shape and worst-case expansion before saving; cap output to 128 KiB and depth 32. UI explains supported markers.

Separate management authorization from mocked runtime. Keep modular NestJS application and Angular standalone workspace; no new service.
