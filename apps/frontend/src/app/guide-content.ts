// User-facing documentation: paired translations and language-neutral executable examples.
export type Language = 'en' | 'es';
export type Localized = Readonly<Record<Language, string>>;
const t = (en: string, es: string): Localized => ({ en, es });
interface TextBlock { kind: 'text' | 'note'; text: Localized }
interface StepsBlock { kind: 'steps'; items: Localized[] }
interface CodeBlock { kind: 'code'; label: Localized; language: string; code: string }
export type GuideBlock = TextBlock | StepsBlock | CodeBlock;
export interface Chapter { id: string; title: Localized; summary: Localized; blocks: GuideBlock[] }
const text = (en: string, es: string): TextBlock => ({ kind: 'text', text: t(en, es) });
const note = (en: string, es: string): TextBlock => ({ kind: 'note', text: t(en, es) });
const steps = (...items: Localized[]): StepsBlock => ({ kind: 'steps', items });
const code = (en: string, es: string, language: string, value: string): CodeBlock => ({ kind: 'code', label: t(en, es), language, code: value });
const json = (en: string, es: string, value: unknown) => code(en, es, 'JSON', JSON.stringify(value, null, 2));
const base = '__MOCK_BASE__';
const curl = (en: string, es: string, value: string) => code(en, es, value.startsWith('Invoke-RestMethod') ? 'PowerShell' : 'cURL', value);
export const chapters: readonly Chapter[] = [
  {
    id: 'getting-started', title: t('Getting started', 'Primeros pasos'),
    summary: t('Create your first mock API in minutes.', 'Crea tu primera API mock en minutos.'),
    blocks: [
      text('MockForge simulates HTTP APIs while a real backend is unavailable. A project groups a product or system; an environment isolates its mock URLs and data. The management UI runs on port 4200; mock requests go to port 3000. No real customer data is needed.',
        'MockForge simula APIs HTTP mientras el backend real no está disponible. Un proyecto agrupa un producto o sistema; un ambiente aísla sus URL y datos mock. La interfaz de administración usa el puerto 4200; las solicitudes mock van al 3000. No necesitas datos reales de clientes.'),
      steps(
        t('Open Projects → New project. Name it Demo store and set the slug to demo-store; save.', 'Abre Proyectos → Nuevo proyecto. Escribe Demo store como nombre y demo-store como identificador (slug); guarda.'),
        t('Select the project → New environment. Name it Development, use slug dev, then save and open it.', 'Selecciona el proyecto → Nuevo ambiente. Escribe Development como nombre y dev como identificador (slug); guarda y abre el ambiente.'),
        t('The workspace shows Static endpoints, Collections and Runtime access. Use the following chapters to create and test resources; or select Create demo project in the in-app documentation.', 'El espacio de trabajo muestra Endpoints estáticos, Colecciones y Acceso a los mocks. Usa los capítulos siguientes para crear y probar recursos, o selecciona Crear proyecto de ejemplo en la documentación de la aplicación.'),
      ),
      note('Manual examples assume demo-store/dev. In the app, after loading the example project, the guide commands use its actual unique URL. In the Markdown guide, or when using a different project or environment, replace the example base URL with the workspace’s Runtime base URL. The demo already contains the example resources; edit or test them rather than creating duplicates.', 'Los ejemplos manuales usan demo-store/dev. En la aplicación, tras cargar el proyecto de ejemplo, los comandos de la guía utilizan su URL única real. En el manual Markdown o al usar otro proyecto o ambiente, reemplaza la URL base por la que muestra el espacio de trabajo. La demo ya contiene los recursos de ejemplo: edítalos o pruébalos en lugar de duplicarlos.'),
      code('Runtime base URL', 'URL base de los mocks', 'URL', base),
    ],
  },
  {
    id: 'projects-environments', title: t('Projects & environments', 'Proyectos y ambientes'),
    summary: t('Keep development, QA and test data separate.', 'Mantén separados los ambientes de desarrollo, QA y sus datos.'),
    blocks: [
      text('Project and environment slugs form part of each mock URL. Slugs are identifiers, not database IDs: use lowercase letters, numbers and single hyphens. The same API path can exist in different environments with independent responses, records and access settings.', 'Los identificadores (slugs) del proyecto y del ambiente forman parte de cada URL mock. No son los ID de base de datos: usa letras minúsculas, números y guiones simples. Una misma ruta API puede existir en distintos ambientes con respuestas, registros y accesos independientes.'),
      steps(t('Navigate to Projects, select Demo store and create a second environment named QA with identifier qa.', 'Ve a Proyectos, selecciona Demo store y crea un segundo ambiente llamado QA con identificador qa.'),
        t('Open QA and create GET /api/countries with HTTP 200, response [{"code":"UY","name":"Uruguay"}] and Enabled on. Save it.', 'Abre QA y crea GET /api/countries con estado HTTP 200, respuesta [{"code":"UY","name":"Uruguay"}] y Activo marcado. Guarda.'),
        t('After completing the Static endpoints chapter in Development (or loading the demo), test the same path in Development and QA. Each base URL selects its own response. Copy the Runtime base URL shown in each workspace.', 'Tras completar el capítulo Endpoints estáticos en Desarrollo (o cargar la demo), prueba la misma ruta en Desarrollo y QA. Cada URL base selecciona su propia respuesta. Copia la URL base de ejecución que muestra cada espacio de trabajo.')),
      code('Development example (after creating the countries endpoint)', 'Ejemplo de desarrollo (tras crear el endpoint de países)', 'URL', base + '/api/countries'),
      code('QA example (after creating the QA environment and endpoint)', 'Ejemplo de QA (tras crear el ambiente y endpoint QA)', 'URL', '__MOCK_QA_BASE__/api/countries'),
      note('The built-in demo only creates dev. Create qa yourself for this exercise. Renaming a slug changes its runtime URL; change clients accordingly. Nonempty projects and environments cannot be deleted until their children are removed.', 'La demo integrada solo crea dev. Crea qa tú mismo para este ejercicio. Cambiar un identificador cambia la URL de ejecución; actualiza los clientes. No es posible eliminar proyectos o ambientes con elementos asociados hasta eliminar dichos elementos.'),
    ],
  },
  {
    id: 'static-endpoints', title: t('Static endpoints', 'Endpoints estáticos'),
    summary: t('Return a fixed JSON payload, status and headers.', 'Devuelve un JSON fijo, un estado HTTP y cabeceras.'),
    blocks: [
      text('A static mock answers a specific HTTP method and exact path. It does not change stored data, even for POST or DELETE. Use it for catalogs, fixed responses and error scenarios.', 'Un mock estático responde a un método HTTP y una ruta exacta. No modifica datos almacenados, ni siquiera con POST o DELETE. Úsalo para catálogos, respuestas fijas y escenarios de error.'),
      steps(t('In an open environment, select Static endpoints → New endpoint.', 'En un ambiente abierto, selecciona Endpoints estáticos → Nuevo endpoint.'),
        t('Name: List countries; Method: GET; Path: /api/countries; HTTP status: 200; Delay: 0; Enabled: on.', 'Nombre: List countries; Método: GET; Ruta: /api/countries; Estado HTTP: 200; Latencia (ms): 0; Activo: sí.'),
        t('In Response, select Static JSON, paste the array below into Response JSON, and leave response headers as {}. Save.', 'En Respuesta, selecciona JSON estático, pega el arreglo en JSON de respuesta y deja las cabeceras como {}. Guarda.'),
        t('Click Test → Send request, or run the curl command. Expect HTTP 200 and the configured array.', 'Pulsa Probar → Enviar solicitud o ejecuta el comando cURL. Espera HTTP 200 y el arreglo configurado.')),
      json('Response JSON', 'JSON de respuesta', [{ code: 'CL', name: 'Chile' }, { code: 'AR', name: 'Argentina' }]),
      curl('Read the country catalog', 'Consultar el catálogo de países', 'curl.exe -i "' + base + '/api/countries"'),
      note('Literal paths are case-sensitive, without trailing slash. Named parameters are supported as explained in Dynamic paths & request templates. For a 204, 205 or 304 response, set JSON to null. Exact enabled static endpoints take precedence over collection routes.', 'Las rutas literales distinguen mayúsculas y no admiten barra final. Los parámetros nombrados se explican en Rutas dinámicas y plantillas. Para una respuesta 204, 205 o 304, usa JSON null. Los endpoints estáticos exactos habilitados tienen prioridad sobre las colecciones.'),
    ],
  },
  {
    id: 'collections', title: t('Collections & CRUD', 'Colecciones y CRUD'),
    summary: t('Create, list, update and reset persistent records.', 'Crea, lista, actualiza y restaura registros persistentes.'),
    blocks: [
      text('Collections are generic JSON data stored in SQLite. MockForge exposes five HTTP methods without creating a physical database table per collection. IDs must be URL-safe strings or safe integers; omit an ID to generate one.', 'Las colecciones almacenan datos JSON genéricos en SQLite. MockForge expone cinco métodos HTTP sin crear una tabla física por colección. Los ID deben ser cadenas seguras para URL o enteros seguros; omite el ID para generarlo.'),
      steps(t('Select Collections → New collection. Name it Products; Base path: /api/products; Enabled: on.', 'Selecciona Colecciones → Nueva colección. Nombre: Products; Ruta base: /api/products; Activo: sí.'),
        t('Paste Initial records below and save. Use Records to view or edit data, and Test to make an actual HTTP request.', 'Pega los Registros iniciales y guarda. Usa Registros para ver o editar datos, y Probar para ejecutar una solicitud HTTP real.'),
        t('Run GET, then choose one POST example for your shell to add a product; PATCH changes fields, PUT replaces fields while preserving id, and DELETE removes a record. GET after DELETE returns 404.', 'Ejecuta GET y después elige un ejemplo POST para tu terminal; añade un producto; PATCH cambia campos, PUT reemplaza los campos conservando el id y DELETE elimina un registro. GET después de DELETE devuelve 404.')),
      json('Initial records', 'Registros iniciales', [{ id: 1, name: 'Demo notebook', price: 90, category: 'Tech' }, { id: 2, name: 'Demo monitor', price: 40, category: 'Tech' }]),
      curl('List and filter (HTTP 200)', 'Listar y filtrar (HTTP 200)', 'curl.exe -i "' + base + '/api/products?page=1&pageSize=10&sort=price&order=desc&filter.category=Tech"'),
      json('POST request body', 'Cuerpo de solicitud POST', { id: 3, name: 'Demo keyboard', price: 25, category: 'Tech' }),
      curl('Create (201); Windows PowerShell', 'Crear (201); Windows PowerShell', 'Invoke-RestMethod -Method Post -Uri "' + base + '/api/products" -ContentType "application/json" -Body \'{"id":3,"name":"Demo keyboard","price":25,"category":"Tech"}\''),
      curl('Create (201); Bash / macOS / Linux', 'Crear (201); Bash / macOS / Linux', 'curl -i -X POST -H "Content-Type: application/json" -d \'{"id":3,"name":"Demo keyboard","price":25,"category":"Tech"}\' "' + base + '/api/products"'),
      curl('Read one (200)', 'Consultar uno (200)', 'curl.exe -i "' + base + '/api/products/3"'),
      curl('Update price (200)', 'Actualizar precio (200)', 'Invoke-RestMethod -Method Patch -Uri "' + base + '/api/products/3" -ContentType "application/json" -Body \'{"price":30}\''),
      curl('Update price (200); Bash', 'Actualizar precio (200); Bash', 'curl -i -X PATCH -H "Content-Type: application/json" -d \'{"price":30}\' "' + base + '/api/products/3"'),
      curl('Replace (200)', 'Reemplazar (200)', 'Invoke-RestMethod -Method Put -Uri "' + base + '/api/products/3" -ContentType "application/json" -Body \'{"name":"Demo keyboard","price":30,"category":"Tech"}\''),
      curl('Replace (200); Bash', 'Reemplazar (200); Bash', 'curl -i -X PUT -H "Content-Type: application/json" -d \'{"name":"Demo keyboard","price":30,"category":"Tech"}\' "' + base + '/api/products/3"'),
      curl('Delete (204)', 'Eliminar (204)', 'curl.exe -i -X DELETE "' + base + '/api/products/3"'),
      note('Reset restores only the original seed and removes subsequent records; it asks for confirmation. Normal Docker down and rebuild preserve the SQLite volume. Limits: 1,000 records per collection, 16 KiB each; list page size up to 100.', 'Restaurar recupera únicamente los datos iniciales y elimina los registros posteriores; solicita confirmación. Docker down y la reconstrucción normales conservan el volumen SQLite. Límites: 1.000 registros por colección, 16 KiB cada uno; hasta 100 por página.'),
    ],
  },
  {
    id: 'generated-json', title: t('Generated JSON', 'JSON generado'),
    summary: t('Return fresh synthetic fixtures each time.', 'Devuelve datos sintéticos nuevos en cada solicitud.'),
    blocks: [
      steps(t('Create a GET static endpoint named Generate customers, path /api/customers, status 200, enabled.', 'Crea un endpoint estático GET llamado Generate customers, ruta /api/customers, estado 200, activo.'),
        t('Select Response → Generated JSON and paste the template. Save, then test twice. IDs and synthetic emails can change between requests.', 'Selecciona Respuesta → JSON generado y pega la plantilla. Guarda y prueba dos veces. Los ID y correos sintéticos pueden cambiar entre solicitudes.')),
      json('Generated JSON template', 'Plantilla JSON generada', { $generate: 'repeat', count: 3, template: { id: { $generate: 'uuid' }, name: { $generate: 'name' }, email: { $generate: 'email' } } }),
      curl('Generate customers', 'Generar clientes', 'curl.exe -i "' + base + '/api/customers"'),
      json('Other generator objects (usable as fields)', 'Otros generadores (utilizables como campos)', { price: { $generate: 'integer', min: 10, max: 100 }, active: { $generate: 'boolean' }, type: { $generate: 'choice', values: ['A', 'B'] }, createdAt: { $generate: 'timestamp' } }),
      note('The generator expands explicit JSON markers only; it does not execute JavaScript. Emails use example.invalid. Repeat and choice allow 1–100 elements; templates and expanded responses are limited to 128 KiB.', 'El generador expande únicamente marcadores JSON explícitos; no ejecuta JavaScript. Los correos usan example.invalid. Repeat y choice admiten 1–100 elementos; las plantillas y respuestas expandidas se limitan a 128 KiB.'),
    ],
  },
  {
    id: 'matching-rules', title: t('Matching rules', 'Reglas de coincidencia'),
    summary: t('Select a response based on the request.', 'Selecciona una respuesta según la solicitud.'),
    blocks: [
      steps(t('Create GET /api/availability, name Check availability, status 200 and static response {"available":true}.', 'Crea GET /api/availability, nombre Check availability, estado 200 y respuesta estática {"available":true}.'),
        t('Open Matching rules, paste the JSON array below, then save. The first matching rule wins; if none matches, the default response is used.', 'Abre Reglas de coincidencia, pega el arreglo JSON y guarda. Gana la primera regla que coincide; si ninguna coincide se usa la respuesta predeterminada.')),
      json('Rules JSON array', 'Arreglo JSON de reglas', [{ when: { query: { state: 'missing' } }, statusCode: 404, response: { message: 'Not found' } }]),
      curl('Default response (200)', 'Respuesta predeterminada (200)', 'curl.exe -i "' + base + '/api/availability"'),
      curl('Matching response (404)', 'Respuesta coincidente (404)', 'curl.exe -i "' + base + '/api/availability?state=missing"'),
      json('Alternative rule for a POST endpoint', 'Regla alternativa para un endpoint POST', [{ when: { headers: { 'x-scenario': 'error' }, body: { active: false } }, statusCode: 422, response: { message: 'Synthetic validation failure' } }]),
      note('Up to ten rules. Every condition within a rule must match. Query and header values compare exact strings; header names are case-insensitive. Body conditions are top-level JSON scalars. Use only supported non-sensitive x-* headers; no regex or executable conditions.', 'Hasta diez reglas. Deben cumplirse todas las condiciones de la regla. Los valores de consulta y cabeceras comparan cadenas exactas; los nombres de cabeceras no distinguen mayúsculas. El cuerpo admite valores escalares JSON de primer nivel. Usa solo cabeceras x-* no sensibles admitidas; sin regex ni condiciones ejecutables.'),
    ],
  },
  {
    id: 'network-simulation', title: t('Network simulation', 'Simulación de red'),
    summary: t('Test latency and service failures safely.', 'Prueba latencia y fallos de servicio de forma segura.'),
    blocks: [
      steps(t('Create GET /api/slow, name Slow service, status 200, static response {"ok":true}, delay 300 ms.', 'Crea GET /api/slow, nombre Slow service, estado 200, respuesta estática {"ok":true} y retraso de 300 ms.'),
        t('In Network simulation set Jitter to 200 ms, Failure rate to 0%, and Failure status to 503. Save and test: normal responses take approximately 300–500 ms plus overhead.', 'En Simulación de red escribe Variación (ms) de 200, Tasa de error (%) de 0 y Estado de error 503. Guarda y prueba: la respuesta normal demora aproximadamente 300–500 ms más la sobrecarga.'),
        t('Edit, set Failure rate to 100%, save and test. Expect HTTP 503 every time. Restore 0% after the exercise.', 'Edita, establece Tasa de error (%) en 100, guarda y prueba. Espera HTTP 503 cada vez. Restaura el 0% al terminar.')),
      curl('Show HTTP status and total request time', 'Mostrar estado HTTP y tiempo total', 'curl.exe -i -w "\\n%{time_total}s\\n" "' + base + '/api/slow"'),
      note('Fixed delay plus jitter cannot exceed 5 seconds. Use 503 or 504 for synthetic faults. Simulation applies to static endpoints, including generated and matched responses, not collection CRUD.', 'El retraso fijo más jitter no puede superar 5 segundos. Usa 503 o 504 para fallos sintéticos. Aplica a endpoints estáticos, incluidas respuestas generadas y coincidentes, no al CRUD de colecciones.'),
    ],
  },
  {
    id: 'runtime-access', title: t('Authentication & API keys', 'Autenticación y claves API'),
    summary: t('Separate administrator login from runtime access.', 'Separa el acceso administrativo del consumo de mocks.'),
    blocks: [
      text('The optional administrator login protects the management interface and /api operations. Runtime keys protect the /mock routes of one environment; these controls are independent. The application is for localhost only, not public deployment.', 'El login administrativo opcional protege la interfaz de administración y las operaciones /api. Las claves API protegen las rutas /mock de un ambiente; ambos controles son independientes. La aplicación es solo para localhost, no para despliegue público.'),
      steps(t('In Runtime access, click New API key, give it a name, create it and copy the value once. Keep it in a safe local place.', 'En Acceso a los mocks, pulsa Nueva clave API, asigna un nombre, créala y copia su valor una sola vez. Guárdala en un lugar local seguro.'),
        t('Enable Require API key. Requests without a valid key return 401. Use the request tester’s API key field or send X-Mock-Api-Key in your HTTP client.', 'Activa Exigir clave API. Las solicitudes sin una clave válida devuelven 401. Usa el campo Clave API del probador o envía X-Mock-Api-Key desde tu cliente HTTP.'),
        t('Revoke the key or disable the requirement when you are done. A required environment without keys rejects all runtime requests.', 'Revoca la clave o desactiva el requisito al terminar. Un ambiente que exige claves y no tiene ninguna rechaza todas las solicitudes mock.')),
      curl('Use your own key (replace placeholder locally)', 'Usa tu propia clave (reemplaza el marcador localmente)', 'curl.exe -i -H "X-Mock-Api-Key: YOUR_LOCAL_KEY" "' + base + '/api/countries"'),
      note('Never commit or paste actual keys into shared documentation, URLs or logs. The demo does not enable keys or create any credentials. For Docker admin login, see Local setup.', 'Nunca guardes claves reales en el repositorio ni las pegues en documentación compartida, URL o logs. La demo no activa claves ni crea credenciales. Para el login administrativo con Docker, consulta Instalación local.'),
    ],
  },
  {
    id: 'request-inspector', title: t('Request inspector', 'Inspector de solicitudes'),
    summary: t('Inspect recent mock traffic and response selection.', 'Inspecciona solicitudes mock recientes y la respuesta seleccionada.'),
    blocks: [
      steps(t('Open an environment and select Request inspector. Enable capture and save. For synthetic payloads only, optionally enable JSON previews.', 'Abre un ambiente y selecciona Inspector de solicitudes. Activa la captura y guarda. Solo para datos sintéticos, activa opcionalmente las vistas previas JSON.'),
        t('Send a request to an existing mock; then return to the inspector and press Refresh. Filter by method, path or exact HTTP status; expand Details to see the recorded metadata.', 'Envía una solicitud a un mock existente; vuelve al inspector y pulsa Actualizar. Filtra por método, ruta o estado HTTP exacto; abre Detalles para ver los metadatos.'),
        t('Use Clear history to remove captured rows for this environment; disabling capture or body previews also clears history.', 'Usa Limpiar historial para eliminar las solicitudes capturadas de este ambiente; desactivar la captura o los cuerpos también limpia el historial.')),
      curl('Send a sample request', 'Enviar una solicitud de ejemplo', 'curl.exe -i "' + base + '/api/countries"'),
      note('Memory-only history: at most 200 requests per environment, 1000 globally, 24 hours. Restart clears it. Only selected headers and query names are recorded. Credential-like JSON fields are redacted, but arbitrary sensitive text cannot be reliably detected. Authentication bodies are never captured. Use synthetic data only.', 'Historial solo en memoria: máximo 200 solicitudes por ambiente, 1000 en total y 24 horas. Se elimina al reiniciar. Solo se registran encabezados seleccionados y nombres de parámetros. Se ocultan campos JSON similares a credenciales, pero no se puede detectar todo texto sensible. Nunca se capturan cuerpos de autenticación. Usa solo datos sintéticos.'),
    ],
  },
  {
    id: 'mock-authentication', title: t('Mock authentication', 'Autenticación mock'),
    summary: t('Exercise login, tokens, role checks and logout.', 'Prueba login, tokens, roles y cierre de sesión.'),
    blocks: [
      text('This feature simulates the authentication of your application. It is independent of the MockForge administrator login. If the environment requires an API key, clients must still send X-Mock-Api-Key on every mock route, including login and refresh.', 'Esta funcionalidad simula la autenticación de tu aplicación. Es independiente del login administrativo de MockForge. Si el ambiente exige una clave API, debes enviar X-Mock-Api-Key en cada ruta mock, incluso login y refresh.'),
      steps(t('Open Mock authentication in your environment. Enable the engine, choose a token lifetime, paste the policy below and save. /auth/* is reserved while enabled.', 'Abre Autenticación mock en el ambiente. Activa el motor, elige la vigencia del token, pega la política de abajo y guarda. /auth/* queda reservado mientras esté activo.'),
        t('Create the synthetic user demo.reader with password synthetic-password, role reader and permission products.read. Use a product collection from the demo or create GET /api/products.', 'Crea el usuario sintético demo.reader con contraseña synthetic-password, rol reader y permiso products.read. Usa la colección de productos de la demo o crea GET /api/products.'),
        t('Run the PowerShell example, then try the protected route without a token (401), with a user missing the role or permission (403), or after logout (401). Blocking or deleting a user revokes their sessions.', 'Ejecuta el ejemplo PowerShell y prueba la ruta protegida sin token (401), con un usuario sin rol o permiso (403), o tras cerrar sesión (401). Bloquear o eliminar un usuario revoca sus sesiones.')),
      json('Protected paths', 'Rutas protegidas', [{path:'/api/products',roles:['reader'],permissions:['products.read']}]),
      code('Login, call a protected API, refresh, logout', 'Iniciar sesión, consultar ruta protegida, renovar, cerrar sesión', 'PowerShell',
        '$base = "' + base + '"\n$session = Invoke-RestMethod -Method Post -Uri "$base/auth/login" -ContentType "application/json" -Body (@{username="demo.reader";password="synthetic-password"} | ConvertTo-Json)\n$headers = @{Authorization="Bearer $($session.accessToken)"}\nInvoke-RestMethod -Uri "$base/auth/me" -Headers $headers\nInvoke-RestMethod -Uri "$base/api/products" -Headers $headers\n$session = Invoke-RestMethod -Method Post -Uri "$base/auth/refresh" -ContentType "application/json" -Body (@{refreshToken=$session.refreshToken} | ConvertTo-Json)\n$headers = @{Authorization="Bearer $($session.accessToken)"}\nInvoke-RestMethod -Method Post -Uri "$base/auth/logout" -Headers $headers'),
      note('The engine uses signed synthetic JWT access tokens and rotating opaque refresh tokens. The longest policy path prefix wins; any listed role and all listed permissions are required. Empty lists require only authentication. Sessions expire after 24 hours, are limited to 1000 globally, and are invalidated on server restart. Password hashes persist; credentials and JWTs are not production identities.', 'El motor usa JWT de acceso sintéticos firmados y tokens opacos de renovación rotativos. Se aplica el prefijo de ruta más largo; se requiere algún rol de la lista y todos los permisos. Listas vacías solo exigen autenticación. Las sesiones vencen tras 24 horas, se limitan a 1000 en total y se invalidan al reiniciar el servidor. Los hashes de contraseña persisten; las credenciales y JWT no son identidades productivas.'),
    ],
  },
  {
    id: 'portability', title: t('Project import & export', 'Importar y exportar proyectos'),
    summary: t('Share a reusable project or create mocks from OpenAPI.', 'Comparte un proyecto reutilizable o crea mocks desde OpenAPI.'),
    blocks: [
      steps(t('Go to Projects and select a project. Open Import and export and choose Download JSON. Include current collection records only if you need them; otherwise imported collections start from their initial snapshot.', 'Ve a Proyectos y selecciona un proyecto. Abre Importar y exportar y elige Descargar JSON. Incluye registros actuales de colecciones solo si los necesitas; si no, las colecciones importadas parten del snapshot inicial.'),
        t('Choose MockForge JSON, select the file, enter a new unused slug, optionally a new name, and click Import. Verify the new environment and its runtime URL.', 'Elige MockForge JSON, selecciona el archivo, escribe un slug nuevo no utilizado, opcionalmente un nombre nuevo, y pulsa Importar. Comprueba el ambiente nuevo y su URL de ejecución.'),
        t('For OpenAPI, select OpenAPI 3 JSON, enter a project name and slug, paste the example below and click Import. Open the new Development environment and test GET /api/products.', 'Para OpenAPI, selecciona OpenAPI 3 JSON, escribe un nombre de proyecto y slug, pega el ejemplo de abajo y pulsa Importar. Abre el nuevo ambiente Development y prueba GET /api/products.')),
      json('OpenAPI sample', 'Ejemplo OpenAPI', {openapi:'3.0.3',info:{title:'Synthetic products',version:'1.0.0'},paths:{'/api/products':{get:{responses:{'200':{description:'OK',content:{'application/json':{example:[{id:1,name:'Demo notebook'}]}}}}}}}}),
      note('JSON only, up to 240 KiB. Import never overwrites a project. Managed credentials, mock auth settings/users, keys and inspector history are excluded. Review custom payloads before sharing. OpenAPI 3.0/3.1 imports supported literal GET/POST/PUT/PATCH/DELETE paths and successful response examples; unsupported methods, parameterized paths and referenced operations are skipped. No external access or reference resolution. Without an example the generated default is null.', 'Solo JSON, hasta 240 KiB. Importar nunca sobrescribe proyectos. Se excluyen credenciales administradas, configuración/usuarios de autenticación mock, claves e historial. Revisa los payloads personalizados antes de compartir. OpenAPI 3.0/3.1 importa rutas literales GET/POST/PUT/PATCH/DELETE y ejemplos de respuestas exitosas; se omiten métodos no admitidos, rutas parametrizadas y operaciones referenciadas. No hay acceso externo ni resolución de referencias. Sin ejemplo, la respuesta predeterminada es null.'),
    ],
  },
  {
    id: 'dynamic-paths', title: t('Dynamic paths & request templates','Rutas dinámicas y plantillas'),
    summary: t('Return responses using values from a mock request.','Devuelve respuestas usando valores de una solicitud mock.'),
    blocks: [
      steps(t('In an environment, open Static endpoints → New endpoint. Choose GET, enter /api/users/:id and select Request template as response mode.','En un ambiente, abre Endpoints estáticos → Nuevo endpoint. Elige GET, escribe /api/users/:id y selecciona Plantilla de solicitud como modo de respuesta.'),
        t('Paste the template below into Response JSON and save. In Test, replace the example parameter with a synthetic ID, add ?view=summary and send.','Pega la plantilla de abajo en JSON de respuesta y guarda. En Probar, reemplaza el parámetro de ejemplo con un ID sintético, agrega ?view=summary y envía.'),
        t('Optionally add a matching rule with when.params.id set to special to supply a specific response.','Opcionalmente agrega una regla con when.params.id igual a special para entregar una respuesta específica.')),
      json('Request-based JSON','JSON basado en la solicitud',{id:{$request:'params.id'},view:{$request:'query.view'}}),
      curl('Request with a synthetic ID','Solicitud con ID sintético','curl.exe -i "'+base+'/api/users/42?view=summary"'),
      json('Expected response','Respuesta esperada',{id:'42',view:'summary'}),
      note('An active exact method/path wins, then the most specific active parameterized definition, then collections, then explicitly enabled upstream fallback. Equivalent path shapes are rejected per method/environment. Parameters accept URL-safe literal segments, not encoded slashes or arbitrary regex. Query and path markers read single scalar values; body markers can read nested object fields. Missing or non-scalar values return null. Sensitive field names are rejected. No executable expressions.','Un método/ruta exacto activo tiene prioridad, luego la definición parametrizada activa más específica, después las colecciones y finalmente el proxy habilitado explícitamente. Se rechazan rutas de forma equivalente por método/ambiente. Los parámetros aceptan segmentos literales seguros para URL, no barras codificadas ni expresiones regulares arbitrarias. Los marcadores de consulta y ruta leen valores escalares individuales; los de body pueden leer campos anidados de objetos. Valores faltantes o no escalares devuelven null. Se rechazan nombres de campos sensibles. No hay expresiones ejecutables.'),
    ],
  },
  {
    id: 'visual-generator',title:t('Visual generator & schema','Generador visual y esquema'),
    summary:t('Build generated JSON and its structural JSON Schema without writing marker objects.','Construye JSON generado y su esquema estructural sin escribir marcadores.'),
    blocks:[
      steps(t('Create GET /api/generated and choose Generated JSON as response mode. Expand Visual generator and schema.','Crea GET /api/generated y elige JSON generado como modo de respuesta. Abre Generador visual y esquema.'),
        t('Set the number of records to 3. Add id with uuid, name with name, and price with integer; set min 10 and max 100. A record count of 0 produces one object.','Configura 3 registros. Agrega id con uuid, name con name y price con integer; mínimo 10 y máximo 100. Una cantidad de 0 genera un objeto.'),
        t('Click Preview schema to inspect the structural schema, optionally copy it, then click Apply generator. Save the endpoint and request it twice.','Pulsa Vista previa del esquema para revisar su estructura, cópialo opcionalmente y pulsa Aplicar generador. Guarda el endpoint y consúltalo dos veces.')),
      json('Generated template','Plantilla generada',{$generate:'repeat',count:3,template:{id:{$generate:'uuid'},name:{$generate:'name'},price:{$generate:'integer',min:10,max:100}}}),
      curl('Generate a fresh sample','Generar una muestra nueva','curl.exe -i "'+base+'/api/generated"'),
      note('Supported field generators are uuid, name, email, integer, boolean, timestamp and choice. Choice takes a literal JSON array. The builder outputs the existing generated JSON format and matching JSON Schema; it is not a general-purpose schema importer. Generated responses still obey the 128 KiB server limit.','Los tipos admitidos son uuid, name, email, integer, boolean, timestamp y choice. Choice recibe un array JSON literal. El constructor entrega JSON generado y un esquema JSON correspondiente; no es un importador genérico de esquemas. Las respuestas siguen sujetas al límite de 128 KiB del servidor.'),
    ],
  },
  {
    id:'response-sequences',title:t('Stateful response sequences','Secuencias de respuestas con estado'),
    summary:t('Simulate a workflow progressing through HTTP responses.','Simula un flujo que avanza a través de distintas respuestas HTTP.'),
    blocks:[
      steps(t('Create GET /api/jobs/:id. Keep the default response as JSON and select Response sequence.','Crea GET /api/jobs/:id. Mantén una respuesta JSON predeterminada y selecciona Secuencia de respuestas.'),
        t('Paste the steps below and select Hold last response. Save, call the route three times and observe HTTP 202, 200, 200.','Pega los pasos de abajo y selecciona Mantener última respuesta. Guarda, llama tres veces y observa HTTP 202, 200, 200.'),
        t('Use Reset sequence on the endpoint row to start from step one again. Choose Cycle responses to repeat the sequence instead.','Usa Restablecer secuencia en la fila del endpoint para volver al primer paso. Elige Repetir en ciclo para repetir la secuencia.')),
      json('Sequence steps (JSON array)','Pasos de la secuencia (array JSON)',[{statusCode:202,response:{state:'pending'}},{statusCode:200,response:{state:'ready'}}]),
      curl('Run this request repeatedly','Ejecuta esta solicitud varias veces','curl.exe -i "'+base+'/api/jobs/1"'),
      note('Sequence progress is persisted per endpoint, not per parameter value or caller. Up to 20 steps; each can use static, generated or template mode. Matching rules override sequences; simulated network failures do not advance them. Changing the sequence or its behavior resets the index. Importing a project restores definitions, not progress.','El avance persiste por endpoint, no por valor de parámetro ni por cliente. Hasta 20 pasos; cada uno puede usar modo static, generated o template. Las reglas coincidentes tienen prioridad; los fallos de red simulados no avanzan la secuencia. Cambiar la secuencia o su comportamiento restablece el índice. Importar un proyecto restaura definiciones, no el avance.'),
    ],
  },
  {
    id:'postman-import',title:t('Postman collection import','Importar colecciones Postman'),
    summary:t('Reuse saved HTTP response examples from a Postman collection.','Reutiliza ejemplos de respuestas guardadas en una colección Postman.'),
    blocks:[
      steps(t('Export a collection as Postman Collection v2.1 JSON. In Projects → Import and export, select Postman v2.1 JSON.','Exporta una colección Postman Collection v2.1 JSON. En Proyectos → Importar y exportar, selecciona Postman v2.1 JSON.'),
        t('Enter a new project name and unused slug (for example postman-demo), then upload or paste the JSON below and choose Import.','Indica un nombre de proyecto y slug nuevos (por ejemplo postman-demo), carga o pega el JSON de abajo y elige Importar.'),
        t('Open its Development environment and call GET /api/items. Review import warnings for skipped or duplicate operations.','Abre su ambiente Development y consulta GET /api/items. Revisa las advertencias de operaciones omitidas o duplicadas.')),
      json('Postman sample','Ejemplo Postman',{info:{name:'Synthetic items',schema:'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'},item:[{name:'List items',request:{method:'GET',url:{raw:'https://example.invalid/api/items',path:['api','items']}},response:[{name:'Demo example',code:200,body:'[{"id":1,"name":"Demo"}]'}]}]}),
      note('JSON only, maximum 240 KiB. Nested folders are supported; literal and named parameter paths are imported. The first supported saved JSON response is used or null with a warning if missing. Scripts, request authentication, upstream hosts, environment variables and unsupported methods are not executed or imported.','Solo JSON, máximo 240 KiB. Se admiten carpetas anidadas y rutas literales o con parámetros nombrados. Se utiliza la primera respuesta JSON guardada compatible o null con advertencia si falta. No se ejecutan ni importan scripts, autenticación de solicitudes, hosts de destino, variables de ambiente ni métodos incompatibles.'),
    ],
  },
  {
    id:'upstream-proxy',title:t('Selective upstream fallback','Proxy de respaldo selectivo'),
    summary:t('Override selected routes locally; forward approved unmatched requests.','Reemplaza algunas rutas localmente y reenvía solicitudes no coincidentes autorizadas.'),
    blocks:[
      text('For a synthetic service you control, set MOCKFORGE_OUTBOUND_ORIGINS in the backend environment (root .env with Docker). Use exact HTTP(S) origins, comma-separated, without paths. Restart or recreate the backend. An empty list disables network calls. In Docker, choose an origin reachable from the container; for a host service on Docker Desktop this could be host.docker.internal.','Para un servicio sintético que controlas, configura MOCKFORGE_OUTBOUND_ORIGINS en el ambiente del backend (.env raíz con Docker). Usa orígenes HTTP(S) exactos, separados por comas y sin rutas. Reinicia o recrea el backend. Una lista vacía desactiva llamadas de red. En Docker, elige un origen accesible desde el contenedor; para un servicio del host en Docker Desktop podría ser host.docker.internal.'),
      code('Example operator configuration (replace port with your test service)','Ejemplo de configuración del operador (reemplaza el puerto por el de tu servicio de pruebas)','Shell','MOCKFORGE_OUTBOUND_ORIGINS=http://host.docker.internal:8085'),
      steps(t('Create an API key in Runtime access, copy its value locally, and enable Require API key.','Crea una clave API en Acceso a los mocks, copia su valor localmente y activa Exigir clave API.'),
        t('Open Outbound API tools, select an allowed origin, enable fallback, set methods GET and prefixes /api, then Save.','Abre Herramientas API de salida, selecciona un origen autorizado, activa el respaldo, configura métodos GET y prefijos /api y guarda.'),
        t('Call a path provided by your test upstream, then create an active local endpoint for the same method/path. The next request returns your mock instead.','Llama una ruta existente en tu destino de pruebas y luego crea un endpoint local activo con igual método/ruta. La próxima solicitud devuelve tu mock.')),
      curl('Call a test upstream through MockForge (replace key locally)','Consultar destino de pruebas mediante MockForge (reemplaza clave localmente)','curl.exe -i -H "X-Mock-Api-Key: YOUR_LOCAL_KEY" "'+base+'/api/upstream-example"'),
      note('Only the configured methods and literal path prefixes are forwarded. GET is the recommended starting point; mutations must be explicitly selected and may change the upstream. No auth headers, cookies, API keys or redirects forwarded. Common credential-like query/body fields are rejected; use synthetic data only. JSON response limit 128 KiB, request JSON 64 KiB, timeout 5 seconds, eight concurrent outbound operations globally. Never allowlist production or untrusted origins.','Solo se reenvían métodos y prefijos literales configurados. GET es el punto de partida recomendado; las mutaciones deben seleccionarse explícitamente y pueden cambiar el destino. No se reenvían encabezados de autenticación, cookies, claves API ni redirecciones. Se rechazan campos de consulta/cuerpo parecidos a credenciales; usa solo datos sintéticos. Límite de respuesta JSON 128 KiB, solicitud JSON 64 KiB, espera 5 segundos, ocho operaciones de salida concurrentes globales. Nunca autorices orígenes productivos ni no confiables.'),
    ],
  },
  {
    id:'simulated-webhooks',title:t('Simulated webhooks','Webhooks simulados'),
    summary:t('Manually deliver a synthetic event to an approved receiver.','Envía manualmente un evento sintético a un receptor autorizado.'),
    blocks:[
      steps(t('Start a test HTTP receiver you control and allowlist its exact origin as described in Selective upstream fallback.','Levanta un receptor HTTP de prueba bajo tu control y autoriza su origen exacto como se indica en Proxy de respaldo selectivo.'),
        t('In Outbound API tools, enter a webhook name, allowed origin, literal destination path /events and the event JSON below. Enable and save.','En Herramientas API de salida, escribe un nombre de webhook, origen autorizado, ruta literal de destino /events y el JSON de evento de abajo. Activa y guarda.'),
        t('Click Send event and confirm the destination. Inspect the receiver and delivery status/latency in the UI. Disable the webhook to prevent further delivery.','Pulsa Enviar evento y confirma el destino. Inspecciona el receptor y el estado/latencia del envío en la interfaz. Desactiva el webhook para impedir otros envíos.')),
      json('Synthetic event','Evento sintético',{event:'order.created',orderId:'demo-1',status:'created'}),
      note('Delivery is an explicit management action. No automatic triggers, signing or persistent delivery retries are provided. The same allowlist, five-second timeout, credential-field checks and concurrency cap apply; only status and duration are reported. Webhook settings and proxy destinations are excluded from project exports.','El envío es una acción administrativa explícita. No se proporcionan disparadores automáticos, firmas ni reintentos persistentes. Se aplican la misma lista de permitidos, límite de cinco segundos, revisión de campos de credenciales y tope de concurrencia; solo se informa estado y duración. La configuración de webhooks y destinos de proxy queda excluida de las exportaciones.'),
    ],
  },
  {
    id: 'traffic-dashboard', title: t('Traffic dashboard', 'Panel de tráfico'),
    summary: t('Measure mock traffic and find frequently used routes.', 'Mide solicitudes mock e identifica las rutas más utilizadas.'),
    blocks: [
      text('The dashboard measures completed requests that reach a known environment. It is independent from the request inspector. Metrics are disabled by default and the opt-in setting is saved in SQLite.', 'El panel mide solicitudes completadas que llegan a un ambiente conocido. Es independiente del inspector de solicitudes. Las métricas están desactivadas por defecto y la configuración se guarda en SQLite.'),
      steps(t('Open the desired project and environment (or the synthetic demo), then Traffic dashboard. Enable traffic metrics.', 'Abre el proyecto y ambiente deseados (o la demo sintética), luego Panel de tráfico. Activa las métricas de tráfico.'),
        t('Send several successful and failing requests, then select Refresh. Change the time range to the last hour, six hours or 24 hours, or select another environment.', 'Envía varias solicitudes exitosas y fallidas, luego pulsa Actualizar. Cambia el período a la última hora, seis horas o 24 horas, o selecciona otro ambiente.'),
        t('Review request totals, success and failure rates (HTTP 2xx/3xx vs 4xx/5xx), average server duration, traffic chart, method/status distributions and route ranking.', 'Revisa totales, tasas de éxito y error (HTTP 2xx/3xx frente a 4xx/5xx), duración promedio en el servidor, gráfico de tráfico, distribución de métodos/estados y ranking de rutas.')),
      curl('Successful request (demo collection)', 'Solicitud exitosa (colección demo)', 'curl.exe -i "' + base + '/api/products"'),
      curl('Missing route (404)', 'Ruta inexistente (404)', 'curl.exe -i "' + base + '/api/not-configured"'),
      note('Metrics use five-minute buckets, up to 24 hours including the current partial bucket, for the 20 most recently active environments. Up to 25 configured route labels per bucket are counted separately; overflow is grouped. Chart intervals are 5, 10 or 60 minutes. No raw URL, IDs, headers, body or query data is captured. Restart, clearing, disabling or eviction discards the corresponding memory; SQLite mock data stays intact. Invalid traffic rejected before runtime dispatch and aborted requests are not counted.', 'Las métricas usan intervalos de cinco minutos, hasta 24 horas incluyendo el intervalo actual parcial, para los 20 ambientes activos más recientes. Se cuentan por separado hasta 25 rutas configuradas por intervalo; el resto se agrupa. El gráfico usa intervalos de 5, 10 o 60 minutos. No se captura URL concreta, ID, cabeceras, cuerpo ni consulta. Reiniciar, limpiar, desactivar o desalojar elimina la memoria correspondiente; los datos mock de SQLite se mantienen. No se cuenta tráfico inválido rechazado antes del despacho ni solicitudes abortadas.'),
    ],
  },
  {
    id: 'command-line', title: t('Command-line automation', 'Automatización por consola'),
    summary: t('Use the Node.js CLI from a terminal or isolated CI runner.', 'Usa la CLI de Node.js desde una terminal o runner CI aislado.'),
    blocks: [
      text('With MockForge running in Docker or natively, install Node.js 24 on the machine running the CLI. From the cloned repository root, run node scripts/mockforge.mjs (no CLI dependencies) or pnpm mockforge. It targets http://127.0.0.1:3000 by default. Use MOCKFORGE_URL to select another loopback origin. Remote hosts and redirected requests are not followed.', 'Con MockForge ejecutándose en Docker o nativo, instala Node.js 24 en la máquina que ejecuta la CLI. Desde la raíz del repositorio clonado, ejecuta node scripts/mockforge.mjs (sin dependencias CLI) o pnpm mockforge. Apunta a http://127.0.0.1:3000 por defecto. Usa MOCKFORGE_URL para elegir otro origen local. No se siguen hosts remotos ni redirecciones.'),
      text('If Node.js is not installed on your host, the backend Docker image includes the CLI. Execute it inside the running backend container; Compose-provided admin environment variables are inherited. File imports and exports then use container paths, not host paths.', 'Si no tienes Node.js en el equipo, la imagen Docker del backend incluye la CLI. Ejecútala dentro del contenedor backend en ejecución; las variables administrativas de Compose se heredan. Las importaciones y exportaciones usan rutas del contenedor, no del equipo.'),
      code('CLI inside Docker (no host Node.js)', 'CLI dentro de Docker (sin Node.js local)', 'Shell', 'docker compose exec -T backend node /app/scripts/mockforge.mjs projects list'),
      code('Discover commands and namespaces', 'Descubrir comandos y ambientes', 'Shell', 'node scripts/mockforge.mjs --help\nnode scripts/mockforge.mjs projects list\nnode scripts/mockforge.mjs environments list demo-store'),
      text('Replace demo-store/dev with your actual project/environment slugs (including the generated demo slug). With admin login enabled, set MOCKFORGE_ADMIN_USERNAME and MOCKFORGE_ADMIN_PASSWORD in the process environment; do not pass secrets in arguments or commit them. Runtime calls instead use MOCKFORGE_API_KEY and, for synthetic login, MOCKFORGE_BEARER_TOKEN. The CLI never mixes those credentials.', 'Reemplaza demo-store/dev por los slugs reales de tu proyecto y ambiente (incluido el slug generado de la demo). Con login administrativo activo, define MOCKFORGE_ADMIN_USERNAME y MOCKFORGE_ADMIN_PASSWORD en el entorno del proceso; no pases secretos por argumentos ni los guardes en Git. Las llamadas mock usan MOCKFORGE_API_KEY y, para login sintético, MOCKFORGE_BEARER_TOKEN. La CLI no mezcla esas credenciales.'),
      code('Export and import a separate copy', 'Exportar e importar una copia independiente', 'Shell', 'node scripts/mockforge.mjs export demo-store --output project.json --records\nnode scripts/mockforge.mjs import project.json --slug demo-copy'),
      code('Import Postman or OpenAPI JSON', 'Importar JSON de Postman u OpenAPI', 'Shell', 'node scripts/mockforge.mjs import collection.json --format postman --slug postman-demo\nnode scripts/mockforge.mjs import openapi.json --format openapi --slug openapi-demo'),
      code('Assert status and inspect metrics', 'Comprobar estado y consultar métricas', 'Shell', 'node scripts/mockforge.mjs test GET /api/products --project demo-store --environment dev --expect-status 200\nnode scripts/mockforge.mjs test GET /api/not-configured --project demo-store --environment dev --expect-status 404\nnode scripts/mockforge.mjs metrics demo-store dev --range 6h'),
      code('Restore test state (destructive to current collection records)', 'Restaurar estado de prueba (borra registros actuales de colecciones)', 'Shell', 'node scripts/mockforge.mjs reset demo-store dev --yes'),
      note('Reset is atomic: it restores all collection seeds and resets sequence cursors only for the selected environment. It does not change definitions, users, API keys or traffic metrics. Without --yes, no reset occurs. Export does not overwrite existing files; imports create a new project. Inputs are capped at 240 KiB and responses at 1 MiB. Use only synthetic test data.', 'El reinicio es atómico: restaura los datos iniciales de todas las colecciones y reinicia los cursores de secuencias solo del ambiente seleccionado. No modifica definiciones, usuarios, claves API ni métricas. Sin --yes no reinicia nada. Exportar no sobrescribe archivos existentes; importar crea un proyecto nuevo. Entradas de hasta 240 KiB y respuestas de hasta 1 MiB. Usa solo datos sintéticos.'),
      text('In a disposable CI instance, after the application is ready and test fixtures have been imported, execute these commands. Exit code 0 means the status assertion passed; any other code fails the automation step. Use --status-only to avoid printing response bodies (especially synthetic login tokens) in CI logs.', 'En una instancia CI desechable, después de que la aplicación esté lista y se importen los datos de prueba, ejecuta estos comandos. Código de salida 0 significa que la comprobación pasó; otro código hace fallar el paso. Usa --status-only para no imprimir cuerpos de respuesta (especialmente tokens de login sintético) en logs CI.'),
      code('CI smoke testing step', 'Paso CI de pruebas de humo', 'Shell', 'node scripts/mockforge.mjs reset demo-store dev --yes\nnode scripts/mockforge.mjs test GET /api/products --project demo-store --environment dev --expect-status 200 --status-only'),
    ],
  },
  {
    id: 'integration', title: t('Client integration', 'Integración con clientes'),
    summary: t('Consume mock endpoints from Angular, Vue, Node, .NET or Java.', 'Consume mocks desde Angular, Vue, Node, .NET o Java.'),
    blocks: [
      text('Use your application’s configurable API base URL. Replace it with the mock base while developing, then point it to the real backend when ready. Preserve paths, methods and payload contracts. For a browser running on a different origin, configure CORS_ORIGINS on the backend (and add it to the backend service environment in compose.yaml for Docker); native clients do not need browser CORS. Keep requests on localhost.', 'Usa la URL base configurable de tu aplicación. Reemplázala por la base mock durante el desarrollo y apunta al backend real cuando esté disponible. Conserva rutas, métodos y contratos JSON. Si el navegador usa otro origen, configura CORS_ORIGINS en el backend (y añádela a environment del servicio backend en compose.yaml con Docker); los clientes nativos no requieren CORS del navegador. Mantén las solicitudes en localhost.'),
      code('Angular — HttpClient (inject in a service)', 'Angular — HttpClient (inyecta en un servicio)', 'TypeScript', 'import { inject } from "@angular/core";\nimport { HttpClient } from "@angular/common/http";\nconst http = inject(HttpClient);\nconst products$ = http.get("' + base + '/api/products");'),
      code('Vue or Node.js — fetch', 'Vue o Node.js — fetch', 'JavaScript', 'const response = await fetch("' + base + '/api/products");\nif (!response.ok) throw new Error(String(response.status));\nconst products = await response.json();'),
      code('.NET — HttpClient', '.NET — HttpClient', 'C#', 'using var client = new HttpClient();\nvar json = await client.GetStringAsync("' + base + '/api/products");'),
      code('Java — HttpClient', 'Java — HttpClient', 'Java', 'var request = HttpRequest.newBuilder(URI.create("' + base + '/api/products")).GET().build();\nvar response = HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());\nSystem.out.println(response.body());'),
      note('The snippets assume Java 11+ imports and Angular HttpClient providers are configured in the consuming project. For protected environments, add your API-key header locally rather than embedding it in source. MockForge’s API documentation describes management routes; runtime routes are generated by your definitions.', 'Los fragmentos asumen imports de Java 11+ y proveedores HttpClient configurados en el proyecto Angular consumidor. Para ambientes protegidos, añade la cabecera de clave API localmente sin incluirla en el código fuente. La documentación API de MockForge describe las rutas administrativas; las rutas mock se generan con tus definiciones.'),
    ],
  },
  {
    id: 'local-setup', title: t('Local setup & troubleshooting', 'Instalación local y solución de problemas'),
    summary: t('Run with Docker, keep data and diagnose common errors.', 'Ejecuta con Docker, conserva datos y diagnostica errores comunes.'),
    blocks: [
      steps(t('Install Docker Desktop with Linux containers or Docker Engine with Compose V2. Clone the repository, switch to develop for development builds, and run the commands from its root.', 'Instala Docker Desktop con contenedores Linux o Docker Engine con Compose V2. Clona el repositorio, cambia a develop para versiones de desarrollo y ejecuta los comandos desde su raíz.'),
        t('Open http://127.0.0.1:4200. Health is at http://127.0.0.1:3000/health. No separate database server or host Node.js installation is required.', 'Abre http://127.0.0.1:4200. El estado de salud está en http://127.0.0.1:3000/health. No necesitas instalar un servidor de base de datos ni Node.js en el equipo.')),
      code('Start and check containers', 'Iniciar y comprobar contenedores', 'Shell', 'docker compose up -d --build\ndocker compose ps'),
      text('Optional login: copy the root .env.example to .env and set MOCKFORGE_ADMIN_USERNAME and MOCKFORGE_ADMIN_PASSWORD. Leave the password empty to disable login; otherwise use 12–256 characters. Recreate containers after changing configuration. A shell environment variable can override .env.', 'Login opcional: copia .env.example de la raíz a .env y define MOCKFORGE_ADMIN_USERNAME y MOCKFORGE_ADMIN_PASSWORD. Deja la contraseña vacía para desactivar el login; si no, usa entre 12 y 256 caracteres. Recrea los contenedores al modificar la configuración. Una variable de entorno de la terminal puede sobrescribir .env.'),
      code('Recreate / inspect startup logs', 'Recrear / revisar logs de arranque', 'Shell', 'docker compose up -d --force-recreate\ndocker compose logs --tail=100 backend'),
      text('404: verify project/environment slugs, exact path, method and Enabled. 401: check login for management or the environment key for runtime. 409: check a duplicate path, slug or record ID. 415: set application/json for a management write. Unavailable: check Docker health and free ports 3000/4200.', '404: comprueba slugs de proyecto/ambiente, ruta exacta, método y Activo. 401: revisa el login para administración o la clave del ambiente para mocks. 409: verifica ruta, slug o ID duplicado. 415: usa application/json en escrituras administrativas. No disponible: revisa salud Docker y que los puertos 3000/4200 estén libres.'),
      note('docker compose down stops containers but preserves the named SQLite volume. Never use down -v unless you intentionally want to delete the data. Do not expose the service to a LAN or internet. Curl examples use curl.exe for Windows PowerShell; on macOS/Linux replace curl.exe with curl. PowerShell mutation examples use Invoke-RestMethod.', 'docker compose down detiene contenedores pero conserva el volumen SQLite. Nunca uses down -v salvo que quieras borrar los datos. No expongas el servicio a una LAN o internet. Los ejemplos cURL usan curl.exe para Windows PowerShell; en macOS/Linux reemplázalo por curl. Los ejemplos de modificación en PowerShell usan Invoke-RestMethod.'),
    ],
  },
];
