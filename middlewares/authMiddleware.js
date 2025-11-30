const pool = require('../config/db');


// ✅ Middleware: Verifica si el usuario ha iniciado sesión y está activo
async function estaAutenticado(req, res, next) {
  try {
    if (!req.session || !req.session.usuario) {
      return res.redirect('/login'); // No hay sesión activa
    }

    // Verificar estado del usuario en la DB
    const sql = 'SELECT estado, rol FROM Usuarios WHERE id = ? LIMIT 1';
    const [rows] = await pool.query(sql, [req.session.usuario.id]);

    if (rows.length === 0) {
      req.session.destroy();
      return res.redirect('/login');
    }

    // Convertir a boolean por claridad
    const activo = Boolean(rows[0].estado);

    if (!activo) {
      req.session.destroy();
      return res.redirect('/login');
    }

    // Actualizar rol por si cambió en DB
    req.session.usuario.rol = rows[0].rol;

    next(); 
  } catch (err) {
    console.error('Error en estaAutenticado:', err);
    res.status(500).send('Error de servidor');
  }
}

// ✅ Middleware: Solo admin
async function soloAdmin(req, res, next) {
  await estaAutenticado(req, res, async () => {
    if (req.session.usuario.rol === 'admin') {
      return next();
    }
    res.status(403).send('Acceso denegado: solo administradores');
  });
}

// ✅ Middleware: Solo cliente
async function soloCliente(req, res, next) {
  await estaAutenticado(req, res, async () => {
    if (req.session.usuario.rol === 'cliente') {
      return next();
    }
    res.status(403).send('Acceso denegado: solo clientes');
  });
}

module.exports = {
  estaAutenticado,
  soloAdmin,
  soloCliente
};
