const nodemailer = require('nodemailer');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');
const pool = require('../config/db');

exports.mostrarLogin = async (req, res) => {
  res.render('login'); // Asegúrate de tener views/login.ejs
};

exports.procesarLogin = async (req, res) => {
  try {
    let { correo, clave } = req.body;

    // 1️⃣ Validar datos
    if (!correo || !clave) {
      return res.render('login', { error: 'Correo y clave son requeridos' });
    }

    correo = correo.trim().toLowerCase();

    // 2️⃣ Buscar usuario
    const [results] = await pool.query(
      `SELECT * FROM Usuarios WHERE LOWER(correo) = ? LIMIT 1`,
      [correo]
    );

    if (results.length === 0) {
      return res.render('login', { error: 'Usuario no encontrado' });
    }

    const usuario = results[0];

    if (!(usuario.rol === 'admin' || usuario.estado === 1)) {
      return res.render('login', { error: 'Usuario inactivo' });
    }

    // 3️⃣ Comparar contraseña
    const match = await bcrypt.compare(clave, usuario.password_hash);
    if (!match) {
      return res.render('login', { error: 'Contraseña incorrecta' });
    }

    // 4️⃣ Crear sesión
    req.session.usuario = {
      id: usuario.id,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      rut: usuario.rut,
      correo: usuario.correo,
      rol: usuario.rol
    };

    // 5️⃣ Manejo de carrito
    if (req.session.token_carrito) {
      // Eliminar cualquier carrito activo previo del usuario
      await pool.query(
        `DELETE ci FROM Carrito_item ci
         JOIN Carritos c ON ci.id_Carrito = c.id
         WHERE c.id_Usuario = ? AND c.estado = 'activo'`,
        [usuario.id]
      );

      await pool.query(
        `DELETE FROM Carritos WHERE id_Usuario = ? AND estado = 'activo'`,
        [usuario.id]
      );

      // Migrar carrito anónimo al usuario
      const [carritoAnonimo] = await pool.query(
        `SELECT id FROM Carritos WHERE token_carrito = ? AND estado = 'activo'`,
        [req.session.token_carrito]
      );

      if (carritoAnonimo.length > 0) {
        const carritoId = carritoAnonimo[0].id;

        await pool.query(
          `UPDATE Carritos SET id_Usuario = ?, token_carrito = NULL WHERE id = ?`,
          [usuario.id, carritoId]
        );

       
      }

      // Eliminar token de sesión
      delete req.session.token_carrito;
    }

    // 6️⃣ Redirección según rol
    return res.redirect(usuario.rol === 'admin' ? '/admin/panel' : '/usuario/panel');

  } catch (error) {
    console.error('Error procesando login:', error);
    return res.render('login', { error: 'Error en el servidor, intente nuevamente' });
  }
};





// Enviar correo con token

// Solicitar recuperación de contraseña
exports.solicitarRecuperacion = async (req, res) => {
  try {
    const { correo } = req.body;
    if (!correo) return res.status(400).send('Debes ingresar un correo');

    // Verificar que el correo exista
    const [usuarios] = await pool.query('SELECT * FROM Usuarios WHERE correo = ?', [correo]);
    if (usuarios.length === 0) return res.status(404).send('Correo no registrado');

    // Generar token y expiración
    const token = uuidv4();
    const expiracion = moment().add(1, 'hour').format('YYYY-MM-DD HH:mm:ss');

    await pool.query(
      'INSERT INTO RecuperarPassword (correo, token, expiracion) VALUES (?, ?, ?)',
      [correo, token, expiracion]
    );

    // Enviar correo
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.CORREO, // usar variables de entorno
        pass: process.env.PASS_CORREO
      }
    });

    const enlace = `http://localhost:3000/restablecer/${token}`;
    const html = `
      <p>Haz clic en el siguiente enlace para restablecer tu contraseña:</p>
      <a href="${enlace}">${enlace}</a>
    `;

    await transporter.sendMail({
      from: `"Sistema DB" <${process.env.CORREO}>`,
      to: correo,
      subject: 'Recuperación de contraseña',
      html
    });

    res.send('📧 Correo enviado con el enlace de recuperación');
  } catch (error) {
    console.error('❌ Error en solicitarRecuperacion:', error);
    res.status(500).send('Error interno al enviar el correo de recuperación');
  }
};

// Restablecer contraseña
exports.restablecerPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password) return res.status(400).send('Contraseña requerida');

    const [tokens] = await pool.query(
      'SELECT * FROM RecuperarPassword WHERE token = ? AND expiracion > NOW()',
      [token]
    );
    if (tokens.length === 0) return res.status(400).send('Token inválido o expirado');

    const correo = tokens[0].correo;
    const hash = await bcrypt.hash(password, 10);

    await pool.query(
      'UPDATE Usuarios SET password_hash = ? WHERE correo = ?',
      [hash, correo]
    );

    // Eliminar token usado
    await pool.query('DELETE FROM RecuperarPassword WHERE token = ?', [token]);

    res.send('✅ Contraseña actualizada con éxito');
  } catch (error) {
    console.error('❌ Error en restablecerPassword:', error);
    res.status(500).send('Error interno al actualizar la contraseña');
  }
};
