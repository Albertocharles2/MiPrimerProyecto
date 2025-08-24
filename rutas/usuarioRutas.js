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




//pedido
//rutas para  formulario de registro de pedido
router.get('/pedido', soloCliente, pedidoControlador.mostrarFormularioRegistrarPedido);
//rutas para guardar perdido
router.post('/registrar', pedidoControlador.guardarPedido);




// Mostrar formulario de edición de domicilio
router.get('/usuario/pedido', soloCliente, pedidoControlador.mostrarFormularioModificarDomicilio);

// Actualizar domicilio
router.post('/usuario/modificar/:id', soloCliente, pedidoControlador.actualizarDomicilio);




//mostrar perfil de usuario
router.get('/perfil', soloCliente, usuarioControlador.mostrarPerfil);

module.exports = router;
