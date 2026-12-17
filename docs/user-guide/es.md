# Guía de usuario de MockForge

[English](en.md)

<!-- Generated from apps/frontend/src/app/guide-content.ts; edit the source and run pnpm docs:generate. -->

La aplicación incluye esta misma guía en http://127.0.0.1:4200/guide. Dentro de la app, usa **Crear proyecto de ejemplo** para cargar los recursos de ejemplo en un espacio nuevo. Los fragmentos sin conexión usan el proyecto y ambiente manuales descritos a continuación.

- [Primeros pasos](#getting-started)
- [Proyectos y ambientes](#projects-environments)
- [Endpoints estáticos](#static-endpoints)
- [Colecciones y CRUD](#collections)
- [JSON generado](#generated-json)
- [Reglas de coincidencia](#matching-rules)
- [Simulación de red](#network-simulation)
- [Autenticación y claves API](#runtime-access)
- [Inspector de solicitudes](#request-inspector)
- [Autenticación mock](#mock-authentication)
- [Importar y exportar proyectos](#portability)
- [Rutas dinámicas y plantillas](#dynamic-paths)
- [Generador visual y esquema](#visual-generator)
- [Secuencias de respuestas con estado](#response-sequences)
- [Importar colecciones Postman](#postman-import)
- [Proxy de respaldo selectivo](#upstream-proxy)
- [Webhooks simulados](#simulated-webhooks)
- [Panel de tráfico](#traffic-dashboard)
- [Automatización por consola](#command-line)
- [Integración con clientes](#integration)
- [Instalación local y solución de problemas](#local-setup)

<a id="getting-started"></a>
## Primeros pasos

Crea tu primera API mock en minutos.

MockForge simula APIs HTTP mientras el backend real no está disponible. Un proyecto agrupa un producto o sistema; un ambiente aísla sus URL y datos mock. La interfaz de administración usa el puerto 4200; las solicitudes mock van al 3000. No necesitas datos reales de clientes.

1. Abre Proyectos → Nuevo proyecto. Escribe Demo store como nombre y demo-store como identificador (slug); guarda.
2. Selecciona el proyecto → Nuevo ambiente. Escribe Development como nombre y dev como identificador (slug); guarda y abre el ambiente.
3. El espacio de trabajo muestra Endpoints estáticos, Colecciones y Acceso a los mocks. Usa los capítulos siguientes para crear y probar recursos, o selecciona Crear proyecto de ejemplo en la documentación de la aplicación.

> **Ten en cuenta:** Los ejemplos manuales usan demo-store/dev. En la aplicación, tras cargar el proyecto de ejemplo, los comandos de la guía utilizan su URL única real. En el manual Markdown o al usar otro proyecto o ambiente, reemplaza la URL base por la que muestra el espacio de trabajo. La demo ya contiene los recursos de ejemplo: edítalos o pruébalos en lugar de duplicarlos.

**URL base de los mocks**

```text
http://127.0.0.1:3000/mock/demo-store/dev
```

<a id="projects-environments"></a>
## Proyectos y ambientes

Mantén separados los ambientes de desarrollo, QA y sus datos.

Los identificadores (slugs) del proyecto y del ambiente forman parte de cada URL mock. No son los ID de base de datos: usa letras minúsculas, números y guiones simples. Una misma ruta API puede existir en distintos ambientes con respuestas, registros y accesos independientes.

1. Ve a Proyectos, selecciona Demo store y crea un segundo ambiente llamado QA con identificador qa.
2. Abre QA y crea GET /api/countries con estado HTTP 200, respuesta [{"code":"UY","name":"Uruguay"}] y Activo marcado. Guarda.
3. Tras completar el capítulo Endpoints estáticos en Desarrollo (o cargar la demo), prueba la misma ruta en Desarrollo y QA. Cada URL base selecciona su propia respuesta. Copia la URL base de ejecución que muestra cada espacio de trabajo.

**Ejemplo de desarrollo (tras crear el endpoint de países)**

```text
http://127.0.0.1:3000/mock/demo-store/dev/api/countries
```

**Ejemplo de QA (tras crear el ambiente y endpoint QA)**

```text
http://127.0.0.1:3000/mock/demo-store/qa/api/countries
```

> **Ten en cuenta:** La demo integrada solo crea dev. Crea qa tú mismo para este ejercicio. Cambiar un identificador cambia la URL de ejecución; actualiza los clientes. No es posible eliminar proyectos o ambientes con elementos asociados hasta eliminar dichos elementos.

<a id="static-endpoints"></a>
## Endpoints estáticos

Devuelve un JSON fijo, un estado HTTP y cabeceras.

Un mock estático responde a un método HTTP y una ruta exacta. No modifica datos almacenados, ni siquiera con POST o DELETE. Úsalo para catálogos, respuestas fijas y escenarios de error.

1. En un ambiente abierto, selecciona Endpoints estáticos → Nuevo endpoint.
2. Nombre: List countries; Método: GET; Ruta: /api/countries; Estado HTTP: 200; Latencia (ms): 0; Activo: sí.
3. En Respuesta, selecciona JSON estático, pega el arreglo en JSON de respuesta y deja las cabeceras como {}. Guarda.
4. Pulsa Probar → Enviar solicitud o ejecuta el comando cURL. Espera HTTP 200 y el arreglo configurado.

**JSON de respuesta**

```json
[
  {
    "code": "CL",
    "name": "Chile"
  },
  {
    "code": "AR",
    "name": "Argentina"
  }
]
```

**Consultar el catálogo de países**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/countries"
```

> **Ten en cuenta:** Las rutas literales distinguen mayúsculas y no admiten barra final. Los parámetros nombrados se explican en Rutas dinámicas y plantillas. Para una respuesta 204, 205 o 304, usa JSON null. Los endpoints estáticos exactos habilitados tienen prioridad sobre las colecciones.

<a id="collections"></a>
## Colecciones y CRUD

Crea, lista, actualiza y restaura registros persistentes.

Las colecciones almacenan datos JSON genéricos en SQLite. MockForge expone cinco métodos HTTP sin crear una tabla física por colección. Los ID deben ser cadenas seguras para URL o enteros seguros; omite el ID para generarlo.

1. Selecciona Colecciones → Nueva colección. Nombre: Products; Ruta base: /api/products; Activo: sí.
2. Pega los Registros iniciales y guarda. Usa Registros para ver o editar datos, y Probar para ejecutar una solicitud HTTP real.
3. Ejecuta GET y después elige un ejemplo POST para tu terminal; añade un producto; PATCH cambia campos, PUT reemplaza los campos conservando el id y DELETE elimina un registro. GET después de DELETE devuelve 404.

**Registros iniciales**

```json
[
  {
    "id": 1,
    "name": "Demo notebook",
    "price": 90,
    "category": "Tech"
  },
  {
    "id": 2,
    "name": "Demo monitor",
    "price": 40,
    "category": "Tech"
  }
]
```

**Listar y filtrar (HTTP 200)**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/products?page=1&pageSize=10&sort=price&order=desc&filter.category=Tech"
```

**Cuerpo de solicitud POST**

```json
{
  "id": 3,
  "name": "Demo keyboard",
  "price": 25,
  "category": "Tech"
}
```

**Crear (201); Windows PowerShell**

```powershell
Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:3000/mock/demo-store/dev/api/products" -ContentType "application/json" -Body '{"id":3,"name":"Demo keyboard","price":25,"category":"Tech"}'
```

**Crear (201); Bash / macOS / Linux**

```bash
curl -i -X POST -H "Content-Type: application/json" -d '{"id":3,"name":"Demo keyboard","price":25,"category":"Tech"}' "http://127.0.0.1:3000/mock/demo-store/dev/api/products"
```

**Consultar uno (200)**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/products/3"
```

**Actualizar precio (200)**

```powershell
Invoke-RestMethod -Method Patch -Uri "http://127.0.0.1:3000/mock/demo-store/dev/api/products/3" -ContentType "application/json" -Body '{"price":30}'
```

**Actualizar precio (200); Bash**

```bash
curl -i -X PATCH -H "Content-Type: application/json" -d '{"price":30}' "http://127.0.0.1:3000/mock/demo-store/dev/api/products/3"
```

**Reemplazar (200)**

```powershell
Invoke-RestMethod -Method Put -Uri "http://127.0.0.1:3000/mock/demo-store/dev/api/products/3" -ContentType "application/json" -Body '{"name":"Demo keyboard","price":30,"category":"Tech"}'
```

**Reemplazar (200); Bash**

```bash
curl -i -X PUT -H "Content-Type: application/json" -d '{"name":"Demo keyboard","price":30,"category":"Tech"}' "http://127.0.0.1:3000/mock/demo-store/dev/api/products/3"
```

**Eliminar (204)**

```bash
curl.exe -i -X DELETE "http://127.0.0.1:3000/mock/demo-store/dev/api/products/3"
```

> **Ten en cuenta:** Restaurar recupera únicamente los datos iniciales y elimina los registros posteriores; solicita confirmación. Docker down y la reconstrucción normales conservan el volumen SQLite. Límites: 1.000 registros por colección, 16 KiB cada uno; hasta 100 por página.

<a id="generated-json"></a>
## JSON generado

Devuelve datos sintéticos nuevos en cada solicitud.

1. Crea un endpoint estático GET llamado Generate customers, ruta /api/customers, estado 200, activo.
2. Selecciona Respuesta → JSON generado y pega la plantilla. Guarda y prueba dos veces. Los ID y correos sintéticos pueden cambiar entre solicitudes.

**Plantilla JSON generada**

```json
{
  "$generate": "repeat",
  "count": 3,
  "template": {
    "id": {
      "$generate": "uuid"
    },
    "name": {
      "$generate": "name"
    },
    "email": {
      "$generate": "email"
    }
  }
}
```

**Generar clientes**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/customers"
```

**Otros generadores (utilizables como campos)**

```json
{
  "price": {
    "$generate": "integer",
    "min": 10,
    "max": 100
  },
  "active": {
    "$generate": "boolean"
  },
  "type": {
    "$generate": "choice",
    "values": [
      "A",
      "B"
    ]
  },
  "createdAt": {
    "$generate": "timestamp"
  }
}
```

> **Ten en cuenta:** El generador expande únicamente marcadores JSON explícitos; no ejecuta JavaScript. Los correos usan example.invalid. Repeat y choice admiten 1–100 elementos; las plantillas y respuestas expandidas se limitan a 128 KiB.

<a id="matching-rules"></a>
## Reglas de coincidencia

Selecciona una respuesta según la solicitud.

1. Crea GET /api/availability, nombre Check availability, estado 200 y respuesta estática {"available":true}.
2. Abre Reglas de coincidencia, pega el arreglo JSON y guarda. Gana la primera regla que coincide; si ninguna coincide se usa la respuesta predeterminada.

**Arreglo JSON de reglas**

```json
[
  {
    "when": {
      "query": {
        "state": "missing"
      }
    },
    "statusCode": 404,
    "response": {
      "message": "Not found"
    }
  }
]
```

**Respuesta predeterminada (200)**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/availability"
```

**Respuesta coincidente (404)**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/availability?state=missing"
```

**Regla alternativa para un endpoint POST**

```json
[
  {
    "when": {
      "headers": {
        "x-scenario": "error"
      },
      "body": {
        "active": false
      }
    },
    "statusCode": 422,
    "response": {
      "message": "Synthetic validation failure"
    }
  }
]
```

> **Ten en cuenta:** Hasta diez reglas. Deben cumplirse todas las condiciones de la regla. Los valores de consulta y cabeceras comparan cadenas exactas; los nombres de cabeceras no distinguen mayúsculas. El cuerpo admite valores escalares JSON de primer nivel. Usa solo cabeceras x-* no sensibles admitidas; sin regex ni condiciones ejecutables.

<a id="network-simulation"></a>
## Simulación de red

Prueba latencia y fallos de servicio de forma segura.

1. Crea GET /api/slow, nombre Slow service, estado 200, respuesta estática {"ok":true} y retraso de 300 ms.
2. En Simulación de red escribe Variación (ms) de 200, Tasa de error (%) de 0 y Estado de error 503. Guarda y prueba: la respuesta normal demora aproximadamente 300–500 ms más la sobrecarga.
3. Edita, establece Tasa de error (%) en 100, guarda y prueba. Espera HTTP 503 cada vez. Restaura el 0% al terminar.

**Mostrar estado HTTP y tiempo total**

```bash
curl.exe -i -w "\n%{time_total}s\n" "http://127.0.0.1:3000/mock/demo-store/dev/api/slow"
```

> **Ten en cuenta:** El retraso fijo más jitter no puede superar 5 segundos. Usa 503 o 504 para fallos sintéticos. Aplica a endpoints estáticos, incluidas respuestas generadas y coincidentes, no al CRUD de colecciones.

<a id="runtime-access"></a>
## Autenticación y claves API

Separa el acceso administrativo del consumo de mocks.

El login administrativo opcional protege la interfaz de administración y las operaciones /api. Las claves API protegen las rutas /mock de un ambiente; ambos controles son independientes. La aplicación es solo para localhost, no para despliegue público.

1. En Acceso a los mocks, pulsa Nueva clave API, asigna un nombre, créala y copia su valor una sola vez. Guárdala en un lugar local seguro.
2. Activa Exigir clave API. Las solicitudes sin una clave válida devuelven 401. Usa el campo Clave API del probador o envía X-Mock-Api-Key desde tu cliente HTTP.
3. Revoca la clave o desactiva el requisito al terminar. Un ambiente que exige claves y no tiene ninguna rechaza todas las solicitudes mock.

**Usa tu propia clave (reemplaza el marcador localmente)**

```bash
curl.exe -i -H "X-Mock-Api-Key: YOUR_LOCAL_KEY" "http://127.0.0.1:3000/mock/demo-store/dev/api/countries"
```

> **Ten en cuenta:** Nunca guardes claves reales en el repositorio ni las pegues en documentación compartida, URL o logs. La demo no activa claves ni crea credenciales. Para el login administrativo con Docker, consulta Instalación local.

<a id="request-inspector"></a>
## Inspector de solicitudes

Inspecciona solicitudes mock recientes y la respuesta seleccionada.

1. Abre un ambiente y selecciona Inspector de solicitudes. Activa la captura y guarda. Solo para datos sintéticos, activa opcionalmente las vistas previas JSON.
2. Envía una solicitud a un mock existente; vuelve al inspector y pulsa Actualizar. Filtra por método, ruta o estado HTTP exacto; abre Detalles para ver los metadatos.
3. Usa Limpiar historial para eliminar las solicitudes capturadas de este ambiente; desactivar la captura o los cuerpos también limpia el historial.

**Enviar una solicitud de ejemplo**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/countries"
```

> **Ten en cuenta:** Historial solo en memoria: máximo 200 solicitudes por ambiente, 1000 en total y 24 horas. Se elimina al reiniciar. Solo se registran encabezados seleccionados y nombres de parámetros. Se ocultan campos JSON similares a credenciales, pero no se puede detectar todo texto sensible. Nunca se capturan cuerpos de autenticación. Usa solo datos sintéticos.

<a id="mock-authentication"></a>
## Autenticación mock

Prueba login, tokens, roles y cierre de sesión.

Esta funcionalidad simula la autenticación de tu aplicación. Es independiente del login administrativo de MockForge. Si el ambiente exige una clave API, debes enviar X-Mock-Api-Key en cada ruta mock, incluso login y refresh.

1. Abre Autenticación mock en el ambiente. Activa el motor, elige la vigencia del token, pega la política de abajo y guarda. /auth/* queda reservado mientras esté activo.
2. Crea el usuario sintético demo.reader con contraseña synthetic-password, rol reader y permiso products.read. Usa la colección de productos de la demo o crea GET /api/products.
3. Ejecuta el ejemplo PowerShell y prueba la ruta protegida sin token (401), con un usuario sin rol o permiso (403), o tras cerrar sesión (401). Bloquear o eliminar un usuario revoca sus sesiones.

**Rutas protegidas**

```json
[
  {
    "path": "/api/products",
    "roles": [
      "reader"
    ],
    "permissions": [
      "products.read"
    ]
  }
]
```

**Iniciar sesión, consultar ruta protegida, renovar, cerrar sesión**

```powershell
$base = "http://127.0.0.1:3000/mock/demo-store/dev"
$session = Invoke-RestMethod -Method Post -Uri "$base/auth/login" -ContentType "application/json" -Body (@{username="demo.reader";password="synthetic-password"} | ConvertTo-Json)
$headers = @{Authorization="Bearer $($session.accessToken)"}
Invoke-RestMethod -Uri "$base/auth/me" -Headers $headers
Invoke-RestMethod -Uri "$base/api/products" -Headers $headers
$session = Invoke-RestMethod -Method Post -Uri "$base/auth/refresh" -ContentType "application/json" -Body (@{refreshToken=$session.refreshToken} | ConvertTo-Json)
$headers = @{Authorization="Bearer $($session.accessToken)"}
Invoke-RestMethod -Method Post -Uri "$base/auth/logout" -Headers $headers
```

> **Ten en cuenta:** El motor usa JWT de acceso sintéticos firmados y tokens opacos de renovación rotativos. Se aplica el prefijo de ruta más largo; se requiere algún rol de la lista y todos los permisos. Listas vacías solo exigen autenticación. Las sesiones vencen tras 24 horas, se limitan a 1000 en total y se invalidan al reiniciar el servidor. Los hashes de contraseña persisten; las credenciales y JWT no son identidades productivas.

<a id="portability"></a>
## Importar y exportar proyectos

Comparte un proyecto reutilizable o crea mocks desde OpenAPI.

1. Ve a Proyectos y selecciona un proyecto. Abre Importar y exportar y elige Descargar JSON. Incluye registros actuales de colecciones solo si los necesitas; si no, las colecciones importadas parten del snapshot inicial.
2. Elige MockForge JSON, selecciona el archivo, escribe un slug nuevo no utilizado, opcionalmente un nombre nuevo, y pulsa Importar. Comprueba el ambiente nuevo y su URL de ejecución.
3. Para OpenAPI, selecciona OpenAPI 3 JSON, escribe un nombre de proyecto y slug, pega el ejemplo de abajo y pulsa Importar. Abre el nuevo ambiente Development y prueba GET /api/products.

**Ejemplo OpenAPI**

```json
{
  "openapi": "3.0.3",
  "info": {
    "title": "Synthetic products",
    "version": "1.0.0"
  },
  "paths": {
    "/api/products": {
      "get": {
        "responses": {
          "200": {
            "description": "OK",
            "content": {
              "application/json": {
                "example": [
                  {
                    "id": 1,
                    "name": "Demo notebook"
                  }
                ]
              }
            }
          }
        }
      }
    }
  }
}
```

> **Ten en cuenta:** Solo JSON, hasta 240 KiB. Importar nunca sobrescribe proyectos. Se excluyen credenciales administradas, configuración/usuarios de autenticación mock, claves e historial. Revisa los payloads personalizados antes de compartir. OpenAPI 3.0/3.1 importa rutas literales GET/POST/PUT/PATCH/DELETE y ejemplos de respuestas exitosas; se omiten métodos no admitidos, rutas parametrizadas y operaciones referenciadas. No hay acceso externo ni resolución de referencias. Sin ejemplo, la respuesta predeterminada es null.

<a id="dynamic-paths"></a>
## Rutas dinámicas y plantillas

Devuelve respuestas usando valores de una solicitud mock.

1. En un ambiente, abre Endpoints estáticos → Nuevo endpoint. Elige GET, escribe /api/users/:id y selecciona Plantilla de solicitud como modo de respuesta.
2. Pega la plantilla de abajo en JSON de respuesta y guarda. En Probar, reemplaza el parámetro de ejemplo con un ID sintético, agrega ?view=summary y envía.
3. Opcionalmente agrega una regla con when.params.id igual a special para entregar una respuesta específica.

**JSON basado en la solicitud**

```json
{
  "id": {
    "$request": "params.id"
  },
  "view": {
    "$request": "query.view"
  }
}
```

**Solicitud con ID sintético**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/users/42?view=summary"
```

**Respuesta esperada**

```json
{
  "id": "42",
  "view": "summary"
}
```

> **Ten en cuenta:** Un método/ruta exacto activo tiene prioridad, luego la definición parametrizada activa más específica, después las colecciones y finalmente el proxy habilitado explícitamente. Se rechazan rutas de forma equivalente por método/ambiente. Los parámetros aceptan segmentos literales seguros para URL, no barras codificadas ni expresiones regulares arbitrarias. Los marcadores de consulta y ruta leen valores escalares individuales; los de body pueden leer campos anidados de objetos. Valores faltantes o no escalares devuelven null. Se rechazan nombres de campos sensibles. No hay expresiones ejecutables.

<a id="visual-generator"></a>
## Generador visual y esquema

Construye JSON generado y su esquema estructural sin escribir marcadores.

1. Crea GET /api/generated y elige JSON generado como modo de respuesta. Abre Generador visual y esquema.
2. Configura 3 registros. Agrega id con uuid, name con name y price con integer; mínimo 10 y máximo 100. Una cantidad de 0 genera un objeto.
3. Pulsa Vista previa del esquema para revisar su estructura, cópialo opcionalmente y pulsa Aplicar generador. Guarda el endpoint y consúltalo dos veces.

**Plantilla generada**

```json
{
  "$generate": "repeat",
  "count": 3,
  "template": {
    "id": {
      "$generate": "uuid"
    },
    "name": {
      "$generate": "name"
    },
    "price": {
      "$generate": "integer",
      "min": 10,
      "max": 100
    }
  }
}
```

**Generar una muestra nueva**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/generated"
```

> **Ten en cuenta:** Los tipos admitidos son uuid, name, email, integer, boolean, timestamp y choice. Choice recibe un array JSON literal. El constructor entrega JSON generado y un esquema JSON correspondiente; no es un importador genérico de esquemas. Las respuestas siguen sujetas al límite de 128 KiB del servidor.

<a id="response-sequences"></a>
## Secuencias de respuestas con estado

Simula un flujo que avanza a través de distintas respuestas HTTP.

1. Crea GET /api/jobs/:id. Mantén una respuesta JSON predeterminada y selecciona Secuencia de respuestas.
2. Pega los pasos de abajo y selecciona Mantener última respuesta. Guarda, llama tres veces y observa HTTP 202, 200, 200.
3. Usa Restablecer secuencia en la fila del endpoint para volver al primer paso. Elige Repetir en ciclo para repetir la secuencia.

**Pasos de la secuencia (array JSON)**

```json
[
  {
    "statusCode": 202,
    "response": {
      "state": "pending"
    }
  },
  {
    "statusCode": 200,
    "response": {
      "state": "ready"
    }
  }
]
```

**Ejecuta esta solicitud varias veces**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/jobs/1"
```

> **Ten en cuenta:** El avance persiste por endpoint, no por valor de parámetro ni por cliente. Hasta 20 pasos; cada uno puede usar modo static, generated o template. Las reglas coincidentes tienen prioridad; los fallos de red simulados no avanzan la secuencia. Cambiar la secuencia o su comportamiento restablece el índice. Importar un proyecto restaura definiciones, no el avance.

<a id="postman-import"></a>
## Importar colecciones Postman

Reutiliza ejemplos de respuestas guardadas en una colección Postman.

1. Exporta una colección Postman Collection v2.1 JSON. En Proyectos → Importar y exportar, selecciona Postman v2.1 JSON.
2. Indica un nombre de proyecto y slug nuevos (por ejemplo postman-demo), carga o pega el JSON de abajo y elige Importar.
3. Abre su ambiente Development y consulta GET /api/items. Revisa las advertencias de operaciones omitidas o duplicadas.

**Ejemplo Postman**

```json
{
  "info": {
    "name": "Synthetic items",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "List items",
      "request": {
        "method": "GET",
        "url": {
          "raw": "https://example.invalid/api/items",
          "path": [
            "api",
            "items"
          ]
        }
      },
      "response": [
        {
          "name": "Demo example",
          "code": 200,
          "body": "[{\"id\":1,\"name\":\"Demo\"}]"
        }
      ]
    }
  ]
}
```

> **Ten en cuenta:** Solo JSON, máximo 240 KiB. Se admiten carpetas anidadas y rutas literales o con parámetros nombrados. Se utiliza la primera respuesta JSON guardada compatible o null con advertencia si falta. No se ejecutan ni importan scripts, autenticación de solicitudes, hosts de destino, variables de ambiente ni métodos incompatibles.

<a id="upstream-proxy"></a>
## Proxy de respaldo selectivo

Reemplaza algunas rutas localmente y reenvía solicitudes no coincidentes autorizadas.

Para un servicio sintético que controlas, configura MOCKFORGE_OUTBOUND_ORIGINS en el ambiente del backend (.env raíz con Docker). Usa orígenes HTTP(S) exactos, separados por comas y sin rutas. Reinicia o recrea el backend. Una lista vacía desactiva llamadas de red. En Docker, elige un origen accesible desde el contenedor; para un servicio del host en Docker Desktop podría ser host.docker.internal.

**Ejemplo de configuración del operador (reemplaza el puerto por el de tu servicio de pruebas)**

```sh
MOCKFORGE_OUTBOUND_ORIGINS=http://host.docker.internal:8085
```

1. Crea una clave API en Acceso a los mocks, copia su valor localmente y activa Exigir clave API.
2. Abre Herramientas API de salida, selecciona un origen autorizado, activa el respaldo, configura métodos GET y prefijos /api y guarda.
3. Llama una ruta existente en tu destino de pruebas y luego crea un endpoint local activo con igual método/ruta. La próxima solicitud devuelve tu mock.

**Consultar destino de pruebas mediante MockForge (reemplaza clave localmente)**

```bash
curl.exe -i -H "X-Mock-Api-Key: YOUR_LOCAL_KEY" "http://127.0.0.1:3000/mock/demo-store/dev/api/upstream-example"
```

> **Ten en cuenta:** Solo se reenvían métodos y prefijos literales configurados. GET es el punto de partida recomendado; las mutaciones deben seleccionarse explícitamente y pueden cambiar el destino. No se reenvían encabezados de autenticación, cookies, claves API ni redirecciones. Se rechazan campos de consulta/cuerpo parecidos a credenciales; usa solo datos sintéticos. Límite de respuesta JSON 128 KiB, solicitud JSON 64 KiB, espera 5 segundos, ocho operaciones de salida concurrentes globales. Nunca autorices orígenes productivos ni no confiables.

<a id="simulated-webhooks"></a>
## Webhooks simulados

Envía manualmente un evento sintético a un receptor autorizado.

1. Levanta un receptor HTTP de prueba bajo tu control y autoriza su origen exacto como se indica en Proxy de respaldo selectivo.
2. En Herramientas API de salida, escribe un nombre de webhook, origen autorizado, ruta literal de destino /events y el JSON de evento de abajo. Activa y guarda.
3. Pulsa Enviar evento y confirma el destino. Inspecciona el receptor y el estado/latencia del envío en la interfaz. Desactiva el webhook para impedir otros envíos.

**Evento sintético**

```json
{
  "event": "order.created",
  "orderId": "demo-1",
  "status": "created"
}
```

> **Ten en cuenta:** El envío es una acción administrativa explícita. No se proporcionan disparadores automáticos, firmas ni reintentos persistentes. Se aplican la misma lista de permitidos, límite de cinco segundos, revisión de campos de credenciales y tope de concurrencia; solo se informa estado y duración. La configuración de webhooks y destinos de proxy queda excluida de las exportaciones.

<a id="traffic-dashboard"></a>
## Panel de tráfico

Mide solicitudes mock e identifica las rutas más utilizadas.

El panel mide solicitudes completadas que llegan a un ambiente conocido. Es independiente del inspector de solicitudes. Las métricas están desactivadas por defecto y la configuración se guarda en SQLite.

1. Abre el proyecto y ambiente deseados (o la demo sintética), luego Panel de tráfico. Activa las métricas de tráfico.
2. Envía varias solicitudes exitosas y fallidas, luego pulsa Actualizar. Cambia el período a la última hora, seis horas o 24 horas, o selecciona otro ambiente.
3. Revisa totales, tasas de éxito y error (HTTP 2xx/3xx frente a 4xx/5xx), duración promedio en el servidor, gráfico de tráfico, distribución de métodos/estados y ranking de rutas.

**Solicitud exitosa (colección demo)**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/products"
```

**Ruta inexistente (404)**

```bash
curl.exe -i "http://127.0.0.1:3000/mock/demo-store/dev/api/not-configured"
```

> **Ten en cuenta:** Las métricas usan intervalos de cinco minutos, hasta 24 horas incluyendo el intervalo actual parcial, para los 20 ambientes activos más recientes. Se cuentan por separado hasta 25 rutas configuradas por intervalo; el resto se agrupa. El gráfico usa intervalos de 5, 10 o 60 minutos. No se captura URL concreta, ID, cabeceras, cuerpo ni consulta. Reiniciar, limpiar, desactivar o desalojar elimina la memoria correspondiente; los datos mock de SQLite se mantienen. No se cuenta tráfico inválido rechazado antes del despacho ni solicitudes abortadas.

<a id="command-line"></a>
## Automatización por consola

Usa la CLI de Node.js desde una terminal o runner CI aislado.

Con MockForge ejecutándose en Docker o nativo, instala Node.js 24 en la máquina que ejecuta la CLI. Desde la raíz del repositorio clonado, ejecuta node scripts/mockforge.mjs (sin dependencias CLI) o pnpm mockforge. Apunta a http://127.0.0.1:3000 por defecto. Usa MOCKFORGE_URL para elegir otro origen local. No se siguen hosts remotos ni redirecciones.

Si no tienes Node.js en el equipo, la imagen Docker del backend incluye la CLI. Ejecútala dentro del contenedor backend en ejecución; las variables administrativas de Compose se heredan. Las importaciones y exportaciones usan rutas del contenedor, no del equipo.

**CLI dentro de Docker (sin Node.js local)**

```sh
docker compose exec -T backend node /app/scripts/mockforge.mjs projects list
```

**Descubrir comandos y ambientes**

```sh
node scripts/mockforge.mjs --help
node scripts/mockforge.mjs projects list
node scripts/mockforge.mjs environments list demo-store
```

Reemplaza demo-store/dev por los slugs reales de tu proyecto y ambiente (incluido el slug generado de la demo). Con login administrativo activo, define MOCKFORGE_ADMIN_USERNAME y MOCKFORGE_ADMIN_PASSWORD en el entorno del proceso; no pases secretos por argumentos ni los guardes en Git. Las llamadas mock usan MOCKFORGE_API_KEY y, para login sintético, MOCKFORGE_BEARER_TOKEN. La CLI no mezcla esas credenciales.

**Exportar e importar una copia independiente**

```sh
node scripts/mockforge.mjs export demo-store --output project.json --records
node scripts/mockforge.mjs import project.json --slug demo-copy
```

**Importar JSON de Postman u OpenAPI**

```sh
node scripts/mockforge.mjs import collection.json --format postman --slug postman-demo
node scripts/mockforge.mjs import openapi.json --format openapi --slug openapi-demo
```

**Comprobar estado y consultar métricas**

```sh
node scripts/mockforge.mjs test GET /api/products --project demo-store --environment dev --expect-status 200
node scripts/mockforge.mjs test GET /api/not-configured --project demo-store --environment dev --expect-status 404
node scripts/mockforge.mjs metrics demo-store dev --range 6h
```

**Restaurar estado de prueba (borra registros actuales de colecciones)**

```sh
node scripts/mockforge.mjs reset demo-store dev --yes
```

> **Ten en cuenta:** El reinicio es atómico: restaura los datos iniciales de todas las colecciones y reinicia los cursores de secuencias solo del ambiente seleccionado. No modifica definiciones, usuarios, claves API ni métricas. Sin --yes no reinicia nada. Exportar no sobrescribe archivos existentes; importar crea un proyecto nuevo. Entradas de hasta 240 KiB y respuestas de hasta 1 MiB. Usa solo datos sintéticos.

En una instancia CI desechable, después de que la aplicación esté lista y se importen los datos de prueba, ejecuta estos comandos. Código de salida 0 significa que la comprobación pasó; otro código hace fallar el paso. Usa --status-only para no imprimir cuerpos de respuesta (especialmente tokens de login sintético) en logs CI.

**Paso CI de pruebas de humo**

```sh
node scripts/mockforge.mjs reset demo-store dev --yes
node scripts/mockforge.mjs test GET /api/products --project demo-store --environment dev --expect-status 200 --status-only
```

<a id="integration"></a>
## Integración con clientes

Consume mocks desde Angular, Vue, Node, .NET o Java.

Usa la URL base configurable de tu aplicación. Reemplázala por la base mock durante el desarrollo y apunta al backend real cuando esté disponible. Conserva rutas, métodos y contratos JSON. Si el navegador usa otro origen, configura CORS_ORIGINS en el backend (y añádela a environment del servicio backend en compose.yaml con Docker); los clientes nativos no requieren CORS del navegador. Mantén las solicitudes en localhost.

**Angular — HttpClient (inyecta en un servicio)**

```ts
import { inject } from "@angular/core";
import { HttpClient } from "@angular/common/http";
const http = inject(HttpClient);
const products$ = http.get("http://127.0.0.1:3000/mock/demo-store/dev/api/products");
```

**Vue o Node.js — fetch**

```js
const response = await fetch("http://127.0.0.1:3000/mock/demo-store/dev/api/products");
if (!response.ok) throw new Error(String(response.status));
const products = await response.json();
```

**.NET — HttpClient**

```csharp
using var client = new HttpClient();
var json = await client.GetStringAsync("http://127.0.0.1:3000/mock/demo-store/dev/api/products");
```

**Java — HttpClient**

```java
var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:3000/mock/demo-store/dev/api/products")).GET().build();
var response = HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
System.out.println(response.body());
```

> **Ten en cuenta:** Los fragmentos asumen imports de Java 11+ y proveedores HttpClient configurados en el proyecto Angular consumidor. Para ambientes protegidos, añade la cabecera de clave API localmente sin incluirla en el código fuente. La documentación API de MockForge describe las rutas administrativas; las rutas mock se generan con tus definiciones.

<a id="local-setup"></a>
## Instalación local y solución de problemas

Ejecuta con Docker, conserva datos y diagnostica errores comunes.

1. Instala Docker Desktop con contenedores Linux o Docker Engine con Compose V2. Clona el repositorio, cambia a develop para versiones de desarrollo y ejecuta los comandos desde su raíz.
2. Abre http://127.0.0.1:4200. El estado de salud está en http://127.0.0.1:3000/health. No necesitas instalar un servidor de base de datos ni Node.js en el equipo.

**Iniciar y comprobar contenedores**

```sh
docker compose up -d --build
docker compose ps
```

Login opcional: copia .env.example de la raíz a .env y define MOCKFORGE_ADMIN_USERNAME y MOCKFORGE_ADMIN_PASSWORD. Deja la contraseña vacía para desactivar el login; si no, usa entre 12 y 256 caracteres. Recrea los contenedores al modificar la configuración. Una variable de entorno de la terminal puede sobrescribir .env.

**Recrear / revisar logs de arranque**

```sh
docker compose up -d --force-recreate
docker compose logs --tail=100 backend
```

404: comprueba slugs de proyecto/ambiente, ruta exacta, método y Activo. 401: revisa el login para administración o la clave del ambiente para mocks. 409: verifica ruta, slug o ID duplicado. 415: usa application/json en escrituras administrativas. No disponible: revisa salud Docker y que los puertos 3000/4200 estén libres.

> **Ten en cuenta:** docker compose down detiene contenedores pero conserva el volumen SQLite. Nunca uses down -v salvo que quieras borrar los datos. No expongas el servicio a una LAN o internet. Los ejemplos cURL usan curl.exe para Windows PowerShell; en macOS/Linux reemplázalo por curl. Los ejemplos de modificación en PowerShell usan Invoke-RestMethod.
