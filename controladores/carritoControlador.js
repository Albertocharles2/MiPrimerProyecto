const { v4: uuidv4 } = require('uuid');
const pool =require ('../config/db');
const path = require('path');



// agregar al carrito


exports.agregarAlCarrito = async (req, res) => {
  try {
    const carritoId = req.carritoId;
    const productoId = parseInt(req.params.id);
    let { id_Producto_Variedades, cantidad = 1 } = req.body || {};

    // Convertir valores a número o null
    id_Producto_Variedades = id_Producto_Variedades ? parseInt(id_Producto_Variedades) : null;
    cantidad = parseInt(cantidad);

    // Buscar producto
    const [resultados] = await pool.query('SELECT * FROM productos WHERE id = ?', [productoId]);
    if (resultados.length === 0) return res.status(404).send('Producto no encontrado');
    const producto = resultados[0];
    const precio = producto.precio_oferta > 0 ? producto.precio_oferta : producto.precioVenta;

    // Cargar variedades del producto
    const [variedades] = await pool.query(
      'SELECT * FROM producto_variedades WHERE id_Producto = ?',
      [productoId]
    );

    // Extraer colores y tallas únicos
    const colores = [...new Set(variedades.map(v => v.color))];
    const tallas = [...new Set(variedades.map(v => v.talla))];

    // Cargar características
    const [caracteristicas] = await pool.query(
      'SELECT * FROM producto_caracteristicas WHERE id_Producto = ?',
      [productoId]
    );

    // Verificar stock general del producto
    if (producto.stock <= 0) {
      return res.render('productodetalle', { 
        producto, 
        error: 'Producto sin stock', 
        totalCarrito: req.session.totalCarrito || 0, 
        variedades,
        colores,
        tallas,
        caracteristicas
      });
    }

    // Si hay variedades y no se seleccionó ninguna
    if (variedades.length > 0 && !id_Producto_Variedades) {
      return res.render('productodetalle', {
        producto,
        error: 'Debes seleccionar una variedad antes de agregar al carrito',
        totalCarrito: req.session.totalCarrito || 0,
        variedades,
        colores,
        tallas,
        caracteristicas
      });
    }

    // Revisar si ya existe en carrito
    let query = 'SELECT id, cantidad FROM carrito_item WHERE id_Carrito = ? AND id_Producto = ?';
    let params = [carritoId, productoId];

    if (id_Producto_Variedades !== null) {
      query += ' AND id_Producto_Variedades = ?';
      params.push(id_Producto_Variedades);
    } else {
      query += ' AND id_Producto_Variedades IS NULL';
    }

    const [items] = await pool.query(query, params);

    if (items.length > 0) {
      // Actualizar cantidad
      const nuevaCantidad = items[0].cantidad + cantidad;
      await pool.query('UPDATE carrito_item SET cantidad = ? WHERE id = ?', [nuevaCantidad, items[0].id]);
    } else {
      // Insertar nuevo ítem
      await pool.query(
        'INSERT INTO carrito_item (id_Carrito, id_Producto, id_Producto_Variedades, cantidad, precio_unitario) VALUES (?, ?, ?, ?, ?)',
        [carritoId, productoId, id_Producto_Variedades, cantidad, precio]
      );
    }

    // Actualizar total del carrito
    const [totalItems] = await pool.query('SELECT SUM(cantidad) as total FROM carrito_item WHERE id_Carrito = ?', [carritoId]);
    req.session.totalCarrito = totalItems[0].total || 0;

    res.redirect(req.get('referer') || '/');

  } catch (error) {
    console.error('Error al agregar al carrito:', error);
    res.status(500).send('Error al agregar el producto al carrito');
  }
};






// Ver carrito
exports.verCarrito = async (req, res) => {
  try {
    const carritoId = req.carritoId; // Asignado por tu middleware

    if (!carritoId) {
      return res.render('carrito', {
        carrito: [],
        subtotal: 0,
        pesoTotalCarrito: 0,
        totalFinal: 0,
        usuario: req.session.usuario || null
      });
    }

    const sql = `
      SELECT 
        ci.id_Producto, 
        p.nombre, 
        COALESCE(pv.imagen_url, p.imagen_url) AS imagen,
        ci.cantidad, 
        ci.precio_unitario, 
        p.peso,
        pv.color, 
        pv.talla, 
        m.nombre AS marca
      FROM carrito_item ci
      JOIN productos p ON ci.id_Producto = p.id
      LEFT JOIN producto_variedades pv ON ci.id_Producto_Variedades = pv.id
      LEFT JOIN Marcas m ON p.id_Marca = m.id
      WHERE ci.id_Carrito = ?
    `;

    const [items] = await pool.query(sql, [carritoId]);

    let pesoTotal = 0;

    const carrito = items.map(item => {
      const subtotal = parseFloat(item.precio_unitario) * item.cantidad;
      const subtotalPeso = parseFloat(item.peso) * item.cantidad;
      pesoTotal += subtotalPeso;

      return {
        idProducto: item.id_Producto,
        nombre: item.nombre,
        imagen: item.imagen,
        cantidad: item.cantidad,
        precio: parseFloat(item.precio_unitario),
        subtotal: subtotal.toFixed(2),
        peso: parseFloat(item.peso),
        subtotalPeso: subtotalPeso.toFixed(2),
        color: item.color || '-',
        talla: item.talla || '-',
        marca: item.marca || 'Sin marca'
      };
    });

    const subtotal = carrito.reduce((acc, item) => acc + parseFloat(item.subtotal), 0).toFixed(2);

    res.render('carrito', {
      carrito,
      subtotal: parseFloat(subtotal),
      pesoTotalCarrito: pesoTotal.toFixed(2),
      totalFinal: parseFloat(subtotal), // Total final = subtotal
      usuario: req.session.usuario || null
    });

  } catch (err) {
    console.error('❌ Error al ver carrito:', err);
    res.status(500).send('Error interno al mostrar el carrito');
  }
};










// Vaciar carrito
exports.vaciarCarrito = async (req, res) => {
  const carritoId = req.carritoId; // Asignado por carritoMiddleware

  if (!carritoId) {
    return res.redirect('/carrito');
  }


  // Eliminar todos los items del carrito actual
  await pool.query('DELETE FROM carrito_item WHERE id_Carrito = ?', [carritoId]);
    if (err) {
      console.error('Error al vaciar carrito:', err);
      return res.status(500).send('Error al vaciar carrito');
    }

    res.redirect('/carrito');

};


// actualizar
exports.actualizarCantidad = async (req, res) => {
  try {
    const idProducto = req.body.idProducto || req.body.idproducto;
    const accion = req.body.accion;
    const carritoId = req.carritoId;

    if (!idProducto || idProducto.trim() === '' || !accion) {
      return res.status(400).send({ error: 'Datos incompletos' });
    }

    // Obtener cantidad actual
    const sqlCantidad = 'SELECT cantidad FROM carrito_item WHERE id_Carrito = ? AND id_Producto = ?';
    const [resultados] = await pool.query(sqlCantidad, [carritoId, idProducto]);

    if (resultados.length === 0) {
      return res.status(404).send({ error: 'Producto no encontrado en el carrito' });
    }

    let cantidad = resultados[0].cantidad;

    if (accion === 'sumar') cantidad++;
    else if (accion === 'restar') cantidad--;

    if (cantidad <= 0) {
      // Eliminar producto del carrito
      const sqlEliminar = 'DELETE FROM carrito_item WHERE id_Carrito = ? AND id_Producto = ?';
      await pool.query(sqlEliminar, [carritoId, idProducto]);
      return res.redirect('/carrito');
    }

    // Actualizar cantidad
    const sqlActualizar = 'UPDATE carrito_item SET cantidad = ? WHERE id_Carrito = ? AND id_Producto = ?';
    await pool.query(sqlActualizar, [cantidad, carritoId, idProducto]);

    return res.redirect('/carrito');

  } catch (err) {
    console.error('❌ Error actualizando cantidad:', err);
    return res.status(500).send({ error: 'Error interno al actualizar la cantidad' });
  }
};
