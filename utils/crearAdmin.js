const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function crearAdmin() {
  // Conexión a la base de datos
  const conexion = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',         // tu contraseña de MySQL
    database: 'Tiendadb' // tu base de datos
  });

  console.log('✅ Conectado a MySQL');

  // Datos del administrador
  const admin = {
    nombre: 'Admin',
    apellido: 'Principal',
    rut: '12345678-9',
    correo: 'admin@berstore.com',
    telefono: '987654321',
    direccion: 'Oficina central',
    rol: 'admin',
    password: 'cha2025' // contraseña en texto plano
  };

  try {
    // Verificar si ya existe por correo o RUT
    const [existente] = await conexion.query(
      'SELECT * FROM Usuarios WHERE correo = ? OR rut = ?',
      [admin.correo, admin.rut]
    );

    if (existente.length > 0) {
      console.log('⚠️ El administrador ya existe');
      return;
    }

    // Hashear la contraseña
    const password_hash = await bcrypt.hash(admin.password, 10);

    // Insertar en la tabla
    await conexion.query(
      `INSERT INTO Usuarios (nombre, apellido, rut, correo, telefono, direccion, password_hash, rol) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [admin.nombre, admin.apellido, admin.rut, admin.correo, admin.telefono, admin.direccion, password_hash, admin.rol]
    );

    console.log('✅ Administrador registrado correctamente');

  } catch (error) {
    console.error('❌ Error al registrar administrador:', error);
  } finally {
    await conexion.end();
    console.log('✅ Conexión cerrada');
  }
}

// Ejecutar la función
crearAdmin().catch(console.error);
