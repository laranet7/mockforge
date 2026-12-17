# Architecture impact

The local Angular dev server proxies /api, /mock and /health to the NestJS loopback listener. Keep management routes in Angular; no new public service or authentication. Use English/Spanish UI language with preference stored locally.

Keep static and stateful dispatch separated and preserve existing project/environment scope.
