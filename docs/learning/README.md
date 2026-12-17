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
