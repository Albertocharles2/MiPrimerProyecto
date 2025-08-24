const pool = require('../config/db');

function validarPasswordMiddleware(req, res, next) {
    const password = req.body.password;
    const errores = {};
  
    if (!password || password.length < 6) {
      errores.password = 'La contraseña debe tener al menos 6 caracteres.';
    }
  
    const formatoSeguro = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{6,}$/;
  
    if (password && !formatoSeguro.test(password)) {
      errores.formato = 'La contraseña debe tener letras, números y al menos un carácter especial.';
    }
  
    if (Object.keys(errores).length > 0) {
      return res.render('registrar-usuario', {
        errorPassword: errores,
        datos: req.body
      });
    }
  
    next();
  }
  
  module.exports = validarPasswordMiddleware;
  