const pool = require('../config/db');
const path = require('path');

// =========================
//   PROVEEDORES
// =========================

// Mostrar lista de proveedores
exports.mostrarListarProveedor = async (req, res) => {
  try {
    const [proveedores] = await pool.query('SELECT * FROM Proveedores');
    res.render('admin/listar-proveedor', { proveedores });
  } catch (err) {
    console.error(err);
    res.send('Error al obtener proveedores');
  }
};

// Mostrar formulario agregar proveedor
exports.mostrarFormularioAgregarproveedor = async (req, res) => {
  res.render('admin/formulario-proveedor', { modo: 'agregar', proveedor: {} });
};

// Guardar proveedor

exports.GuardarProveedor = async (req, res) => {
  const { nombreempresa, contacto, telefono, direccion, email } = req.body;

  if (!nombreempresa || nombreempresa.trim() === '') {
    return res.status(400).send('El nombre de la empresa es obligatorio');
  }

  try {
    await pool.query(
      'INSERT INTO Proveedores (nombreEmpresa, contacto, telefono, direccion, email) VALUES (?, ?, ?, ?, ?)',
      [nombreempresa, contacto, telefono, direccion, email]
    );
    res.redirect('admin/listar-proveedor');
  } catch (err) {
    console.error(err);
    res.send('Error al agregar proveedor');
  }
};


// Mostrar formulario editar proveedor

exports.mostrarformularioproveedorEditar = async (req, res) => {
  const { id } = req.params;

  try {
    const [resultados] = await pool.query(
      'SELECT * FROM Proveedores WHERE id = ?', 
      [id]
    );

    if (resultados.length === 0) return res.send('Proveedor no encontrado');

    // Renderiza el mismo formulario que se usa para agregar, pero en modo "editar"
    res.render('admin/formulario-proveedor', { 
      modo: 'editar', 
      proveedor: resultados[0] 
    });

  } catch (err) {
    console.error(err);
    res.send('Error al buscar proveedor');
  }
};


// Actualizar proveedor
exports.ActualizarProveedor = async (req, res) => {
  const { id } = req.params;
  const { nombreempresa, contacto, telefono, direccion, email } = req.body;
  try {
    await pool.query(
      'UPDATE Proveedores SET nombreEmpresa=?, contacto=?, telefono=?, direccion=?, email=? WHERE id=?',
      [nombreempresa, contacto, telefono, direccion, email, id]
    );
    res.redirect('/admin/listar-proveedor');
  } catch (err) {
    console.error(err);
    res.send('Error al actualizar proveedor');
  }
};

// Eliminar proveedor
exports.mostrarEliminarProveedor = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM Proveedores WHERE id = ?', [id]);
    res.redirect('/admin/listar-proveedor');
  } catch (err) {
    console.error(err);
    res.send('Error al eliminar proveedor');
  }
};

// =========================
//   MEDIDAS
// =========================
exports.mostrarlistarMedidas = async (req, res) => {
  try {
    const [medidas] = await pool.query('SELECT * FROM Medidas');
    res.render('medidas/index', { medidas });
  } catch (err) {
    console.error(err);
    res.send('Error al listar medidas');
  }
};

exports.mostrarFormularioAgregarMedidas = async (req, res) => {
  res.render('medidas/formulario', { modo: 'agregar', medida: {} });
};

exports.GuardarMedidadagregar = async (req, res) => {
  const { nombre, abreviatura } = req.body;
  try {
    await pool.query('INSERT INTO Medidas (nombre, abreviatura) VALUES (?, ?)', [nombre, abreviatura]);
    res.redirect('/admin/listar-medidas');
  } catch (err) {
    console.error(err);
    res.send('Error al guardar medida');
  }
};

exports.mostrarFormularioEditarmedidas = async (req, res) => {
  const { id } = req.params;
  try {
    const [resultados] = await pool.query('SELECT * FROM Medidas WHERE id = ?', [id]);
    if (resultados.length === 0) return res.send('Medida no encontrada');
    res.render('medidas/formulario', { modo: 'editar', medida: resultados[0] });
  } catch (err) {
    console.error(err);
    res.send('Error al buscar medida');
  }
};

exports.ActualizarMedida = async (req, res) => {
  const { id } = req.params;
  const { nombre, abreviatura } = req.body;
  try {
    await pool.query('UPDATE Medidas SET nombre = ?, abreviatura = ? WHERE id = ?', [nombre, abreviatura, id]);
    res.redirect('/admin/listar-medidas');
  } catch (err) {
    console.error(err);
    res.send('Error al actualizar medida');
  }
};

exports.eliminarmedida = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM Medidas WHERE id = ?', [id]);
    res.redirect('/medidas');
  } catch (err) {
    console.error(err);
    res.send('Error al eliminar medida');
  }
};

// =========================
//   MARCAS
// =========================
exports.mostrarListarMarcas = async (req, res) => {
  try {
    const [marcas] = await pool.query('SELECT * FROM Marcas ORDER BY id DESC');
    res.render('admin/listar-marcas', { marcas });
  } catch (err) {
    console.error(err);
    res.send('Error al listar marcas');
  }
};

exports.mostrarFormularioAgregarMarca = async (req, res) => {
  res.render('admin/formulario-marca', { modo: 'agregar', marca: {} });
};

exports.GuardarMarca = async (req, res) => {
  const { nombre, descripcion } = req.body;
  try {
    await pool.query('INSERT INTO Marcas (nombre, descripcion) VALUES (?, ?)', [nombre, descripcion]);
    res.redirect('/admin/listar-marcas');
  } catch (err) {
    console.error(err);
    res.send('Error al guardar marca');
  }
};

exports.mostrarFormularioMarcaEditar = async (req, res) => {
  const { id } = req.params;
  try {
    const [resultados] = await pool.query('SELECT * FROM Marcas WHERE id = ?', [id]);
    if (resultados.length === 0) return res.send('Marca no encontrada');
    res.render('admin/formulario-marca', { modo: 'editar', marca: resultados[0] });
  } catch (err) {
    console.error(err);
    res.send('Error al buscar marca');
  }
};

exports.ActualizarMarcaEditar = async (req, res) => {
  const { id } = req.params;
  const { nombre, descripcion } = req.body;
  try {
    await pool.query('UPDATE Marcas SET nombre = ?, descripcion = ? WHERE id = ?', [nombre, descripcion, id]);
    res.redirect('/admin/listar-marcas');
  } catch (err) {
    console.error(err);
    res.send('Error al actualizar marca');
  }
};

exports.mostrarEliminarMarca = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM Marcas WHERE id = ?', [id]);
    res.redirect('/admin/listar-marcas');
  } catch (err) {
    console.error(err);
    res.send('Error al eliminar marca');
  }
};

// =========================
//   CATEGORÍAS
// =========================

exports.mostrarListarCategoria = async (req, res) => {
  try {
    const [categorias] = await pool.query('SELECT * FROM Categorias ORDER BY id DESC');
    res.render('admin/listar-categorias', { categorias });
  } catch (err) {
    console.error(err);
    res.send('Error al listar categorías');
  }
};

exports.mostrarFormularioAgregarCategoria = async (req, res) => {
  res.render('admin/formulario-categorias', { modo: 'agregar', categoria: {} });
};

exports.GuardarCategoria = async (req, res) => {
  const { nombre, descripcion } = req.body;
  try {
    await pool.query('INSERT INTO Categorias (nombre, descripcion) VALUES (?, ?)', [nombre, descripcion]);
    res.redirect('/admin/listar-categorias');
  } catch (err) {
    console.error(err);
    res.send('Error al guardar categoría');
  }
};

exports.mostrarFormularioEditarCategoria = async (req, res) => {
  const { id } = req.params;
  try {
    const [resultados] = await pool.query('SELECT * FROM Categorias WHERE id = ?', [id]);
    if (resultados.length === 0) return res.send('Categoría no encontrada');
    res.render('admin/formulario-categorias', { modo: 'editar', categoria: resultados[0] });
  } catch (err) {
    console.error(err);
    res.send('Error al buscar categoría');
  }
};

exports.ActualizarCategoriaEditar = async (req, res) => {
  const { id } = req.params;
  const { nombre, descripcion } = req.body;
  try {
    await pool.query('UPDATE Categorias SET nombre = ?, descripcion = ? WHERE id = ?', [nombre, descripcion, id]);
    res.redirect('/admin/listar-categorias');
  } catch (err) {
    console.error(err);
    res.send('Error al actualizar categoría');
  }
};

exports.mostrarEliminarCategoria = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM Categorias WHERE id = ?', [id]);
    res.redirect('/admin/listar-categorias');
  } catch (err) {
    console.error(err);
    res.send('Error al eliminar categoría');
  }
};



// exportar
