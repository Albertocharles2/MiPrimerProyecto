const pool = require('../config/db');
const express = require('express');
const router = express.Router();
const authcontrolador = require('../controladores/authcontrolador');




//mostrar login
router.get('/login', authcontrolador.mostrarLogin);
router.post('/login', authcontrolador.procesarLogin);

router.get('/recuperar', (req, res) => {
  res.render('recuperar'); // Esta vista debe existir en /vistas/recuperar.ejs
});

router.post('/recuperar', authcontrolador.solicitarRecuperacion);

//mostrar  para restablecer

// Mostrar formulario para ingresar nueva contraseña
router.get('/restablecer/:token', (req, res) => {
  const token = req.params.token;
  res.render('restablecer', { token }); // Vista restablecer.ejs
});

router.post('/restablecer/:token', authcontrolador.restablecerPassword);


module.exports =router;