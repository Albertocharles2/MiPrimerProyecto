require('dotenv').config();      
const express = require('express');
const path = require('path');
const multer = require('multer');
const session = require('express-session');
const os = require('os');

const app = express();

// Rutas
const rutasProducto = require('./rutas/poductoRutas');
const adminRutas = require('./rutas/adminrutas');
const usuarioRutas = require('./rutas/usuarioRutas');
const authRutas = require('./rutas/authRutas');
const pagoRutas = require('./rutas/pagoRutas');

// Middlewares
const carritoMiddleware = require('./middlewares/carritoMiddleware');
const categoriasMiddleware = require('./middlewares/categoriasMiddleware');

// Puerto
const PORT = 3001;

// Configuración de subida de imágenes
const storage = multer.diskStorage({
  destination: './public/uploads/',
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// Configuración de Express
app.set('view engine', 'ejs');
app.set('views', './vistas');
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Configuración de sesión
app.use(session({
  secret: 'mi_clave_secreta',
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: { maxAge: 60 * 60 * 1000 } // 1 hora
}));

// Middlewares personalizados
app.use(carritoMiddleware);
app.use(categoriasMiddleware);

// Rutas
app.use('/', rutasProducto);
app.use('/', adminRutas);
app.use('/', authRutas);
app.use('/', pagoRutas);
app.use('/', usuarioRutas);

// Detectar IP local automáticamente
const interfaces = os.networkInterfaces();
let ipLocal = 'localhost';
for (let iface of Object.values(interfaces)) {
  for (let i of iface) {
    if (i.family === 'IPv4' && !i.internal) {
      ipLocal = i.address;
    }
  }
}

// Iniciar servidor
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor corriendo en:`);
  console.log(`- Local: http://localhost:${PORT}`);
  console.log(`- En red: http://${ipLocal}:${PORT}`);
});
