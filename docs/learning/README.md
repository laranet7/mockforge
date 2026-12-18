# Aprender con MockForge — fase 1

Este repositorio permite practicar Node.js, TypeScript y NestJS con funcionalidades utilizables. Revisa los incrementos en el [índice de OpenSpec](../../openspec/changes/INDEX.md) y ejecuta los comandos del [README](../../README.md).

## 00001 · NestJS y el ciclo de una petición

En `apps/backend/src/main.ts`, `NestFactory` inicia la aplicación. `AppModule` organiza los módulos y `HealthController` recibe una petición HTTP. Los decoradores `@Controller` y `@Get` cumplen una función comparable a los atributos de ASP.NET Core. Node.js ejecuta TypeScript compilado a JavaScript en este proyecto.

**Ejercicio.** Explica por qué `GET /health` devuelve 200 sin conectarse a la base de datos. Escribe una prueba nueva para un recurso inexistente con Supertest. Verifica con `pnpm test`. ¿Qué información usarías para una futura comprobación de disponibilidad de SQLite?

## 00002 · SQLite, Prisma e inyección de dependencias

Revisa `prisma/schema.prisma`, las dos migraciones y `DatabaseService`. El cliente Prisma tiene un papel parecido al acceso de Entity Framework Core. La aplicación utiliza un proveedor inyectable que administra la vida de la conexión, mientras los repositorios encapsulan las consultas. Prisma puede conectar al realizar la primera operación.

**Ejercicio.** Desde Swagger crea un proyecto, detén el servidor y vuelve a iniciarlo. Comprueba que `GET /api/projects` devuelve el mismo identificador. Explica la diferencia entre `prisma generate` y `prisma migrate deploy`. No elimines tu archivo SQLite para realizar este ejercicio.

## 00003 · DTOs, validación y namespaces

Sigue `ProjectsController → ProjectsService → ProjectsRepository`. El controlador traduce HTTP, el servicio define el comportamiento, el repositorio accede a SQLite. Los DTOs describen el contrato de entrada y `ValidationPipe` valida antes de entrar al controlador. Los slugs permiten URLs amigables y los IDs mantienen la referencia de administración.

**Ejercicio.** Crea dos proyectos con ambientes `dev`. Intenta crear otro `dev` en el primero. Predice el código HTTP y verifica en Swagger. Explica por qué el índice compuesto es necesario aun si el servicio valida la unicidad.

## 00004 · Routing dinámico y respuestas estáticas

Revisa `MockRuntimeController`, `MocksService` y `MocksRepository`. Se registra una sola ruta capaz de resolver el método, el proyecto, el ambiente y la ruta literal. La búsqueda devuelve una configuración persistida. El `await setTimeout` de `node:timers/promises` simula latencia sin bloquear deliberadamente el hilo con un bucle de espera.

**Ejercicio.** Configura GET y POST con la misma ruta y diferentes respuestas. Luego cambia GET a 503, desactívalo y vuelve a activarlo. ¿Por qué el POST simulado no crea un registro? Propón cómo una colección genérica podría permitir CRUD persistente en la fase 2. Verifica con el [plan de pruebas](../phase-1-testing.md).

Cuando tengas tus resultados, revisaremos juntos el código, observaciones y preguntas antes de pasar a Angular.

## Fase 2 · Angular y colecciones persistentes

### 00005 — Angular Foundation

Lee `apps/frontend/src/main.ts`, `app.component.ts` y `api.service.ts`. Angular usa componentes standalone y el Router para cargar las vistas. Observa cómo `inject(HttpClient)` resuelve una dependencia y cómo `signal`/ `computed` actualizan la vista. Revisa la diferencia entre un observable HTTP y la promesa obtenida mediante `firstValueFrom`.

**Ejercicio:** agrega localmente un indicador que muestre cuántos proyectos están visibles tras aplicar el buscador. ¿En qué caso conviene un `computed` sobre una variable guardada manualmente? Verifica con `pnpm typecheck` y `pnpm dev:frontend`.

### 00006 — Mock Management

Revisa `projects.component.ts`, `workspace.component.ts`, el componente de diálogo y el editor Monaco. La vista utiliza formularios reactivos y se comunica con NestJS mediante servicios. El proxy de desarrollo redirige las peticiones sin mezclar la administración y las rutas de ejecución.

**Ejercicio:** crea dos ambientes y configura el mismo GET con respuestas diferentes. Cambia un código de estado a 503 y comprueba la respuesta desde el probador. Explica cómo un formulario reactivo y el contrato de la API trabajan juntos para validar datos.

### 00007 — Collections and Records

Revisa `prisma/schema.prisma`, `collections.repository.ts` y `collections.service.ts`. Una colección contiene un snapshot inicial y registros genéricos. En la arquitectura .NET sería comparable a un agregado con entidades persistidas y una unidad de trabajo transaccional. Investiga por qué el ID de negocio del registro y la clave primaria de SQLite son distintos.

**Ejercicio:** crea una colección con tres objetos de propiedades diferentes, agrega un cuarto, elimina uno inicial y ejecuta Reset. ¿Qué operaciones deben ser atómicas? ¿Por qué se conserva una copia del estado original? Ejecuta `pnpm test` y revisa los casos de migración, aislamiento y reset.

### 00008 — Stateful Mock Engine

Sigue el flujo de `MockRuntimeController` cuando no existe un mock estático exacto. Observa la resolución de colección/ruta, `CollectionsService` y `queryRecords`. Una misma ruta acepta distintos métodos HTTP, cada uno con semántica propia.

**Ejercicio:** simula un catálogo de tres productos desde Postman, Swagger o el probador de Angular. Usa POST, PATCH, PUT y DELETE, luego prueba filtros y paginación. Explica la diferencia entre reemplazar y actualizar parcialmente un registro. Crea un mock estático que coincida con GET de un producto y predice qué respuesta gana. Revisa los resultados con tu mentor antes de la fase 3.

## Fase 3 · Seguridad y simulación avanzada

### 00009 — Login administrativo opcional
Revisa `auth/admin-auth.ts`. Un guard global de NestJS se parece a un filtro de autorización en ASP.NET Core. Los decoradores identifican explícitamente las rutas públicas; el servidor conserva sesiones opacas con vencimiento y la cookie HttpOnly evita que Angular tenga que guardar un token. El interceptor de Angular distingue un 401 administrativo de uno simulado.
**Ejercicio:** activa el login local, inicia sesión y consulta /api/projects desde otro cliente sin cookie. Cierra sesión y vuelve a probar. ¿Qué diferencia hay entre autenticación y autorización? ¿Por qué no debemos publicar este servidor directamente?

### 00010 — API keys
Estudia `runtime-access.ts` y el nuevo modelo Prisma. La API key se genera aleatoriamente, se muestra una vez y se guarda como digest. Su ámbito es un ambiente, no la sesión administrativa.
**Ejercicio:** crea dos ambientes protegidos, una clave para cada uno y prueba la clave equivocada. Revoca una clave. Explica por qué se valida antes de resolver una colección y por qué nunca se incluye el secreto en una URL.

### 00011 — Reglas de coincidencia
Sigue el flujo desde el controller hasta `matchRule`. Las reglas son condiciones de igualdad explícitas, no código. Se evalúan en orden y existe un fallback.
**Ejercicio:** simula un GET que devuelva 200 normalmente y 404 con el query `mode=missing`. Añade dos reglas coincidentes y determina cuál debería ganar antes de probarlo. ¿Qué ventajas aporta limitar las condiciones a valores escalares?

### 00012 — Simulación de red
Lee `networkOutcome` y la espera asíncrona del controller. Node no bloquea el hilo mediante una espera activa. La latencia es acotada y los errores se simulan con un estado HTTP real.
**Ejercicio:** configura 0%, 100% y después 30% de fallos. Envía varias solicitudes y comprueba los resultados. ¿Por qué los casos deterministas son importantes para las pruebas automatizadas?

### 00013 — Datos generados
Revisa `estimate`, `validateResponse` y `generate`. Cada operador está permitido explícitamente; la estimación de expansión evita crear respuestas gigantes. El template es un dato JSON, no JavaScript.
**Ejercicio:** genera un catálogo de cinco productos con UUID y precios acotados; compara dos respuestas. Prueba el mismo JSON en modo estático. ¿Por qué el límite se calcula antes de persistir una definición? Ejecuta `pnpm test` y revisa las nuevas pruebas con tu mentor.

## Fase 3A · Docker local (00014)

Revisa `Dockerfile`, `compose.yaml` y `docker/nginx.conf`. Docker construye el backend NestJS y el frontend Angular usando las versiones fijadas del workspace. Nginx sirve los archivos compilados y actúa como proxy inverso. Compose conecta los dos servicios y administra un volumen SQLite separado de los archivos de tu repositorio.

**Ejercicio:** ejecuta `docker compose up -d --build`, crea un mock y comprueba la respuesta. Ejecuta `docker compose down` (sin -v) y vuelve a levantarlo. ¿Por qué se conserva el mock aunque el contenedor haya desaparecido? ¿Qué diferencia hay entre el puerto interno 8080 de Nginx y el puerto 4200 del host? ¿Por qué el backend escucha en 0.0.0.0 dentro del contenedor, pero los puertos publicados se restringen a 127.0.0.1? Comprueba los servicios con `docker compose ps` y repasa el [manual](../docker-local.md).

## Fase 3B · Documentación y proyecto de ejemplo (00015)

Explora `guide-content.ts` y el componente Angular de la guía: una fuente tipada con pares EN/ES permite cambiar el idioma manteniendo el mismo contrato HTTP y generar los manuales Markdown sin duplicar contenido. La demo usa un controlador NestJS protegido y una transacción Prisma: todas las inserciones se confirman juntas o ninguna se conserva.

**Ejercicio.** Añade un capítulo bilingüe sobre el ciclo de una solicitud mock. Incluye un ejemplo JSON válido sin modificar el contrato, genera la documentación y comprueba la paridad. Explica por qué no se debe ejecutar HTML o JavaScript introducido por el usuario.

**Verificación:** `pnpm docs:generate && pnpm docs:check && pnpm typecheck && pnpm test`.

**Pregunta de revisión:** ¿qué ocurriría si la creación del proyecto y de sus hijos se hiciera en peticiones independientes y la tercera fallara? ¿Cómo evita una transacción que quede una demo parcial?

## Fase 3B · Navegación estable (00016)

Una aplicación con panel lateral y contenido de distinta longitud puede sufrir saltos si usa `scrollIntoView` sobre un título: el navegador desplaza sus ancestros, incluida la página. En la guía, la combinación de una columna flex, pistas grid acotadas, `min-height: 0` y `overflow: auto` separa los paneles de lectura y navegación. Un efecto de Angular posterior al render lee el capítulo actual y restablece únicamente `scrollTop` del artículo.

**Ejercicio:** compara la posición del buscador al alternar un capítulo corto y otro largo, desplazando antes el panel derecho y la lista de capítulos. Comprueba que solo el desplazamiento del artículo vuelve a cero. Prueba también Atrás y Siguiente.

**Verificación:** `pnpm typecheck && pnpm build`; ejecuta `pnpm --filter @mockforge/frontend exec playwright test tests/guide.spec.ts`.

**Pregunta de revisión:** ¿por qué reiniciar el desplazamiento de un elemento concreto después de cambiar la ruta es más predecible que llamar a `scrollIntoView` desde el evento de clic?

## Fase 4 · Candidato a 1.0

- **00017 — Inspector.** Estudia el evento `finish` de Express: permite observar el estado HTTP final. Ejercicio: habilita captura, invoca un mock con regla y filtra por estado. ¿Por qué limitar la retención y no guardar todas las cabeceras?
- **00018 — Autenticación mock.** Revisa el servicio NestJS y el modelo MockUser. Un JWT firmado permite comprobar integridad, no cifrar datos; la sesión autoriza revocación y rotación. Ejercicio: crea dos usuarios de prueba, uno con el permiso necesario y otro sin él. Compara 401 y 403; renueva el token y prueba el anterior. ¿Por qué un JWT de otro ambiente no sirve?
- **00019 — Portabilidad.** Compara el JSON exportado con los registros de SQLite. Ejercicio: importa una copia con un slug distinto y restaura una colección. ¿Por qué excluir claves, hashes y sesiones? ¿Qué garantiza la transacción si falla la última colección?
- **00020 — OpenAPI.** Importa un documento JSON con una ruta literal y una parametrizada. Identifica la advertencia y consulta el mock importado. ¿Por qué no descargar referencias remotas?
- **00021 — Readiness.** Compara `/health` y `/ready`. Ejercicio: practica la recuperación en un volumen nuevo siguiendo el manual Docker. ¿Qué distingue la vida del proceso de la disponibilidad de la base?
- **00022 — Release.** Revisa la guía bilingüe y las pruebas de aceptación. Ejercicio: ejecuta `pnpm typecheck && pnpm test && pnpm docs:check` y registra resultados. ¿Por qué una versión candidata no equivale a una publicación estable?

Revisión: comparte tus resultados antes de archivar los cambios.

## Fase 5 · Mocks avanzados

- **00023 — Rutas parametrizadas.** Revisa la forma normalizada e índice único de Prisma. Ejercicio: prueba /users/:id y /users/me. ¿Cómo se resuelve una colisión de dos rutas?
- **00024 — Plantillas.** Revisa la evaluación de marcadores de propiedad, sin JavaScript. Ejercicio: reproduce un ID y una consulta en una respuesta y prueba una propiedad ausente. ¿Por qué no se aceptan objetos completos ni encabezados?
- **00025 — Generador visual.** Construye tres campos sintéticos con tipos distintos, aplica el template y compara su resultado con el esquema. ¿Qué diferencia hay entre un generador y un contrato JSON Schema?
- **00026 — Secuencias.** Define 202 → 200 y usa el modo ciclo con llamadas concurrentes. ¿Por qué una operación compare-and-set evita que dos solicitudes consuman el mismo paso intermedio?
- **00027 — Postman.** Importa una colección local JSON con dos ejemplos. ¿Qué información debe omitirse al portar una definición?
- **00028 — Proxy.** Configura un receptor sintético local y lista un origen permitido. Da prioridad a un mock específico. ¿Por qué exigir clave para el fallback y bloquear redirecciones?
- **00029 — Webhooks.** Configura un evento sintético y envíalo a tu receptor autorizado. Compara estado, latencia y cuerpo recibido. ¿Por qué limitar tiempo y concurrencia?

Verificación: pnpm typecheck && pnpm test && pnpm docs:check. Revisa los resultados con el mantenedor antes de cerrar o archivar. Usa solo datos sintéticos.

## Fase 6 · Métricas y automatización

- **00030 — Dashboard.** Estudia el ciclo de vida de Express y los servicios singleton en NestJS. El evento finish permite conocer el estado y la duración reales; agrupar en ventanas limita memoria. Ejercicio: activa métricas, configura una ruta /users/:id, haz tres solicitudes distintas y una que falle. Comprueba los totales y que solo exista una ruta parametrizada en el ranking. ¿Por qué se evita almacenar las rutas concretas? ¿Qué ocurre al limpiar mientras una solicitud demora?
- **00031 — CLI.** Estudia fetch de Node, parseArgs, streams, códigos de salida, cookies de sesión y transacciones Prisma. Ejercicio: exporta una demo, importa una copia, modifica una colección y restaura solo esa copia mediante la CLI. Comprueba cómo cambia el código de salida cuando esperas 404 y recibes 200. ¿Por qué la cookie administrativa nunca viaja a /mock? ¿Qué garantiza el reset transaccional ante un fallo a mitad de camino?

Verificación: pnpm test:cli, pnpm test, pnpm typecheck y pnpm docs:check. Comparte tu solución y razonamiento antes de archivar; utiliza exclusivamente datos sintéticos.

## Fase 7 · Presentación técnica (00032)

Lee la [arquitectura](../architecture.md), sigue una solicitud GET desde Angular o un cliente hasta NestJS y Prisma, y compara los datos persistentes con las observaciones temporales. Identifica dónde se resuelve el ambiente y dónde se valida la clave de acceso.

**Ejercicio:** presenta MockForge en tres minutos: problema, solución, arquitectura, una demostración real y limitaciones. Crea un ambiente sintético, prueba un GET exitoso y otro con error, y demuestra las métricas. Explica por qué unas pruebas automatizadas exitosas no equivalen a una aceptación manual ni a una garantía de seguridad.

**Verificación:** reproduce las [capturas](../presentation.md) en una instancia aislada y revisa qué información se puede publicar.
