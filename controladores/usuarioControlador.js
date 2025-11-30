const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');


// Mostrar formulario de registro
exports.mostrarformularioRegistro = async (req, res) => {
  res.render('registrar-usuario', { error: null, datos: {} });
};


// POST /registrar
exports.guardarUsuario = async (req, res) => {
  const { nombre, apellido, rut, correo, telefono, direccion, password } = req.body;

  if (!nombre || !apellido || !rut || !correo || !telefono || !password) {
    return res.render('registrar-usuario', { error: '⚠️ Todos los campos obligatorios deben completarse', datos: req.body });
  }

  const correoLimpio = correo.trim().toLowerCase();

  try {
    const [usuariosExistentes] = await pool.query(
      'SELECT * FROM Usuarios WHERE correo = ? OR rut = ?',
      [correoLimpio, rut]
    );

    if (usuariosExistentes.length > 0) {
      return res.render('registrar-usuario', { error: '⚠️ Correo o RUT ya registrados', datos: req.body });
    }

    const hash = await bcrypt.hash(password, 10);
    const rol = 'cliente';
    const estado = true;

    const sql = `
      INSERT INTO Usuarios 
      (nombre, apellido, rut, correo, telefono, direccion, password_hash, rol, estado)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const valores = [
      nombre,
      apellido,
      rut,
      correoLimpio,
      telefono,
      direccion || null,
      hash,
      rol,
      estado
    ];

    const [result] = await pool.query(sql, valores);
    const nuevoUsuarioId = result.insertId;

    // Migrar carrito anónimo si existe token_carrito en sesión
    if (req.session.token_carrito) {
      try {
        const sqlMigrarCarrito = `
          UPDATE Carritos
          SET id_Usuario = ?, token_carrito = NULL
          WHERE token_carrito = ? AND estado = 'activo'
        `;
        
        await pool.query(sqlMigrarCarrito, [nuevoUsuarioId, req.session.token_carrito]);
        
        // Limpiar token_carrito de la sesión
        delete req.session.token_carrito;
        
        console.log(`✅ Carrito migrado exitosamente para usuario ${nuevoUsuarioId}`);
      } catch (errorMigracion) {
        console.error('⚠️ Error migrando carrito durante registro:', errorMigracion);
        // No detener el proceso de registro por error de migración
      }
    }

    res.redirect('/login?mensaje=registro_exitoso');

  } catch (error) {
    console.error('❌ Error al registrar usuario:', error);
    res.render('registrar-usuario', { error: '❌ Error interno del servidor', datos: req.body });
  }
};



// Controlador para listar usuarios
exports.mostrarListarUsuarios = async (req, res) => {
  try {
    // Obtener todos los usuarios de la base de datos
    const [usuarios] = await pool.query('SELECT id, nombre, apellido, correo,telefono,direccion, rut, rol, estado FROM Usuarios ORDER BY id DESC');

    // Renderizar la vista con los usuarios
    res.render('admin/usuarios', {
      usuarios,
      mensaje: req.query.mensaje || null // Puedes pasar mensajes opcionales vía query string
    });

  } catch (error) {
    console.error('Error al listar usuarios:', error);
    res.status(500).send('Error interno al listar usuarios');
  }
};




// Eliminar usuario y todos sus registros relacionados


exports.eliminarUsuario = async (req, res) => {
  const { id } = req.params;

  try {
    // 1️⃣ Borrar pagos asociados a facturas del usuario
    await pool.query(`
      DELETE p
      FROM Pago p
      JOIN Factura f ON p.factura_id = f.id
      WHERE f.id_Usuario = ?
    `, [id]);

    // 2️⃣ Borrar detalles de ventas asociados a facturas del usuario
    await pool.query(`
      DELETE dv
      FROM DetalleVentas dv
      JOIN Factura f ON dv.id_Venta = f.id
      WHERE f.id_Usuario = ?
    `, [id]);

    // 3️⃣ Borrar facturas del usuario
    await pool.query('DELETE FROM Factura WHERE id_Usuario = ?', [id]);

    // 4️⃣ Borrar items de los carritos del usuario
    await pool.query(`
      DELETE ci
      FROM Carrito_item ci
      JOIN Carritos c ON ci.id_Carrito = c.id
      WHERE c.id_Usuario = ?
    `, [id]);

    // 5️⃣ Borrar carritos del usuario
    await pool.query('DELETE FROM Carritos WHERE id_Usuario = ?', [id]);

    // 6️⃣ Borrar detalles de ventas asociados a las ventas del usuario
    await pool.query(`
      DELETE dv
      FROM DetalleVentas dv
      JOIN Ventas v ON dv.id_Venta = v.id
      WHERE v.id_Usuario = ?
    `, [id]);

    // 7️⃣ Desvincular pedidos del usuario (no borrar)
    await pool.query(`
      UPDATE Pedidos 
      SET id_Usuario = NULL, id_Direccion = NULL 
      WHERE id_Usuario = ?
    `, [id]);

    // 8️⃣ Desvincular direcciones del usuario
    await pool.query('UPDATE Direcciones SET id_Usuario = NULL WHERE id_Usuario = ?', [id]);

    // 9️⃣ Borrar ventas del usuario
    await pool.query('DELETE FROM Ventas WHERE id_Usuario = ?', [id]);

    // 🔟 Finalmente, borrar el usuario
    const [resultado] = await pool.query('DELETE FROM Usuarios WHERE id = ?', [id]);

    if (resultado.affectedRows === 0) {
      return res.status(404).send('⚠️ Usuario no encontrado');
    }

    res.redirect('/admin/usuarios');

  } catch (error) {
    console.error('Error al eliminar usuario:', error);
    res.status(500).send('Error interno al eliminar usuario');
  }
};









//mostra panel de usuario

exports.mostrarpanelUsuario = async (req, res) => {
  try {
    const idUsuario = req.session.usuario.id;

    // Consulta productos con nombre de marca y categoría
    const [productos] = await pool.query(
      `SELECT p.*, 
              m.nombre AS marcaNombre, 
              c.nombre AS categoriaNombre,
              ma. nombre AS medidaNombre,
              ma.abreviatura AS medidaAbreviatura
       FROM Productos p
       LEFT JOIN Marcas m ON p.id_Marca = m.id
       LEFT JOIN Medidas ma ON p.id_Medida = ma.id
       LEFT JOIN Categorias c ON p.id_Categoria = c.id`
    );

    // Consulta direcciones del usuario
    const [direcciones] = await pool.query(
      'SELECT * FROM Direcciones WHERE id_Usuario = ?',
      [idUsuario]
    );

    res.render('usuario/panel', {
      usuario: req.session.usuario,
      productos,
      direcciones
    });
  } catch (error) {
    console.error('Error al cargar panel:', error);
    res.status(500).send('❌ Error interno del servidor');
  }
};





// mostrar perfil de usuario
exports.mostrarPerfil = async (req, res) => {
  try {
    if (!req.session || !req.session.usuario) {
      return res.redirect('/login'); // Redirige si no hay usuario logueado
    }

    const idUsuario = req.session.usuario.id;

    const [usuarios] = await pool.query(
      `SELECT nombre, apellido, rut, correo, telefono, direccion
       FROM Usuarios
       WHERE id = ? LIMIT 1`,
      [idUsuario]
    );

    if (usuarios.length === 0) {
      return res.status(404).send('Usuario no encontrado');
    }

    const usuario = usuarios[0];

    res.render('usuario/perfil', { usuario });

  } catch (err) {
    console.error('Error al mostrar perfil:', err);
    res.status(500).send('Error interno del servidor');
  }
};





// Tu función
exports.verComprasCliente = async (req, res) => {
  try {
    const clienteId = req.params.id;           
    const marcaFiltro = req.query.marca || ''; 
    const categoriaFiltro = req.query.categoria || '';

    let sql = `
      SELECT 
        f.id AS facturaId,
        f.total,
        p.nombre AS producto,
        col.nombre AS color,
        t.nombre AS talla,
        ci.cantidad,
        ci.precioUnitario,
        m.nombre AS marca,
        c.nombre AS categoria
      FROM Factura f
      JOIN Ventas v ON f.id_Venta = v.id
      JOIN DetalleVentas ci ON ci.id_Venta = v.id
      JOIN productos p ON p.id = ci.id_Producto
      LEFT JOIN producto_variedades pv ON ci.id_Producto_Variedades = pv.id
      LEFT JOIN Marcas m ON p.id_Marca = m.id
      LEFT JOIN Categorias c ON p.id_Categoria = c.id
      LEFT JOIN Colores col ON pv.id_Color = col.id
      LEFT JOIN Tallas t ON pv.id_Talla = t.id
      WHERE f.id_Usuario = ?
    `;
    const params = [clienteId];

    if (marcaFiltro) {
      sql += ' AND m.nombre = ?';
      params.push(marcaFiltro);
    }
    if (categoriaFiltro) {
      sql += ' AND c.nombre = ?';
      params.push(categoriaFiltro);
    }

    sql += ' ORDER BY f.id DESC';

    const [ventas] = await pool.query(sql, params);

    // Listado único de marcas
    const [marcasRows] = await pool.query(
      `SELECT DISTINCT m.nombre AS marca
       FROM Factura f
       JOIN Ventas v ON f.id_Venta = v.id
       JOIN DetalleVentas ci ON ci.id_Venta = v.id
       JOIN productos p ON p.id = ci.id_Producto
       LEFT JOIN Marcas m ON p.id_Marca = m.id
       WHERE f.id_Usuario = ?`,
      [clienteId]
    );
    const marcas = marcasRows.map(r => r.marca || 'Sin marca');

    // Listado único de categorías
    const [categoriasRows] = await pool.query(
      `SELECT DISTINCT c.nombre AS categoria
       FROM Factura f
       JOIN Ventas v ON f.id_Venta = v.id
       JOIN DetalleVentas ci ON ci.id_Venta = v.id
       JOIN productos p ON p.id = ci.id_Producto
       LEFT JOIN Categorias c ON p.id_Categoria = c.id
       WHERE f.id_Usuario = ?`,
      [clienteId]
    );
    const categorias = categoriasRows.map(r => r.categoria || 'Sin categoría');

    res.render('admin/comprasCliente', {
      ventas,
      marcas,
      categorias,
      marcaSeleccionada: marcaFiltro,
      categoriaSeleccionada: categoriaFiltro
    });

  } catch (error) {
    console.error('❌ Error mostrando compras del cliente:', error);
    res.status(500).send('Error interno al mostrar compras del cliente');
  }
};







