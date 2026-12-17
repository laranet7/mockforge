# Aprender con MockForge

## Primera práctica · Del requisito a una prueba

Lee la [propuesta](../../openspec/changes/00001-project-foundation/proposal.md) y sus [escenarios](../../openspec/changes/00001-project-foundation/specs/project-foundation/spec.md). Ejecuta los tres comandos del README desde la raíz.

**Ejercicio.** Escribe una prueba en pseudocódigo para GET /health. Indica el estado HTTP esperado, el JSON exacto y qué debería ocurrir si la base de datos está desconectada. Explica por qué esta prueba no demuestra que se puedan guardar datos.

**Pista para quien viene de .NET.** Identifica qué responsabilidad asignarías a un controlador de ASP.NET Core, cuál a un proveedor inyectable de NestJS y qué podría resolverse sin un proveedor. Revisa con tu mentor si la separación aporta algo en este caso.

**Criterio de revisión.** Otra persona debe poder reproducir la prueba y explicar la diferencia entre un proceso activo y un servicio listo para recibir tráfico.

## Ruta propuesta

1. Node.js y TypeScript. Seguir una petición HTTP y observar cómo se propagan los errores asíncronos.
2. NestJS. Implementar módulos, controladores, inyección de dependencias y pruebas con Jest y Supertest.
3. Persistencia. Modelar proyectos, ambientes y respuestas JSONB con Prisma y PostgreSQL.
4. Angular. Configurar un endpoint y contrastar la vista previa con la respuesta real.
5. Datos simulados. Comparar JSON estático, generación mediante plantillas permitidas y CRUD reiniciable.

Cada práctica tendrá una tarea pequeña, una prueba reproducible y una revisión de código. Usa datos ficticios.
