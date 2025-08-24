
const pool = require('../config/db');
const express = require('express');
const router = express.Router();
const adminControlador = require('../controladores/admincontrolador');
const  productoControlador = require('../controladores/productoControlador');   
const carritoControlador = require('../controladores/carritoControlador');
const carritoMiddleware = require('../middlewares/carritoMiddleware');
const contactoControlador = require('../controladores/contactoControlador');

//   crear la rutas de producto


router.get('/', productoControlador.listarProductospublico);


router.get('/contacto', contactoControlador.mostrarFormulario);
//procesar el contacto
router.post('/enviar-contacto', contactoControlador.enviarMensaje);
// Ruta para productos por categoría
router.get('/categoria/:nombreCategoria', productoControlador.mostrarPorNombreCategoria);
router.get('/ventas', productoControlador.vistaVentas);

router.get('/vaciar-carrito', carritoControlador.vaciarCarrito);

router.get('/carrito', carritoControlador.verCarrito);

router.get('/agregar-carrito/:id', carritoControlador.agregarAlCarrito);

router.post('/agregar-carrito/:id', carritoControlador.agregarAlCarrito);
//rutas para actualizar carrito
router.post('/carrito/actualizar', carritoControlador.actualizarCantidad);

// Ruta para ver un producto específico
router.get('/buscar', productoControlador.buscarProductos);

router.get('/producto/:id', productoControlador.verProducto);
//logout
router.get('/logout', (req, res) => {
  // Si usas sesiones, destruye la sesión
  req.session.destroy(err => {
    if (err) {
      console.error('Error al cerrar sesión:', err);
      return res.status(500).send('Error al cerrar sesión');
    }
    // Redirige al login o inicio
    res.redirect('/login');
  });
});





module.exports = router;    
