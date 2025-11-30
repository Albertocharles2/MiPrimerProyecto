const pool = require('../config/db');

   // registrar direccion
   exports.FormularioRegistrarDireccion = (req, res) => {
    res.render("usuario/registro-domicilio", { usuario: req.session?.usuario || null, mensajeError: null });
  };

  
// Guardar dirección
exports.GuardarDireccion = async (req, res) => {
  try {
    const idUsuario = req.session.usuario?.id; // id del usuario en sesión
    const { calle, ciudad, region, codigo_postal, pais, telefono } = req.body;

    if (!idUsuario) {
      return res.status(401).render("registro-domicilio", { 
        usuario: null, 
        mensajeError: "Debes iniciar sesión" 
      });
    }

    await pool.query(
      `INSERT INTO Direcciones (id_Usuario, calle, ciudad, region, codigo_postal, pais, telefono)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [idUsuario, calle, ciudad, region, codigo_postal, pais, telefono]
    );

    res.redirect("/usuario/panel");

  } catch (error) {
    console.error("Error al guardar dirección:", error);

    if (error.code === "ER_DUP_ENTRY") {
      // Caso: ya existe una dirección para ese usuario
      return res.status(400).render("registro-domicilio", {
        usuario: req.session.usuario,
        mensajeError: "Ya tienes una dirección registrada"
      });
    }

    res.status(500).render("registro-domicilio", { 
      usuario: req.session.usuario,
      mensajeError: "Error al registrar la dirección, inténtalo más tarde" 
    });
  }
};


// editar direccion

// Mostrar formulario de edición
exports.mostrarEditarDireccion = async (req, res) => {
  const idUsuario = req.session.usuario?.id;

  if (!idUsuario) {
    return res.status(401).render('registro-domicilio', { 
      usuario: null, 
      mensajeError: 'Debes iniciar sesión' 
    });
  }

  try {
    const [direccion] = await pool.query(
      'SELECT * FROM Direcciones WHERE id_Usuario = ?',
      [idUsuario]
    );

    if (!direccion[0]) {
      return res.redirect('/usuario/registrar-domicilio'); // Si no hay domicilio registrado
    }

    res.render('usuario/editar-domicilio', { usuario: req.session.usuario, direccion: direccion[0] });

  } catch (error) {
    console.error(error);
    res.status(500).send('Error al cargar la dirección');
  }
};

// Guardar cambios del domicilio
exports.actualizarDireccion = async (req, res) => {
  const idUsuario = req.session.usuario?.id;
  const { calle, ciudad, region, codigo_postal, pais, telefono } = req.body;

  if (!idUsuario) {
    return res.status(401).render('registro-domicilio', { 
      usuario: null, 
      mensajeError: 'Debes iniciar sesión' 
    });
  }

  try {
    await pool.query(`
      UPDATE Direcciones
      SET calle = ?, ciudad = ?, region = ?, codigo_postal = ?, pais = ?, telefono = ?
      WHERE id_Usuario = ?
    `, [calle, ciudad, region, codigo_postal, pais, telefono, idUsuario]);

    res.redirect('/usuario/panel');

  } catch (error) {
    console.error(error);
    res.status(500).send('Error al actualizar la dirección');
  }
};



// Mostrar todos los pedidos al admin
exports.mostrarPedidosUsuario = async (req, res) => {
  try {
    const [pedidos] = await pool.query(`
      SELECT 
        p.id AS pedido_id,
        p.fecha,
        CAST(p.total AS DECIMAL(10,2)) AS total,  -- <-- convertir a número
        p.estado,
        u.nombre AS nombre_usuario,
        u.correo AS correo_usuario,
        d.calle,
        d.ciudad,
        d.region,
        d.pais,
        d.codigo_postal,
        d.telefono
      FROM Pedidos p
      LEFT JOIN Usuarios u ON p.id_Usuario = u.id
      LEFT JOIN Direcciones d ON p.id_Direccion = d.id
      ORDER BY p.fecha DESC
    `);

    // Opcional: asegurar que total sea number en JavaScript
    pedidos.forEach(p => {
      p.total = Number(p.total);
    });

    res.render('admin/pedidos-cliente', { pedidos });
  } catch (error) {
    console.error('Error al cargar pedidos:', error);
    res.status(500).send('Error interno al cargar pedidos');
  }
};




// Cambiar estado de un pedido
exports.cambiarEstadoPedido = async (req, res) => {
  const { id } = req.params;         // ID del pedido
  const { estado } = req.body;       // Nuevo estado enviado desde el formulario

  const estadosValidos = ['pendiente','pagado','enviado','entregado'];
  if (!estadosValidos.includes(estado)) {
    return res.status(400).send('Estado inválido');
  }

  try {
    const [resultado] = await pool.query(`
      UPDATE Pedidos 
      SET estado = ? 
      WHERE id = ?
    `, [estado, id]);

    if (resultado.affectedRows === 0) {
      return res.status(404).send('Pedido no encontrado');
    }

    res.redirect('/admin/pedidos-estado');

  } catch (error) {
    console.error('Error al actualizar estado del pedido:', error);
    res.status(500).send('Error interno al actualizar el pedido');
  }
};



// Ver detalle de un pedid solo admin
exports.verDetallePedido = async (req, res) => {
  try {
    const idPedido = req.params.id;

    const [detalles] = await pool.query(`
      SELECT 
          pe.id AS pedido_id,
          pe.fecha,
          pe.estado,
          pr.nombre AS producto,
          dp.cantidad,
          dp.subtotal
      FROM Detalle_pedido dp
      INNER JOIN Pedidos pe ON dp.id_Pedido = pe.id
      INNER JOIN Productos pr ON dp.id_Producto = pr.id
      WHERE pe.id = ?`, [idPedido]);

    if (detalles.length === 0) {
      // No hay detalle para ese pedido
      return res.render('admin/detalle-pedido', { detalles: [], pedido: null });
    }

    // envío el pedido completo y sus líneas
    res.render('admin/detalle-pedido', { detalles, pedido: detalles[0] });
  } catch (error) {
    console.error("Error en verDetallePedido:", error);
    res.status(500).send("Error al cargar detalle del pedido");
  }
};


// ver pedido usuario
exports.verPedidosUsuarioActivos = async (req, res) => {
  if (!req.session.usuario) {
    return res.redirect('/login'); // usuario no logueado
  }

  const usuarioId = req.session.usuario.id; // acceso seguro al ID

  try {
    const [pedidos] = await pool.query(
      `SELECT id, fecha, total, estado
       FROM Pedidos
       WHERE id_Usuario = ? 
       AND estado IN ('pendiente', 'pagado', 'enviado')
       ORDER BY fecha DESC`,
      [usuarioId]
    );

    res.render('usuario/pedido-activos', { pedidos });
  } catch (error) {
    console.error(error);
    res.status(500).send("Error al cargar historial de pedidos");
  }
};


