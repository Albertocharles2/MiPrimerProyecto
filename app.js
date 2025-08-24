
require('dotenv').config();
const express = require('express');
const path = require('path')
const multer = require('multer');
const app = express();
 const rutasProducto = require('./rutas/poductoRutas');
const mysql = require('mysql2/promise');
const session =require('express-session'); 
const adminRutas = require('./rutas/adminrutas');
const usuarioRutas = require('./rutas/usuarioRutas');
const authRutas = require('./rutas/authRutas');
const pagoRutas = require('./rutas/pagoRutas');
const carritoMiddleware = require('./middlewares/carritoMiddleware');
const categoriasMiddleware = require('./middlewares/categoriasMiddleware');


const PORT =  3001;
// Configuración de subida de imágenes
const storage = multer.diskStorage({
    destination: './public/uploads/',
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

app.set('view engine', 'ejs');
app.set('views', './vistas');
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));





app.use(session({
  secret: 'mi_clave_secreta',
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {maxAge: 60 * 60 * 1000},  //tiempo de session
}));




// configu midleware

app.use(carritoMiddleware);
app.use(categoriasMiddleware);



app.use('/', rutasProducto);
app.use('/', adminRutas); 
app.use('/', authRutas); 
app.use('/', pagoRutas);  
app.use('/', usuarioRutas); 


 



app.listen(PORT, ()=>{
    console.log(`servidor corriendo en http://localhost:${PORT}`);
});




