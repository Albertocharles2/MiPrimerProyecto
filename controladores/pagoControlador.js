const nodemailer = require('nodemailer');
const pool = require('../config/db');
const path = require('path');

require('dotenv').config();


// Configurar el transporte con Gmail (requiere contraseña de aplicación)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER, // tu correo
    pass: process.env.EMAIL_PASS  // contraseña de aplicación
  }
});

// mostrar pagina gracia

exports.mostrarPaginaGracia = async (req, res) => {
  const idFactura = req.query.idFactura;

  const sql = 'SELECT * FROM Factura WHERE id = ?';

  const [resultados] = await pool.query(sql, [idFactura]);
    

    if (resultados.length === 0) {
      return res.status(404).send('Factura no encontrada');
    }

    const factura = resultados[0];

    // ✅ Convertir valores que necesitas a número y fecha
    factura.total = parseFloat(factura.total) || 0;
    factura.fecha = new Date(factura.fecha);

    res.render('gracia', { factura });
};

// exports mostra  factura
exports.mostrarFactura = async (req, res) => {
  const idFactura = req.params.id; // Asumiendo que la URL es /factura/:id
  const usuario = req.session.usuario || null;

  const sqlFactura = `
    SELECT * FROM Factura WHERE id = ?
  `;

  const [resultados] = await pool.query(sqlFactura, [idFactura]);
    if (err) {
      console.error('Error al obtener la factura:', err);
      return res.status(500).send('Error interno del servidor');
    }

    if (resultados.length === 0) {
      return res.status(404).send('Factura no encontrada');
    }

    const factura = resultados[0];

    // Consultar los detalles del carrito asociado (productos)
    const sqlDetalles = `
      SELECT p.nombre, dv.cantidad, (dv.cantidad * dv.precioUnitario) AS subtotal
      FROM DetalleVentas dv
      JOIN productos p ON dv.id_Producto = p.id
      WHERE dv.id_Venta = ?
    `;

    const [detalles] = await pool.query(sqlDetalles, [factura.id]);

      const subtotal = parseFloat(factura.total_neto);
      const iva = parseFloat(factura.total_iva);
      const totalConIVA = parseFloat(factura.total);

      res.render('factura', {
        factura,
        metodo: factura.metodo_pago,
        mensaje: null,
        usuario,
        carrito: detalles,
        subtotal,
        iva,
        totalConIVA
      });
    
};



//exports mostra antes de pagar
exports.verificarAntesDePagar = async (req, res) => {
  const usuario = req.session.usuario;

  if (!usuario) {
    return res.render('verificar-correo', { mensaje: null }); // Usuario no autenticado
  }

  // Verificar si el usuario tiene domicilio registrado
  const sqlDomicilio = `SELECT * FROM Direcciones WHERE id_Usuario = ? ORDER BY id DESC LIMIT 1`;
  const [direcciones] = await pool.query(sqlDomicilio, [usuario.id]);

  if (!direcciones || direcciones.length === 0) {
    // No tiene domicilio → redirigir a registro de pedido
    return res.redirect('/direccion');
  }

  const domicilio = direcciones[0]; // Tomamos el último pedido registrado

  const carritoId = req.session.carritoId;
  if (!carritoId) {
    return res.render('panel-pago', {
      carrito: [],
      usuario,
      subtotal: 0,
      totalFinal: 0,
      costoEnvio: 0,
      direcciones,
      domicilio
    });
  }

  // Obtener items del carrito
  const sqlItems = `
    SELECT ci.id_Producto, p.nombre, ci.cantidad, ci.precio_unitario, (ci.cantidad * ci.precio_unitario) AS subtotal
    FROM carrito_item ci
    JOIN productos p ON ci.id_Producto = p.id
    WHERE ci.id_Carrito = ?
  `;
  const [items] = await pool.query(sqlItems, [carritoId]);

  // Convertir los valores a número
  items.forEach(item => {
    item.precio_unitario = parseFloat(item.precio_unitario);
    item.subtotal = parseFloat(item.subtotal);
  });

  // Calcular subtotal y total final (sin recalcular IVA)
  const subtotal = items.reduce((acc, item) => acc + item.subtotal, 0);
  const totalFinal = subtotal; // IVA ya incluido en los precios

  res.render('panel-pago', {
    carrito: items,
    usuario,
    domicilio,
    direcciones,
    subtotal: subtotal.toFixed(2),
    totalFinal: totalFinal.toFixed(2),
    costoEnvio: 0
  });
};







//exports procesar el correo

exports.procesarCorreo = async (req, res) => {
  try {
    const { correo } = req.body;

    if (!correo) {
      return res.render('verificar-correo', { mensaje: 'Correo no proporcionado.' });
    }

    const sql = 'SELECT * FROM Usuarios WHERE correo = ?';
    const [resultados] = await pool.query(sql, [correo]);

    if (resultados.length > 0) {
      // Correo encontrado → redirigir al login
      res.redirect('/login');
    } else {
      // Correo no encontrado → mostrar mensaje en la misma página
      res.render('verificar-correo', { mensaje: 'Este correo no está registrado.' });
    }
  } catch (error) {
    console.error('❌ Error al verificar el correo:', error);
    res.status(500).send('Error interno del servidor.');
  }
};







// Para procesar el pago (simulación)
// Para procesar el pago (simulación)
exports.procesarPago = async (req, res) => {
  try {
    const { metodoPago, referenciaPago } = req.body;
    const carritoId = req.session.carritoId;
    const usuario = req.session.usuario;

    if (!metodoPago) return res.status(400).send('Debes seleccionar un método de pago.');
    if (!usuario || !usuario.id) return res.status(400).send('Usuario no autenticado.');
    if (!carritoId) return res.status(400).send('Carrito vacío.');

    // ✅ Obtener la primera dirección registrada del usuario
    const [direcciones] = await pool.query(
      'SELECT id FROM Direcciones WHERE id_Usuario = ? LIMIT 1',
      [usuario.id]
    );

    if (direcciones.length === 0) {
      return res.status(400).send('Debes registrar una dirección de envío antes de pagar.');
    }

    const id_Direccion = direcciones[0].id; // ← CORRECCIÓN: usar "id", no "id_Direccion"

    // 1️⃣ Obtener productos del carrito
    const sqlCarrito = `
      SELECT ci.id_Producto, ci.id_producto_variedades, p.nombre, ci.cantidad, ci.precio_unitario,
             (ci.cantidad * ci.precio_unitario) AS subtotal
      FROM carrito_item ci
      JOIN productos p ON ci.id_Producto = p.id
      WHERE ci.id_Carrito = ?
    `;
    const [items] = await pool.query(sqlCarrito, [carritoId]);
    if (items.length === 0) return res.status(400).send('Carrito vacío.');

    // 2️⃣ Calcular totales
    const total = items.reduce((acc, item) => acc + Number(item.subtotal), 0);
    const subtotal = total / 1.19;
    const ivaIncluido = total - subtotal;

    // 3️⃣ Registrar venta
    const [resultVenta] = await pool.query(
      'INSERT INTO Ventas (id_Usuario, total) VALUES (?, ?)',
      [usuario.id, total]
    );
    const idVenta = resultVenta.insertId;

    // 4️⃣ Registrar detalle de venta
    const detalles = items.map(item => [
      idVenta,
      item.id_Producto,
      item.cantidad,
      item.precio_unitario,
      item.id_producto_variedades || null
    ]);
    await pool.query(`
      INSERT INTO DetalleVentas (id_Venta, id_Producto, cantidad, precioUnitario, id_producto_variedades)
      VALUES ?
    `, [detalles]);

    // 5️⃣ Actualizar stock
    for (const item of items) {
      await pool.query('UPDATE productos SET stock = stock - ? WHERE id = ?', [item.cantidad, item.id_Producto]);
      if (item.id_producto_variedades) {
        await pool.query('UPDATE producto_variedades SET stock = stock - ? WHERE id = ?', [item.cantidad, item.id_producto_variedades]);
      }
    }

    // 6️⃣ Vaciar carrito
    await pool.query('DELETE FROM carrito_item WHERE id_Carrito = ?', [carritoId]);
    req.session.carritoId = null;

    // 7️⃣ Registrar factura
    const [resultFactura] = await pool.query(`
      INSERT INTO Factura (id_Usuario, total, total_neto, total_iva, estado, metodo_pago, id_Venta)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [usuario.id, total, subtotal, ivaIncluido, 'pagada', metodoPago, idVenta]);
    const idFactura = resultFactura.insertId;

    // 8️⃣ Registrar pago
    await pool.query(`
      INSERT INTO Pago (factura_id, monto, metodo_pago, referencia_pago)
      VALUES (?, ?, ?, ?)
    `, [idFactura, total, metodoPago, referenciaPago || null]);

    // 9️⃣ Registrar pedido usando la dirección automática
    const [resultPedido] = await pool.query(`
      INSERT INTO Pedidos (id_Usuario, id_Direccion, total, estado)
      VALUES (?, ?, ?, 'pagado')
    `, [usuario.id, id_Direccion, total]);
    const idPedido = resultPedido.insertId;

    // 🔟 Registrar detalle del pedido
    const detallesPedido = items.map(item => [
      idPedido,
      item.id_Producto,
      item.cantidad,
      item.subtotal
    ]);
    await pool.query(`
      INSERT INTO Detalle_pedido (id_Pedido, id_Producto, cantidad, subtotal)
      VALUES ?
    `, [detallesPedido]);

    // 11️⃣ Redirigir a página de gracias
    res.redirect(`/gracia?idFactura=${idFactura}&idPedido=${idPedido}`);

  } catch (err) {
    console.error('❌ Error procesando pago con pedido:', err); 
    res.status(500).send('Error interno al procesar el pago.');
  }
};



//exports mostrar factura
exports.mostrarFactura = async (req, res) => {
  try {
    const idFactura = req.params.id;

    // Obtener factura
    const [facturaResult] = await pool.query(
      'SELECT * FROM Factura WHERE id = ?',
      [idFactura]
    );
    if (!facturaResult || facturaResult.length === 0) {
      return res.status(404).send('Factura no encontrada');
    }
    const factura = facturaResult[0];

    // Obtener usuario
    const [usuarioResult] = await pool.query(
      'SELECT * FROM Usuarios WHERE id = ?',
      [factura.id_Usuario]
    );
    const usuario = usuarioResult.length > 0 ? usuarioResult[0] : null;

    // Obtener items desde DetalleVentas + variantes (LEFT JOIN para productos sin variedad)
    const [carrito] = await pool.query(
      `SELECT 
         p.id AS productoId,
         p.nombre,
         n. nombre As marca,
         c.nombre AS color,
         t.nombre AS talla,
         pv.imagen_url AS imagen,
         dv.cantidad,
         dv.precioUnitario,
         (dv.cantidad * dv.precioUnitario) AS subtotal
       FROM DetalleVentas dv
       LEFT JOIN Producto_Variedades pv ON dv.id_producto_variedades = pv.id
       LEFT JOIN productos p ON (pv.id_Producto = p.id OR dv.id_Producto = p.id)
       LEFT JOIN marcas n ON p.id_marca = n.id
       LEFT JOIN Colores c ON pv.id_Color = c.id
       LEFT JOIN Tallas t ON pv.id_Talla = t.id
       WHERE dv.id_Venta = ?`,
      [factura.id_Venta]
    );

    // Colores y conversión de números
    const coloresMap = {
      rojo: '#ff0000',
      azul: '#0000ff',
      verde: '#008000',
      negro: '#000000',
      blanco: '#ffffff',
      gris: '#808080',
      amarillo: '#ffff00',
      naranja: '#ffa500',
      morado: '#800080',
      rosa: '#ffc0cb',
      marrón: '#a52a2a',
      beige: '#f5f5dc'
    };

    carrito.forEach(item => {
      item.precioUnitario = parseFloat(item.precioUnitario) || 0;
      item.subtotal = parseFloat(item.subtotal) || 0;
      item.colorHex = coloresMap[(item.color || '').toLowerCase().trim()] || '#ccc';
      item.imagen = item.imagen || 'default.png';
      item.color = item.color || '-';
      item.talla = item.talla || '-';
    });

    // Calcular totales
    const subtotal = carrito.reduce((acc, item) => acc + item.subtotal, 0);

    // Renderizar vista
    res.render('factura', {
      factura,
      carrito,
      usuario,
      metodo: factura.metodo_pago || 'No disponible',
      subtotal,
      total: subtotal
    });

  } catch (error) {
    console.error('❌ Error mostrando factura:', error);
    res.status(500).send('Error interno al mostrar la factura');
  }
};


//enviar correo 

exports.enviarFactura = async (req, res) => {
  try {
    const { correo, idFactura } = req.body;
    if (!correo || !idFactura) {
      return res.status(400).send('Faltan datos para enviar la factura.');
    }

    const [facturaResult] = await pool.query('SELECT * FROM Factura WHERE id = ?', [idFactura]);
    if (facturaResult.length === 0) return res.status(404).send('Factura no encontrada.');
    const factura = facturaResult[0];

    const [usuarioResult] = await pool.query('SELECT * FROM Usuarios WHERE id = ?', [factura.id_Usuario]);
    if (usuarioResult.length === 0) return res.status(404).send('Usuario no encontrado.');
    const usuario = usuarioResult[0];

    const [detalles] = await pool.query(`
      SELECT 
        p.nombre,
        pv.color,
        pv.talla,
        dv.cantidad,
        dv.precioUnitario,
        (dv.cantidad * dv.precioUnitario) AS subtotal
      FROM DetalleVentas dv
      LEFT JOIN Producto_Variedades pv ON dv.id_producto_variedades = pv.id
      LEFT JOIN productos p ON (pv.id_Producto = p.id OR dv.id_Producto = p.id)
      WHERE dv.id_Venta = ?
    `, [factura.id_Venta]);
    
    // Totales
    const subtotal = detalles.reduce((acc, item) => acc + parseFloat(item.subtotal), 0);
    const iva = parseFloat(factura.total_iva) || 0;
    const total = parseFloat(factura.total) || subtotal + iva;

    // Depuración: imprimir variables clave
    console.log('Factura:', factura);
    console.log('Usuario:', usuario);
    console.log('Detalles:', detalles);
    console.log('Totales:', { subtotal, iva, total });

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.CORREO,
        pass: process.env.PASS_CORREO
      }
    });

    const html = `<p>Factura de prueba</p>`;

    await transporter.sendMail({
      from: `"Berstore" <${process.env.CORREO}>`,
      to: correo,
      subject: `Factura Electrónica #${factura.id}`,
      html
    });

    res.send(`✅ Factura enviada correctamente a ${correo}`);

  } catch (error) {
    console.error('❌ ERROR DETALLADO enviando factura:', error); // ← mostrar error real
    res.status(500).send(`Error interno al enviar la factura: ${error.message}`);
  }
};
