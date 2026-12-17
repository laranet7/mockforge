import { Injectable, signal } from '@angular/core';

const ES: Record<string, string> = {
  'Projects': 'Proyectos', 'Workspaces': 'Espacios de trabajo', 'API documentation': 'Documentación API', 'Local workspace': 'Espacio local',
  'Connected': 'Conectado', 'Disconnected': 'Desconectado', 'Checking connection': 'Comprobando conexión', 'Language': 'Idioma', 'Manage projects and their environments.': 'Administra proyectos y sus ambientes.',
  'New project': 'Nuevo proyecto', 'Search projects': 'Buscar proyectos', 'All projects': 'Todos los proyectos', 'Select a project': 'Selecciona un proyecto',
  'No projects yet': 'Todavía no hay proyectos', 'Create a project to start making mocks.': 'Crea un proyecto para empezar a configurar mocks.', 'No matching projects': 'No hay proyectos coincidentes',
  'Environments': 'Ambientes', 'New environment': 'Nuevo ambiente', 'No environments yet': 'Todavía no hay ambientes', 'Create an environment to isolate mock APIs.': 'Crea un ambiente para aislar las APIs simuladas.',
  'Open': 'Abrir', 'Edit': 'Editar', 'Delete': 'Eliminar', 'Edit project': 'Editar proyecto', 'Edit environment': 'Editar ambiente',
  'Name': 'Nombre', 'Slug': 'Identificador', 'Lowercase letters, numbers and single hyphens.': 'Letras minúsculas, números y guiones simples.', 'Save': 'Guardar', 'Cancel': 'Cancelar', 'Close': 'Cerrar',
  'Loading…': 'Cargando…', 'Saving…': 'Guardando…', 'Delete project?': '¿Eliminar proyecto?', 'Delete environment?': '¿Eliminar ambiente?',
  'This action cannot be undone. Existing children must be deleted first.': 'Esta acción no se puede deshacer. Primero se deben eliminar los elementos asociados.',
  'Request failed': 'La solicitud falló', 'Retry': 'Reintentar', 'Static endpoints': 'Endpoints estáticos', 'Collections': 'Colecciones',
  'Environment': 'Ambiente', 'Runtime base URL': 'URL base de ejecución', 'Copy URL': 'Copiar URL', 'Copied': 'Copiado', 'Copy failed': 'No se pudo copiar',
  'New endpoint': 'Nuevo endpoint', 'Edit endpoint': 'Editar endpoint', 'Search endpoints': 'Buscar endpoints', 'All methods': 'Todos los métodos',
  'Method': 'Método', 'Path': 'Ruta', 'Status': 'Estado', 'HTTP status': 'Estado HTTP', 'Delay': 'Latencia', 'Delay (ms)': 'Latencia (ms)', 'Enabled': 'Activo', 'Disabled': 'Inactivo', 'Actions': 'Acciones',
  'No static endpoints yet': 'Todavía no hay endpoints estáticos', 'Create a static response to simulate an API.': 'Crea una respuesta estática para simular una API.',
  'No matching endpoints': 'No hay endpoints coincidentes', 'Test': 'Probar', 'Response JSON': 'JSON de respuesta', 'Response headers (JSON object)': 'Encabezados de respuesta (objeto JSON)',
  'Format JSON': 'Formatear JSON', 'JSON is invalid.': 'El JSON no es válido.', 'Headers must be a JSON object.': 'Los encabezados deben ser un objeto JSON.',
  'Delete endpoint?': '¿Eliminar endpoint?', 'The saved definition will be removed.': 'Se eliminará la definición guardada.',
  'New collection': 'Nueva colección', 'Edit collection': 'Editar Colección', 'Base path': 'Ruta base', 'Initial records (JSON array)': 'Registros iniciales (array JSON)',
  'Current records': 'Registros actuales', 'Initial records': 'Registros iniciales', 'Records': 'Registros', 'No collections yet': 'Todavía no hay colecciones',
  'A collection exposes persistent GET, POST, PUT, PATCH and DELETE routes.': 'Una colección expone rutas persistentes GET, POST, PUT, PATCH y DELETE.',
  'Manage records': 'Administrar registros', 'Reset': 'Restaurar', 'Reset collection?': '¿Restaurar colección?', 'All current records will be replaced by the original dataset.': 'Se reemplazarán todos los registros actuales por los datos originales.',
  'Delete collection?': '¿Eliminar colección?', 'This collection and all its records will be permanently deleted.': 'Se eliminarán definitivamente esta colección y todos sus registros.',
  'New record': 'Nuevo registro', 'Edit record': 'Editar registro', 'Record JSON': 'JSON del registro', 'Record ID': 'ID del registro', 'JSON data': 'Datos JSON',
  'Search records': 'Buscar registros', 'Sort field': 'Campo de orden', 'Ascending': 'Ascendente', 'Descending': 'Descendente', 'Order': 'Orden', 'Apply': 'Aplicar',
  'No records found': 'No se encontraron registros', 'Previous': 'Anterior', 'Next': 'Siguiente', 'Page': 'Página', 'of': 'de', 'records': 'registros',
  'Delete record?': '¿Eliminar registro?', 'Only this record will be removed.': 'Solo se eliminará este registro.', 'Initial records must be an array.': 'Los registros iniciales deben ser un array.',
  'Record must be a JSON object.': 'El registro debe ser un objeto JSON.', 'The ID cannot be changed.': 'El ID no se puede modificar.',
  'Test request': 'Probar solicitud', 'Request path and query': 'Ruta y consulta de la solicitud', 'Request body (JSON, optional)': 'Cuerpo de solicitud (JSON, opcional)', 'Send request': 'Enviar solicitud',
  'Sending…': 'Enviando…', 'Response': 'Respuesta', 'Response headers': 'Encabezados de respuesta', 'No response body': 'Sin cuerpo de respuesta',
  'Make a request to see the actual response.': 'Envía una solicitud para ver la respuesta real.', 'The request must stay within this environment.': 'La solicitud debe mantenerse en este ambiente.',
  'Select an environment': 'Selecciona un ambiente', 'Back to projects': 'Volver a proyectos', 'Endpoint': 'Endpoint', 'Collection': 'Colección', 'No selection': 'Sin selección',
  'Auto-generate an ID by omitting the id field.': 'Omite el campo id para generar un ID automáticamente.', 'Static definitions take precedence over collection routes.': 'Las definiciones estáticas tienen prioridad sobre las rutas de colecciones.',
  'No login · localhost only': 'Sin inicio de sesión · solo localhost', 'API unavailable. Start the backend and retry.': 'API no disponible. Inicia el backend y reintenta.',
  'Clear search': 'Limpiar búsqueda', 'Workspace': 'Espacio de trabajo', 'Project': 'Proyecto', 'No project selected': 'Ningún proyecto seleccionado', 'Select an environment to open the workspace.': 'Selecciona un ambiente para abrir el espacio de trabajo.',
  'Data changes are permanent until reset.': 'Los cambios de datos son persistentes hasta que los restaures.', 'Use a literal path, for example /api/products.': 'Usa una ruta literal, por ejemplo /api/products.',
  'Invalid JSON.': 'JSON inválido.', 'Connection error': 'Error de conexión', 'Documentation': 'Documentación', 'Edit JSON': 'Editar JSON',
  'This may change persistent data.': 'Esto puede modificar datos persistentes.', 'API': 'API', 'Management': 'Administración',
};

@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly language = signal<'en' | 'es'>(this.initial());
  private initial(): 'en' | 'es' {
    try { return localStorage.getItem('mockforge.language') === 'es' ? 'es' : 'en'; } catch { return 'en'; }
  }
  t(key: string): string { return this.language() === 'es' ? (ES[key] ?? key) : key; }
  set(value: string) {
    const lang = value === 'es' ? 'es' : 'en';
    this.language.set(lang); document.documentElement.lang = lang;
    try { localStorage.setItem('mockforge.language', lang); } catch { /* storage is optional */ }
  }
}
