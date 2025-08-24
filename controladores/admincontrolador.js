const pool = require('../config/db');
const bcrypt = require('bcryptjs');



// Mostrar panel del administrador
exports.mostrarpanel = (req, res) => {
  if (!req.session.adminId) return res.redirect('/admin/login');
  res.render('admin/panel');
};

// Ver lista de clientes
exports.listaClientes = async (req, res) => {
  try {
    const [clientes] = await pool.query('SELECT * FROM Clientes');
    res.render('admin/listaClientes', { clientes });
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al obtener clientes');
  }
};

// Eliminar un cliente
exports.eliminarCliente = async (req, res) => {
  const clienteId = req.params.id;

  try {
    // Eliminar cuenta primero por la relación FK
    await pool.query('DELETE FROM Cuentas_Cliente WHERE id_cliente = ?', [clienteId]);
    // Luego eliminar el cliente
    await pool.query('DELETE FROM Clientes WHERE id = ?', [clienteId]);

    res.redirect('/admin/clientes');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error al eliminar cliente');
  }
};
