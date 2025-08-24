const pool = require('../config/db');

// Función para validar RUT chileno
function validarRutChileno(rutCompleto) {
  if (!rutCompleto) return false;

  rutCompleto = rutCompleto.trim().toUpperCase();
  const formatoValido = /^[0-9]{7,8}-[0-9K]$/;
  if (!formatoValido.test(rutCompleto)) return false;

  const [rut, dv] = rutCompleto.split('-');
  let suma = 0;
  let multiplo = 2;

  for (let i = rut.length - 1; i >= 0; i--) {
    suma += parseInt(rut.charAt(i)) * multiplo;
    multiplo = multiplo === 7 ? 2 : multiplo + 1;
  }

  const resto = suma % 11;
  const digitoEsperado = (11 - resto) === 11 ? '0' :
                         (11 - resto) === 10 ? 'K' :
                         (11 - resto).toString();

  return dv === digitoEsperado;
}

// Middleware Express
async function validarRutMiddleware(req, res, next) {
  try {
    const rut = req.body.rut;

    // Validación de formato
    if (!validarRutChileno(rut)) {
      return res.render('registrar-usuario', {
        error: 'RUT inválido. Debe ingresar con guion. Ej: 12345678-K',
        datos: req.body
      });
    }

    // Verificar si el RUT ya existe en la DB
    const sql = 'SELECT id FROM Usuarios WHERE rut = ? LIMIT 1';
    const [rows] = await pool.query(sql, [rut]);

    if (rows.length > 0) {
      return res.render('registrar-usuario', {
        error: 'Este RUT ya está registrado',
        datos: req.body
      });
    }

    // Todo correcto, continuar
    next();
  } catch (err) {
    console.error('Error en validarRutMiddleware:', err);
    res.status(500).send('Error interno del servidor');
  }
}

module.exports = validarRutMiddleware;
