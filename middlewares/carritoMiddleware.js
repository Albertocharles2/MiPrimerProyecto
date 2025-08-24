const { v4: uuidv4 } = require('uuid');
const pool = require('../config/db');

async function carritoMiddleware(req, res, next) {
  try {
    let criterioBusqueda = '';
    let valorBusqueda;

    if (req.session.usuario) {
      // Usuario logueado
      criterioBusqueda = 'id_Usuario = ? AND token_carrito IS NULL';
      valorBusqueda = req.session.usuario.id;

      // Limpiar token de sesión si existía
      if (req.session.token_carrito) delete req.session.token_carrito;
    } else {
      // Usuario anónimo
      if (!req.session.token_carrito) {
        req.session.token_carrito = uuidv4();
      }
      criterioBusqueda = 'token_carrito = ? AND id_Usuario IS NULL';
      valorBusqueda = req.session.token_carrito;
    }

    // Buscar carrito activo
    const sqlBuscar = `SELECT id FROM Carritos WHERE ${criterioBusqueda} AND estado = 'activo' LIMIT 1`;
    const [carritoRows] = await pool.query(sqlBuscar, [valorBusqueda]);

    let carritoId;
    if (carritoRows.length > 0) {
      carritoId = carritoRows[0].id;
    } else {
      // Crear carrito nuevo
      const sqlInsert = req.session.usuario
        ? 'INSERT INTO Carritos (id_Usuario) VALUES (?)'
        : 'INSERT INTO Carritos (token_carrito) VALUES (?)';
      const valorInsert = req.session.usuario ? [req.session.usuario.id] : [req.session.token_carrito];

      const [result] = await pool.query(sqlInsert, valorInsert);
      carritoId = result.insertId;
    }

    // Guardar carritoId en request y sesión
    req.carritoId = carritoId;
    req.session.carritoId = carritoId;

    // Calcular total y peso del carrito
    const sqlItems = `
      SELECT 
        COALESCE(SUM(ci.cantidad), 0) AS cantidadTotal, 
        COALESCE(SUM(ci.cantidad * p.peso), 0) AS pesoTotal
      FROM Carrito_item ci
      JOIN productos p ON ci.id_Producto = p.id
      WHERE ci.id_Carrito = ?
    `;
    const [items] = await pool.query(sqlItems, [carritoId]);

    res.locals.totalCarrito = items[0]?.cantidadTotal || 0;
    res.locals.pesoTotalCarrito = parseFloat(items[0]?.pesoTotal || 0).toFixed(2);

    next();
  } catch (err) {
    console.error('Error en carritoMiddleware:', err);
    next(err); // Deja que Express maneje el error
  }
}

module.exports = carritoMiddleware;
