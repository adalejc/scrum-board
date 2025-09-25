const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const fs = require('fs-extra');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST", "PUT", "DELETE"]
    }
});

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'tasks.json');
const USERS_FILE = path.join(__dirname, 'data', 'users.json');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../')));

// Asegurar que el directorio de datos existe
fs.ensureDirSync(path.dirname(DATA_FILE));

// Inicializar archivos de datos si no existen
async function initializeDataFiles() {
    try {
        await fs.access(DATA_FILE);
    } catch {
        await fs.writeJson(DATA_FILE, { tasks: [], lastUpdated: new Date().toISOString() });
    }

    try {
        await fs.access(USERS_FILE);
    } catch {
        await fs.writeJson(USERS_FILE, { users: [] });
    }
}

// Funciones de utilidad para manejo de datos
async function loadTasks() {
    try {
        const data = await fs.readJson(DATA_FILE);
        return data;
    } catch (error) {
        console.error('Error loading tasks:', error);
        return { tasks: [], lastUpdated: new Date().toISOString() };
    }
}

async function saveTasks(data) {
    try {
        data.lastUpdated = new Date().toISOString();
        await fs.writeJson(DATA_FILE, data, { spaces: 2 });
        return true;
    } catch (error) {
        console.error('Error saving tasks:', error);
        return false;
    }
}

async function loadUsers() {
    try {
        const data = await fs.readJson(USERS_FILE);
        return data.users || [];
    } catch (error) {
        console.error('Error loading users:', error);
        return [];
    }
}

async function saveUsers(users) {
    try {
        await fs.writeJson(USERS_FILE, { users }, { spaces: 2 });
        return true;
    } catch (error) {
        console.error('Error saving users:', error);
        return false;
    }
}

// Rutas API
// Obtener todas las tareas
app.get('/api/tasks', async (req, res) => {
    try {
        const data = await loadTasks();
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: 'Error loading tasks' });
    }
});

// Crear nueva tarea
app.post('/api/tasks', async (req, res) => {
    try {
        const data = await loadTasks();
        const newTask = {
            id: uuidv4(),
            ...req.body,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        data.tasks.push(newTask);
        
        if (await saveTasks(data)) {
            // Emitir a todos los clientes conectados
            io.emit('taskCreated', newTask);
            res.status(201).json(newTask);
        } else {
            res.status(500).json({ error: 'Error saving task' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Error creating task' });
    }
});

// Actualizar tarea existente
app.put('/api/tasks/:id', async (req, res) => {
    try {
        const data = await loadTasks();
        const taskIndex = data.tasks.findIndex(task => task.id === req.params.id);
        
        if (taskIndex === -1) {
            return res.status(404).json({ error: 'Task not found' });
        }
        
        data.tasks[taskIndex] = {
            ...data.tasks[taskIndex],
            ...req.body,
            updatedAt: new Date().toISOString()
        };
        
        if (await saveTasks(data)) {
            // Emitir a todos los clientes conectados
            io.emit('taskUpdated', data.tasks[taskIndex]);
            res.json(data.tasks[taskIndex]);
        } else {
            res.status(500).json({ error: 'Error updating task' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Error updating task' });
    }
});

// Eliminar tarea
app.delete('/api/tasks/:id', async (req, res) => {
    try {
        const data = await loadTasks();
        const taskIndex = data.tasks.findIndex(task => task.id === req.params.id);
        
        if (taskIndex === -1) {
            return res.status(404).json({ error: 'Task not found' });
        }
        
        const deletedTask = data.tasks.splice(taskIndex, 1)[0];
        
        if (await saveTasks(data)) {
            // Emitir a todos los clientes conectados
            io.emit('taskDeleted', { id: req.params.id });
            res.json({ message: 'Task deleted successfully' });
        } else {
            res.status(500).json({ error: 'Error deleting task' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Error deleting task' });
    }
});

// Obtener usuarios activos
app.get('/api/users', async (req, res) => {
    try {
        const users = await loadUsers();
        res.json(users);
    } catch (error) {
        res.status(500).json({ error: 'Error loading users' });
    }
});

// WebSocket para tiempo real
let activeUsers = new Map();

io.on('connection', (socket) => {
    console.log('Usuario conectado:', socket.id);

    // Manejar identificación de usuario
    socket.on('userJoined', async (userData) => {
        const user = {
            id: socket.id,
            name: userData.name || `Usuario ${socket.id.substring(0, 6)}`,
            avatar: userData.avatar || '👤',
            joinedAt: new Date().toISOString(),
            lastActivity: new Date().toISOString()
        };
        
        activeUsers.set(socket.id, user);
        
        // Notificar a todos los usuarios sobre el nuevo usuario
        io.emit('userJoined', {
            user,
            activeUsers: Array.from(activeUsers.values())
        });
        
        // Enviar estado actual al usuario recién conectado
        try {
            const data = await loadTasks();
            socket.emit('initialData', data);
        } catch (error) {
            console.error('Error sending initial data:', error);
        }
    });

    // Manejar actividad del usuario (cursor, selección, etc.)
    socket.on('userActivity', (activityData) => {
        if (activeUsers.has(socket.id)) {
            const user = activeUsers.get(socket.id);
            user.lastActivity = new Date().toISOString();
            
            // Retransmitir actividad a otros usuarios
            socket.broadcast.emit('userActivity', {
                userId: socket.id,
                ...activityData
            });
        }
    });

    // Manejar desconexión
    socket.on('disconnect', () => {
        console.log('Usuario desconectado:', socket.id);
        
        if (activeUsers.has(socket.id)) {
            const user = activeUsers.get(socket.id);
            activeUsers.delete(socket.id);
            
            // Notificar a todos sobre la desconexión
            io.emit('userLeft', {
                userId: socket.id,
                user,
                activeUsers: Array.from(activeUsers.values())
            });
        }
    });
});

// Ruta principal
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../index.html'));
});

// Manejo de errores
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// Inicializar servidor
async function startServer() {
    try {
        await initializeDataFiles();
        
        server.listen(PORT, () => {
            console.log(`🚀 Scrum Board Server running on port ${PORT}`);
            console.log(`📱 Access at: http://localhost:${PORT}`);
            console.log(`📊 Data stored in: ${DATA_FILE}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

startServer();

module.exports = { app, server };