const pool = require('../config/db');
const express = require('express');
const router = express.Router();
const carritoMiddleware = require('../middlewares/carritoMiddleware');
const pagoControlador = require('../controladores/pagoControlador');


// Rutas para el flujo de pago
router.get('/pagar', pagoControlador.verificarAntesDePagar);
router.post('/pago/verificar-correo', pagoControlador.procesarCorreo);

// rutas para pagina gracias
router.get('/gracia', pagoControlador.mostrarPaginaGracia);

//rutas para factura
router.get('/factura/:id', pagoControlador.mostrarFactura);

router.post('/pago/procesar-pago', carritoMiddleware, pagoControlador.procesarPago);

router.post('/pago/enviar-factura', pagoControlador.enviarFactura);
module.exports = router;