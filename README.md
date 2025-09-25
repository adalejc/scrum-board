# Instalación y Configuración del Servidor

## Prerrequisitos
- Node.js (versión 16 o superior)
- npm (incluido con Node.js)

## Instalación

### 1. Instalar dependencias del servidor
```bash
cd server
npm install
```

### 2. Iniciar el servidor

#### Modo desarrollo (con reinicio automático):
```bash
npm run dev
```

#### Modo producción:
```bash
npm start
```

El servidor se ejecutará en `http://localhost:3000`

## Características del Servidor

### 🚀 **API REST**
- `GET /api/tasks` - Obtener todas las tareas
- `POST /api/tasks` - Crear nueva tarea
- `PUT /api/tasks/:id` - Actualizar tarea existente
- `DELETE /api/tasks/:id` - Eliminar tarea
- `GET /api/users` - Obtener usuarios activos

### 🔄 **Tiempo Real (WebSockets)**
- Sincronización automática entre usuarios
- Notificaciones de cambios en tiempo real
- Indicadores de usuarios activos
- Estados de conexión

### 💾 **Almacenamiento**
- Datos persistentes en archivo JSON
- Backup automático en localStorage
- Modo offline funcional

## Estructura de Archivos

```
server/
├── package.json          # Dependencias y scripts
├── server.js            # Servidor principal
└── data/
    ├── tasks.json       # Base de datos de tareas
    └── users.json       # Usuarios activos
```

## Configuración

### Variables de Entorno
- `PORT` - Puerto del servidor (default: 3000)

### Archivos de Datos
Los datos se almacenan en la carpeta `server/data/`:
- `tasks.json` - Contiene todas las tareas del tablero
- `users.json` - Lista de usuarios activos

## Funcionalidades Colaborativas

### ✅ **Implementado**
- **Múltiples usuarios simultáneos**
- **Sincronización en tiempo real**
- **Persistencia de datos compartida**
- **Indicadores de usuarios activos**
- **Notificaciones de cambios**
- **Modo offline con localStorage**
- **Identificación de usuarios con avatares**

### 🔄 **Flujo de Trabajo**
1. Usuario se conecta e ingresa su nombre/avatar
2. Recibe estado actual del tablero
3. Los cambios se sincronizan automáticamente
4. Otros usuarios ven los cambios en tiempo real
5. Las desconexiones se manejan automáticamente

## Despliegue

### Desarrollo Local
```bash
cd server
npm run dev
```
Acceder a: `http://localhost:3000`

### Producción
1. Configurar variables de entorno
2. Ejecutar: `npm start`
3. Usar reverse proxy (nginx) si es necesario

## Solución de Problemas

### Puerto en uso
```bash
# Cambiar puerto
PORT=8080 npm start
```

### Limpiar datos
```bash
# Eliminar archivos de datos para empezar limpio
rm server/data/tasks.json
rm server/data/users.json
```

### Problemas de CORS
El servidor está configurado para aceptar conexiones desde cualquier origen en desarrollo.

## Próximas Mejoras

- 🔐 **Autenticación de usuarios**
- 🏢 **Múltiples tableros/proyectos**
- 📊 **Métricas y analytics**
- 🔄 **Sincronización con GitHub/Jira**
- 📱 **App móvil**
- 🎨 **Temas personalizables**