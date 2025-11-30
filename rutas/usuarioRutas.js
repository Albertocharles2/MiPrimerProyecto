const pool = require('../config/db');
const express = require('express');
const router = express.Router();
const usuarioControlador = require('../controladores/usuarioControlador');
const carritoControlador = require ('../controladores/carritoControlador');
const { soloCliente } = require('../middlewares/authMiddleware');
const validarRutMiddleware = require('../middlewares/validarRutMiddleware');
const validarPasswordMiddleware = require('../middlewares/validarPasswordMiddleware');
const pedidoControlador = require ('../controladores/pedidoControlador');


//rutas progido
router.get('/usuario/panel', soloCliente, usuarioControlador.mostrarpanelUsuario);

// rutas para registrar usuario
router.get('/registrar-usuario', usuarioControlador.mostrarformularioRegistro);
router.post('/registrar-usuario', validarRutMiddleware, validarPasswordMiddleware, usuarioControlador.guardarUsuario);






// registrar direccion
router.get('/direccion', pedidoControlador.FormularioRegistrarDireccion);
 router.post('/enviar-direccion', pedidoControlador.GuardarDireccion);

// editar direccion
router.get('/usuario/editar-direccion', soloCliente, pedidoControlador.mostrarEditarDireccion);
router.post('/usuario/editar-direccion', soloCliente, pedidoControlador.actualizarDireccion);

// mostrar pedidos activos


router.get('/usuario/pedidos-activos', soloCliente, pedidoControlador.verPedidosUsuarioActivos);

//mostrar perfil de usuario
router.get('/perfil', soloCliente, usuarioControlador.mostrarPerfil);

module.exports = router;

// Ruta pública "Acerca de" accesible para todos
router.get('/acerca-de', (req, res) => {
    // Si hay usuario logueado, se envía su info; si no, null
    const usuario = req.session.usuario || null;
  
    res.render('acercade', { usuario });
  });
  