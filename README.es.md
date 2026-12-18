<p align="center"><img src="docs/assets/brand.webp" alt="MockForge" width="240"></p>

# MockForge

**Construye APIs mock realistas antes de que el backend real esté disponible.**

[English](README.md) · [Manual de usuario](docs/user-guide/es.md) · [Arquitectura](docs/architecture.md) · [Cómo contribuir](CONTRIBUTING.md)

MockForge es una herramienta autohospedada para desarrolladores y equipos QA. Permite definir respuestas HTTP sintéticas, simular escenarios y probar aplicaciones sin depender de un servicio externo.

![Interfaz real de MockForge con endpoints sintéticos](docs/assets/endpoints.webp)

## Qué puedes hacer

- Organizar proyectos y ambientes aislados.
- Crear endpoints estáticos y parametrizados, reglas, plantillas y secuencias de respuesta.
- Gestionar colecciones CRUD con datos persistentes en SQLite, búsqueda y restauración.
- Generar datos sintéticos y probar latencia y errores HTTP.
- Simular login, refresh, roles y permisos, separados del acceso administrativo y las claves de ejecución.
- Importar/exportar proyectos, importar ejemplos OpenAPI y colecciones Postman.
- Configurar respaldo hacia servicios autorizados y enviar webhooks sintéticos de forma explícita.
- Inspeccionar solicitudes, consultar métricas y automatizar pruebas con la CLI de Node.js.
- Aprender desde la documentación integrada, disponible en español e inglés.

![Panel de tráfico con solicitudes exitosas y fallidas del ambiente de ejemplo](docs/assets/dashboard.webp)

## Instalación con Docker

Requisito: Docker con Compose V2 y contenedores Linux.

```sh
git clone https://github.com/laranet7/mockforge.git
cd mockforge
git checkout main
docker compose up -d --build
docker compose ps
```

Abre <http://127.0.0.1:4200>. La guía está en <http://127.0.0.1:4200/guide> y Swagger en <http://127.0.0.1:4200/docs>.

En **Documentación → Crear proyecto de ejemplo** puedes cargar el ambiente sintético. Copia su URL base, añade `/api/countries` y prueba la respuesta. Si creas manualmente un proyecto `demo-store` y un ambiente `dev`, define un endpoint GET `/api/countries` que devuelva un arreglo JSON de países de ejemplo.

```powershell
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/countries"
docker compose exec -T backend node /app/scripts/mockforge.mjs projects list
```

Utiliza los slugs reales de tu ambiente. SQLite se conserva en un volumen de Docker; no uses `docker compose down -v` si quieres mantener los datos. El despliegue solo está diseñado para uso local.

## Cómo está construido

Angular y Monaco Editor para la interfaz, NestJS y TypeScript sobre Node.js 24 para el backend, Prisma y SQLite para persistencia, Docker Compose para desplegar localmente, Jest/Playwright y GitHub Actions para las validaciones. Las especificaciones de OpenSpec trazan el desarrollo, las decisiones y los criterios de aceptación.

## Documentación y estado

| Tema | Documento |
| --- | --- |
| Uso completo | [Manual en español](docs/user-guide/es.md) · [Manual en inglés](docs/user-guide/en.md) |
| Instalación y respaldos | [Docker local](docs/docker-local.md) |
| Diseño técnico | [Arquitectura y diagramas](docs/architecture.md) |
| Aprendizaje | [Ejercicios en español](docs/learning/README.md) |
| Seguridad | [Política de seguridad](SECURITY.md) |
| Colaboración | [Guía para contribuir](CONTRIBUTING.md) |
| Presentación | [Demostración visual](docs/presentation.md) |
| Avance | [Roadmap](docs/roadmap.md) · [Historial de cambios](CHANGELOG.md) · [Validaciones](docs/release-candidate.md) |

La versión **1.0.0-rc.3** está en `main`. El [PR #10](https://github.com/laranet7/mockforge/pull/10) pasó el pipeline y las pruebas automatizadas de Docker. La aceptación manual en el equipo del mantenedor y la publicación estable son decisiones separadas. No ingreses datos reales, credenciales ni tráfico de clientes; el servidor no está preparado para exponerse a Internet.

## Licencia

El código fuente y la documentación de MockForge se publican bajo la [licencia MIT](LICENSE). Las dependencias y los recursos de terceros conservan sus respectivas licencias.

Proyecto de aprendizaje y portafolio desarrollado por José Lara ([laranet7](https://github.com/laranet7)).
