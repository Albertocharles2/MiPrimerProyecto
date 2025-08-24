const pool = require('../config/db');

// Mostrar formulario de contacto
exports.mostrarFormulario = async (req, res) => {
  const mensaje = req.session.mensaje || null;
  delete req.session.mensaje;
  res.render('contacto', { mensaje }); // Asegúrate que exista views/contacto.ejs
};

// Enviar mensaje de contacto

exports.enviarMensaje = async (req, res) => {
  try {
    const { nombre, correo, telefono, asunto, mensaje } = req.body;
    const id_Usuario = req.session.usuario ? req.session.usuario.id : null;

    // Validación simple
    if (!nombre || !correo || !mensaje) {
      return res.render('contacto', { 
        mensajeError: 'Por favor completa los campos requeridos', 
        mensajeExito: null 
      });
    }

    const sql = `
      INSERT INTO Contactos (id_Usuario, nombre, correo, telefono, asunto, mensaje)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    const valores = [id_Usuario, nombre, correo, telefono, asunto, mensaje];

    await pool.query(sql, valores);

    // Mensaje de éxito
    res.render('contacto', { 
      mensajeExito: 'Mensaje enviado con éxito', 
      mensajeError: null 
    });

  } catch (error) {
    console.error('❌ Error al guardar mensaje:', error);
    res.render('contacto', { 
      mensajeError: 'Error al enviar mensaje, inténtalo nuevamente', 
      mensajeExito: null 
    });
  }
};
// Listar todos los contactos en panel admin
exports.mostrarListarContactos = async (req, res) => {
  try {
    const sql = 'SELECT * FROM Contactos ORDER BY id DESC';
    const [contactos] = await pool.query(sql);
    res.render('admin/listas-contactos', { contactos });
  } catch (error) {
    console.error('❌ Error al obtener contactos:', error);
    res.status(500).send('Error al obtener contactos');
  }
};

