const path = require('path');
const pool= require('../config/db');






//mostrar producto por categoria
exports.mostrarPorNombreCategoria = async (req, res) => {
  const nombreCategoria = req.params.nombreCategoria;

  try {
    // Obtener todas las categorías para mostrar menú y buscar id
    const [categorias] = await pool.query('SELECT id, nombre FROM Categorias');

    // Buscar la categoría que coincida (ignorando mayúsculas)
    const categoriaActual = categorias.find(c => c.nombre.toLowerCase() === nombreCategoria.toLowerCase());

    if (!categoriaActual) {
      return res.status(404).send('Categoría no encontrada');
    }

    // Obtener productos que pertenecen a esa categoría
    const [productos] = await pool.query(
      'SELECT * FROM Productos WHERE id_Categoria = ?',
      [categoriaActual.id]
    );

    res.render('categorias', {
      productos,
      categorias,
      categoria: categoriaActual.nombre
    
    });
  } catch (error) {
    console.error('Error al cargar productos por categoría:', error);
    res.status(500).send('Error al cargar productos');
  }
};







// Mostrar todos los productos (público)


exports.listarProductospublico = async (req, res) => {
  try {
    // Obtener productos con nombre de categoría y marca
    const [productos] = await pool.query(`
      SELECT p.*, c.nombre AS categoriaNombre,
       ma.nombre AS marcaNombre, 
       me.nombre AS medidaNombre,
      me.abreviatura AS medidaAbreviatura
      FROM productos p
      LEFT JOIN categorias c ON p.id_Categoria = c.id
      LEFT JOIN marcas ma ON p.id_Marca = ma.id
      LEFT JOIN medidas me ON p.id_Medida = me.id
    `);

    // Obtener categorías
    const [categorias] = await pool.query('SELECT * FROM categorias');

    // Obtener carritoId de sesión
    const carritoId = req.session.carritoId;
    let totalCarrito = 0;

    if (carritoId) {
      const [rows] = await pool.query(
        `SELECT SUM(cantidad) AS total FROM carrito_item WHERE id_Carrito = ?`,
        [carritoId]
      );
      totalCarrito = rows[0].total || 0;
    }

    // Renderizar la vista pública
    res.render('tiendas', {
      productos,
      categorias,
      totalCarrito
    });

  } catch (err) {
    console.error('❌ Error al obtener productos/categorías/carrito:', err);
    res.status(500).send('Error interno del servidor');
  }
};

  




// Eexportar vistacategorías
exports.vistaVentas = async (req, res) => {
  try {
    // Obtener productos y categorías
    const [productos] = await pool.query('SELECT * FROM productos');
    const [categorias] = await pool.query('SELECT id, nombre FROM Categorias');

    // Puedes agregar totalCarrito si lo usas
    res.render('tiendas', {
      productos,
      categorias,
      totalCarrito: 0 // ← o lo que corresponda si usas carrito
    });
  } catch (error) {
    console.error('Error cargando productos o categorías:', error);
    res.status(500).send('Error al cargar productos o categorías');
  }
};



// Panel de administración
exports.mostrarPanel = async (req, res) => {
    const [productos] = await pool.query('SELECT * FROM productos');
    res.render('admin/panel', { productos });
};
//rutas para mostrar listar pproducto admin
exports.listarProductos = async (req, res) => {
  const [productos] = await pool.query('SELECT * FROM productos');
  res.render('admin/listar', { productos });
};






// Mostrar formulario para agregar producto
exports.mostrarFormularioAgregar = async (req, res) => {
  res.render('admin/formulario', { producto: null });
};

// Guardar producto nuevo
exports.guardarProducto = async (req, res) => {
  try {
    const {
      nombre, cantidad, peso,
      descripcion, precio, precioVenta, precio_oferta,
      stock, id_Proveedor, id_Categoria, id_Medida, id_Marca,
      tipo_imagen, url_imagen
    } = req.body;

    if (!nombre || !id_Marca || !precioVenta) {
      return res.status(400).send('Faltan datos obligatorios');
    }

    let imagen_url = '';
    if (tipo_imagen === 'local' && req.file) {
      imagen_url = '/uploads/' + req.file.filename;
    } else if (tipo_imagen === 'web') {
      imagen_url = url_imagen;
    }

    const sql = `INSERT INTO Productos 
      (nombre, cantidad, peso, descripcion, precio, precioVenta, precio_oferta, stock, id_Proveedor, id_Categoria, id_Medida, id_Marca, imagen_url, tipo_imagen) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    await pool.query(sql, [
      nombre, cantidad, peso, descripcion, precio,
      precioVenta, precio_oferta, stock, id_Proveedor, id_Categoria, id_Medida, id_Marca,
      imagen_url, tipo_imagen
    ]);

    res.redirect('/admin/listar');
  } catch (error) {
    console.error('❌ Error al insertar producto:', error);
    res.status(500).send('Error en base de datos');
  }
};

// Mostrar formulario para editar producto
exports.mostrarFormularioEditar = async (req, res) => {
  try {
    const id = req.params.id;
    const [resultados] = await pool.query('SELECT * FROM Productos WHERE id = ?', [id]);

    if (resultados.length === 0) {
      return res.status(404).send('Producto no encontrado');
    }

    res.render('admin/formulario', { producto: resultados[0] });
  } catch (error) {
    console.error('❌ Error al mostrar formulario de edición:', error);
    res.status(500).send('Error interno');
  }
};



// Actualizar producto
// Actualizar producto usando pool y async/await
exports.actualizarProductoEditar = async (req, res) => {
  const id = req.params.id;

  let {
    nombre, cantidad, peso,
    descripcion, precio, precioVenta, precio_oferta,
    stock, id_Proveedor, id_Categoria, id_Medida, id_Marca,
    tipo_imagen, url_imagen
  } = req.body;

  try {
    let imagen_url = '';

    // Determinar la imagen
    if (tipo_imagen === 'archivo' && req.file) {
      imagen_url = '/uploads/' + req.file.filename;
      console.log('📸 Imagen subida desde archivo:', imagen_url);
    } else if (tipo_imagen === 'url') {
      imagen_url = url_imagen;
      console.log('🌐 Imagen por URL:', imagen_url);
    } else {
      // Mantener imagen anterior
      const [rows] = await pool.query('SELECT imagen_url FROM Productos WHERE id = ?', [id]);
      imagen_url = rows[0]?.imagen_url || '';
      console.log('📷 Manteniendo imagen anterior:', imagen_url);
    }

    // Actualizar producto
    const sql = `
      UPDATE Productos SET
        nombre=?, cantidad=?, peso=?, descripcion=?, precio=?,
        precioVenta=?, precio_oferta=?, stock=?, id_Proveedor=?, id_Categoria=?, id_Medida=?, id_Marca=?,
        imagen_url=?, tipo_imagen=?
      WHERE id=?`;

    const valores = [
      nombre, cantidad, peso, descripcion, precio,
      precioVenta, precio_oferta, stock, id_Proveedor, id_Categoria, id_Medida, id_Marca,
      imagen_url, tipo_imagen, id
    ];

    await pool.query(sql, valores);
 
    res.redirect('/admin/listar');

  } catch (error) {
    console.error('❌ Error actualizando producto:', error);
    res.status(500).send('Error actualizando producto');
  }
};


// Eliminar producto
exports.eliminarProducto = async (req, res) => {
  const id = req.params.id;
  console.log('❌ Intentando eliminar producto ID:', id);

  try {
    // 1️⃣ Eliminar referencias en carrito_item
    await pool.query('DELETE FROM Carrito_item WHERE id_Producto = ?', [id]);

    // 2️⃣ Eliminar referencias en Producto_Variedades
    await pool.query('DELETE FROM Producto_Variedades WHERE id_Producto = ?', [id]);

    // 3️⃣ Eliminar referencias en DetalleVentas
    await pool.query('DELETE FROM DetalleVentas WHERE id_Producto = ?', [id]);

    // 4️⃣ Eliminar referencias en Producto_Caracteristicas
    await pool.query('DELETE FROM Producto_Caracteristicas WHERE id_Producto = ?', [id]);

    // 5️⃣ Finalmente, eliminar el producto
    await pool.query('DELETE FROM Productos WHERE id = ?', [id]);

    console.log(`✅ Producto ID ${id} eliminado correctamente`);
    res.redirect('/admin/listar');

  } catch (error) {
    console.error('❌ Error al eliminar producto:', error);

    // Mensaje más claro si la foreign key falla
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).send('No se puede eliminar el producto porque tiene referencias en otras tablas.');
    }

    return res.status(500).send('Error interno');
  }
};





//ver producto

exports.verProducto = async (req, res) => {
  const idProducto = req.params.id;
  const carritoId = req.session.carritoId;

  try {
    // 1️⃣ Consulta principal del producto con categoría y marca
    const [resultado] = await pool.query(
      `SELECT 
          p.id, p.nombre, p.descripcion, p.precio, p.precioVenta, p.precio_oferta, 
          p.stock, p.imagen_url, p.tipo_imagen, p.peso,
          c.nombre AS categoriaNombre,
          m.nombre AS marcaNombre
       FROM Productos p
       LEFT JOIN Categorias c ON p.id_Categoria = c.id
       LEFT JOIN Marcas m ON p.id_Marca = m.id
       WHERE p.id = ?`,
      [idProducto]
    );

    if (resultado.length === 0) return res.status(404).send('Producto no encontrado');

    const producto = resultado[0];

    // Capitalizar primera letra
    producto.marcaNombre = producto.marcaNombre
      ? producto.marcaNombre.charAt(0).toUpperCase() + producto.marcaNombre.slice(1)
      : null;
    producto.categoriaNombre = producto.categoriaNombre
      ? producto.categoriaNombre.charAt(0).toUpperCase() + producto.categoriaNombre.slice(1)
      : null;

    // 2️⃣ Características
    const [caracteristicas] = await pool.query(
      `SELECT nombre_caracteristica, valor_caracteristica
       FROM Producto_Caracteristicas
       WHERE id_Producto = ?`,
      [idProducto]
    );

    // 3️⃣ Consultar variedades con colores y tallas desde tablas separadas
    const [variedadesRaw] = await pool.query(
      `SELECT pv.id, pv.stock, pv.precio, pv.imagen_url, 
              c.nombre AS color, c.codigo_hex AS colorHex, 
              t.nombre AS talla
       FROM Producto_Variedades pv
       LEFT JOIN Colores c ON pv.id_Color = c.id
       LEFT JOIN Tallas t ON pv.id_Talla = t.id
       WHERE pv.id_Producto = ?`,
      [idProducto]
    );

    // Arrays únicos de colores y tallas
    const colores = [...new Set(variedadesRaw.map(v => v.color))];
    const tallas = [...new Set(variedadesRaw.map(v => v.talla))];

    // 4️⃣ Total de productos en carrito
    let totalCarrito = 0;
    if (carritoId) {
      const [resCantidad] = await pool.query(
        `SELECT SUM(cantidad) AS total FROM carrito_item WHERE id_Carrito = ?`,
        [carritoId]
      );
      totalCarrito = resCantidad[0].total || 0;
    }

    // 5️⃣ Renderizar vista
    res.render('productodetalle', {
      producto,
      caracteristicas,
      colores,
      variedades: variedadesRaw,
      tallas,
      totalCarrito,
      usuario: req.session.usuario || null
    });

  } catch (error) {
    console.error('Error al obtener el producto:', error);
    res.status(500).send('Error interno del servidor');
  }
};





//buscar producto por nombre  o marca
exports.buscarProductos = async (req, res) => {
  const busqueda = req.query.q;

  if (!busqueda) {
    return res.render('resultados', { productos: [], termino: '' });
  }

  try {
    const sql = `
      SELECT p.id, p.cantidad, p.peso, p.descripcion, p.precio, p.precioVenta, p.precio_oferta, 
             p.id_Proveedor, p.id_Categoria, p.id_Medida, p.id_Marca, p.imagen_url, p.tipo_imagen,
             m.nombre AS marca
      FROM productos p
      LEFT JOIN marcas m ON p.id_Marca = m.id
      WHERE p.nombre LIKE ? OR m.nombre LIKE ?
    `;
    const parametros = [`%${busqueda}%`, `%${busqueda}%`];

    const [resultados] = await pool.query(sql, parametros);

    res.render('resultados', { productos: resultados, termino: busqueda });
  } catch (error) {
    console.error('❌ Error al buscar productos:', error);
    res.status(500).send('Error interno al buscar productos.');
  }
};




// Listar variedades con ID del producto
exports.mostrarlistarVariedades = async (req, res) => {
  const idProducto = req.params.id;
  try {
    const [resultadoProducto] = await pool.query('SELECT * FROM Productos WHERE id = ?', [idProducto]);
    if (!resultadoProducto.length) return res.status(404).send('Producto no encontrado');
    const producto = resultadoProducto[0];

    // Traer variedades con id_Producto
    const [variedades] = await pool.query('SELECT *, id_Producto FROM Producto_Variedades WHERE id_Producto = ?', [idProducto]);

    res.render('admin/lista-variedades', { producto, variedades });
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al obtener variedades');
  }
};


// Mostrar formulario nueva variedad
exports.mostrarFormularioVariedad = (req, res) => {
  const idProducto = req.params.id;
  res.render('admin/formulario-variedades', { idProducto, variedad: null });
};

// Guardar nueva variedad
exports.guardarVariedad = async (req, res) => {
  const { color, talla, stock, precio } = req.body;
  const imagen = req.file ? req.file.filename : null;
  const idProducto = req.params.id;

  await pool.query(
    `INSERT INTO Producto_Variedades (id_Producto, id_Color, id_Talla, stock, precio, imagen_url)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [idProducto, color, talla, stock, precio, imagen]
  );

  res.redirect(`/admin/lista-variedades/${idProducto}/variedades`);
};

// Mostrar formulario edición
exports.mostrarEditarVariedad = async (req, res) => {
  const { id, idVariedad } = req.params;
  const [resultado] = await pool.query('SELECT * FROM Producto_Variedades WHERE id = ?', [idVariedad]);
  if (!resultado.length) return res.status(404).send('Variedad no encontrada');

  res.render('admin/formulario-variedades', { idProducto: id, variedad: resultado[0] });
};

// Actualizar variedad
exports.actualizarVariedad = async (req, res) => {
  const { id_Color, id_Talla, stock, precio } = req.body;
  const { id, idVariedad } = req.params;
  const imagen = req.file ? req.file.filename : null;

  let sql = 'UPDATE Producto_Variedades SET id_Color=?, id_Talla=?, stock=?, precio=?';
  const params = [id_Color, id_Talla, stock, precio];

  if (imagen) {
    sql += ', imagen_url=?';
    params.push(imagen);
  }

  sql += ' WHERE id=?';
  params.push(idVariedad);

  await pool.query(sql, params);
  res.redirect(`/admin/lista-variedades/${id}/variedades`);
};

// Eliminar variedad
exports.eliminarVariedad = async (req, res) => {
  const { id, idVariedad } = req.params;
  await pool.query('DELETE FROM Producto_Variedades WHERE id = ?', [idVariedad]);
  res.redirect(`/admin/lista-variedades/${id}/variedades`);
};




// Listar características

// Listar características
exports.mostrarListaCaracteristicas = async (req, res) => {
  const idProducto = req.params.id;
  try {
    const [resultadoProducto] = await pool.query('SELECT * FROM Productos WHERE id = ?', [idProducto]);
    if (!resultadoProducto.length) return res.status(404).send('Producto no encontrado');

    const producto = resultadoProducto[0];
    const [caracteristicas] = await pool.query('SELECT * FROM Producto_Caracteristicas WHERE id_Producto = ?', [idProducto]);

    res.render('admin/lista-caracteristicas', { producto, caracteristicas });
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al obtener características');
  }
};

// Mostrar formulario nueva característica
exports.mostrarFormularioCaracteristica = (req, res) => {
  const idProducto = req.params.id;
  res.render('admin/formulario-caracteristicas', { idProducto, caracteristica: null });
};

// Guardar característica
exports.guardarCaracteristica = async (req, res) => {
  const idProducto = req.params.id;
  const { nombre_caracteristica, valor_caracteristica } = req.body;

  await pool.query(
    'INSERT INTO Producto_Caracteristicas (id_Producto, nombre_caracteristica, valor_caracteristica) VALUES (?, ?, ?)',
    [idProducto, nombre_caracteristica, valor_caracteristica]
  );

  res.redirect(`/admin/lista-caracteristicas/${idProducto}`);
};

// Mostrar formulario editar
exports.mostrarEditarCaracteristica = async (req, res) => {
  const { id, idCaracteristica } = req.params;
  const [resultados] = await pool.query('SELECT * FROM Producto_Caracteristicas WHERE id = ?', [idCaracteristica]);
  if (!resultados.length) return res.status(404).send('Característica no encontrada');

  res.render('admin/formulario-caracteristicas', { idProducto: id, caracteristica: resultados[0] });
};

// Actualizar característica
exports.actualizarCaracteristica = async (req, res) => {
  const { id, idCaracteristica } = req.params;
  const { nombre_caracteristica, valor_caracteristica } = req.body;

  await pool.query(
    'UPDATE Producto_Caracteristicas SET nombre_caracteristica = ?, valor_caracteristica = ? WHERE id = ?',
    [nombre_caracteristica, valor_caracteristica, idCaracteristica]
  );

  res.redirect(`/admin/lista-caracteristicas/${id}`);
};

// Eliminar característica
exports.eliminarCaracteristica = async (req, res) => {
  const { id, idCaracteristica } = req.params;

  await pool.query('DELETE FROM Producto_Caracteristicas WHERE id = ?', [idCaracteristica]);
  res.redirect(`/admin/lista-caracteristicas/${id}`);
};







