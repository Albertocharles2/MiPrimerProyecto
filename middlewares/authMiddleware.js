const pool = require('../config/db');

// Verifica si el usuario ha iniciado sesión y está activo
async function estaAutenticado(req, res, next) {
  try {
    if (!req.session || !req.session.usuario) {
      return res.redirect('/login'); // No hay sesión
    }

    // Verificar estado del usuario en la DB
    const sql = 'SELECT estado, rol FROM Usuarios WHERE id = ? LIMIT 1';
    const [rows] = await pool.query(sql, [req.session.usuario.id]);

    if (rows.length === 0 || rows[0].estado !== 1) {
      // Usuario inactivo o no encontrado
      req.session.destroy();
      return res.redirect('/login');
    }

    // Actualizar rol por si cambió en DB
    req.session.usuario.rol = rows[0].rol;

    next(); // Todo bien, continúa a la ruta
  } catch (err) {
    console.error('Error en estaAutenticado:', err);
    res.status(500).send('Error de servidor');
  }
}

// Verifica si el usuario es administrador
async function soloAdmin(req, res, next) {
  try {
    await estaAutenticado(req, res, async () => {
      if (req.session.usuario.rol === 'admin') {
        return next(); // Es admin
      }
      res.status(403).send('Acceso denegado: solo administradores');
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Error de servidor');
  }
}

// Verifica si el usuario es cliente
async function soloCliente(req, res, next) {
  try {
    await estaAutenticado(req, res, async () => {
      if (req.session.usuario.rol === 'cliente') {
        return next(); // Es cliente
      }
      res.status(403).send('Acceso denegado: solo clientes');
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Error de servidor');
  }
}

module.exports = {
  estaAutenticado,
  soloAdmin,
  soloCliente
};
