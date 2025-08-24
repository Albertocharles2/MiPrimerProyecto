const pool = require('../config/db');

// Mostrar formulario de registro de pedido
exports.mostrarFormularioRegistrarPedido = async (req, res) => {
  try {
    if (!req.session || !req.session.usuario) {
      return res.redirect('/login'); // Redirige si no hay usuario logueado
    }

    const idUsuario = req.session.usuario.id;

    // Verificar si el usuario ya tiene un pedido/domicilio
    const [resultados] = await pool.query(
      'SELECT id FROM Pedidos WHERE id_Usuario = ?',
      [idUsuario]
    );

    if (resultados.length > 0) {
      // Ya tiene domicilio → no permitir registrar otro
      return res.redirect('/usuario/panel?mensaje=Ya tienes un domicilio registrado');
    }

    res.render('usuario/registro-pedido', { usuario: req.session.usuario, mensajeError: null });

  } catch (err) {
    console.error('Error al mostrar formulario de pedido:', err);
    res.status(500).send('Error interno.');
  }
};


// Guardar un nuevo pedido
// guardar pedido y redirigir al panel de pago
exports.guardarPedido = async (req, res) => {
  if (!req.session || !req.session.usuario) {
    return res.status(401).send('No autorizado');
  }

  const id_Usuario = req.session.usuario.id;
  const { region_envio, comuna_envio, ciudad_envio, direccion_envio, referencia_envio, telefono_envio } = req.body;

  // Validar campos obligatorios
  if (!region_envio || !comuna_envio || !ciudad_envio || !direccion_envio || !telefono_envio) {
    return res.status(400).send('Todos los campos obligatorios deben completarse.');
  }

  try {
    const sql = `
      INSERT INTO Pedidos 
      (id_Usuario, region_envio, comuna_envio, ciudad_envio, direccion_envio, referencia_envio, telefono_envio) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const [result] = await pool.query(sql, [
      id_Usuario,
      region_envio,
      comuna_envio,
      ciudad_envio,
      direccion_envio,
      referencia_envio,
      telefono_envio
    ]);

    // Determinar destino según flujo
    if (req.session.enFlujoPago) {
      delete req.session.enFlujoPago;
      return res.redirect('/carrito'); // Usuario venía de pagar
    }

    if (req.session.desdeCarrito) {
      delete req.session.desdeCarrito;
      return res.redirect('/carrito'); // Usuario venía del carrito
    }

    // Caso general
    req.session.mensajeExito = '¡Pedido registrado exitosamente!';
    res.redirect('/usuario/panel');

  } catch (error) {
    console.error('Error al registrar domicilio:', error);
    res.status(500).send('Error al registrar domicilio.');
  }
};



// Mostrar formulario para modificar un pedido existente

exports.mostrarFormularioModificarDomicilio = async (req, res) => {
  try {
    if (!req.session || !req.session.usuario) {
      return res.status(401).send('No autorizado');
    }

    const idUsuario = req.session.usuario.id;

    // Traer el pedido más reciente del usuario
    const [resultados] = await pool.query(
      `SELECT id, region_envio, comuna_envio, ciudad_envio, direccion_envio, referencia_envio, telefono_envio 
       FROM Pedidos 
       WHERE id_Usuario = ?
       ORDER BY fecha_pedido DESC
       LIMIT 1`,
      [idUsuario]
    );

    if (resultados.length === 0) {
      return res.render('usuario/editardomicilio', { pedido: null, mensajeError: 'No tienes pedidos registrados.' });
    }

    res.render('usuario/editardomicilio', { pedido: resultados[0], mensajeError: null });

  } catch (err) {
    console.error('Error al mostrar formulario de edición:', err);
    res.status(500).send('Error interno al obtener datos del pedido.');
  }
};

exports.actualizarDomicilio = async (req, res) => {
  try {
    if (!req.session || !req.session.usuario) {
      return res.status(401).send('No autorizado');
    }

    const idUsuario = req.session.usuario.id;
    const { region_envio, comuna_envio, ciudad_envio, direccion_envio, referencia_envio, telefono_envio } = req.body;

    // Actualizar el pedido más reciente del usuario
    const sqlActualizar = `
      UPDATE Pedidos SET 
        region_envio = ?, 
        comuna_envio = ?, 
        ciudad_envio = ?, 
        direccion_envio = ?, 
        referencia_envio = ?, 
        telefono_envio = ?
      WHERE id_Usuario = ?
      ORDER BY fecha_pedido DESC
      LIMIT 1
    `;

    await pool.query(sqlActualizar, [
      region_envio,
      comuna_envio,
      ciudad_envio,
      direccion_envio,
      referencia_envio,
      telefono_envio,
      idUsuario
    ]);

    res.redirect('/usuario/panel?mensaje=Domicilio actualizado correctamente');

  } catch (err) {
    console.error('Error al actualizar domicilio:', err);
    res.status(500).send('Error interno al actualizar domicilio.');
  }
};

