const pool = require('../config/db');

async function categoriasMiddleware(req, res, next) {
  try {
    // Traer categorías de la base de datos
    const [categorias] = await pool.query('SELECT id, nombre FROM Categorias');
    res.locals.categorias = categorias; // Disponibles en todas las vistas
  } catch (err) {
    console.error('❌ Error cargando categorías:', err);
    res.locals.categorias = []; // Evitar que la vista rompa
  }
  next();
}

module.exports = categoriasMiddleware;
