const pool = require('../config/db');
const express = require('express');
const router = express.Router();
const path = require('path');
const multer = require('multer');
const { soloAdmin } = require('../middlewares/authMiddleware');
const adminControlador = require('../controladores/admincontrolador');
const productoControlador = require('../controladores/productoControlador');
const usuarioControlador = require('../controladores/usuarioControlador');
const medidacontrolador =require ('../controladores/medidaControlador');
const contactoControlador =require ('../controladores/contactoControlador');
const pedidoControlador = require('../controladores/pedidoControlador');
// Configura Multer 
const storage = multer.diskStorage({
    destination: './public/uploads/',
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// RUTA CON UPLOAD
router.post('/editar/:id',soloAdmin, upload.single('archivo_imagen'), productoControlador.actualizarProductoEditar);


//ruta para agregar
router.post('/agregar/',soloAdmin, upload.single('archivo_imagen'), productoControlador.guardarProducto);
// Panel de administración protegida
router.get('/panel',soloAdmin, adminControlador.mostrarpanel);

// lista de productos (solo admin)
router.get('/admin/listar', soloAdmin, productoControlador.listarProductos);
//monstra formulario para agregar  producto
router.get ('/agregar', soloAdmin, productoControlador.mostrarFormularioAgregar);
router.post ('/agregar', soloAdmin, productoControlador.guardarProducto);
// Mostrar formulario para editar producto
router.get('/editar/:id', soloAdmin, productoControlador.mostrarFormularioEditar);
router.post('/editar/:id', soloAdmin, productoControlador.actualizarProductoEditar);


// Ejemplo: listar usuarios

router.get('/admin/usuarios', soloAdmin, usuarioControlador.mostrarListarUsuarios);

//mostrar ruta para eliminar usuario
router.post('/usuario/eliminar/:id', soloAdmin, usuarioControlador.eliminarUsuario);

//eliminar
router.post('/eliminar/:id', soloAdmin, productoControlador.eliminarProducto);

//eliminar  usuario

//rutas solo admini panel
router.get('/admin/panel', soloAdmin, productoControlador.mostrarPanel);
//rutas para contacto

router.get('/listacontacto',soloAdmin, contactoControlador.mostrarListarContactos);

// mostrar ruta para ver compras del cliente
router.get('/admin/cliente/:id/compras', soloAdmin, usuarioControlador.verComprasCliente);
// mostra ruta para ver pedidos del usuario
router.get('/admin/cliente/:id/pedidos', soloAdmin, pedidoControlador.mostrarPedidosUsuario);

// ruta para cambiar estado del pedido
router.get('/admin/pedidos/:id/detalle', soloAdmin, pedidoControlador.verDetallePedido);
router.post('/admin/pedidos/:id/cambiar-estado', soloAdmin, pedidoControlador.cambiarEstadoPedido);

// Listar variedades de un producto
router.get('/admin/lista-variedades/:id/variedades', soloAdmin, productoControlador.mostrarlistarVariedades);

// Formulario para nueva variedad
router.get('/admin/lista-variedades/:id/variedades/nueva', soloAdmin, productoControlador.mostrarFormularioVariedad);

// Guardar nueva variedad
router.post('/admin/lista-variedades/:id/variedades/nueva', soloAdmin, upload.single('imagen'), productoControlador.guardarVariedad);

// Formulario editar variedad
router.get('/admin/lista-variedades/:id/variedades/:idVariedad/editar', soloAdmin, productoControlador.mostrarEditarVariedad);

// Actualizar variedad
router.post('/admin/lista-variedades/:id/variedades/:idVariedad/editar', soloAdmin, upload.single('imagen'), productoControlador.actualizarVariedad);

// Eliminar variedad
router.get('/admin/lista-variedades/:id/variedades/:idVariedad/eliminar', soloAdmin, productoControlador.eliminarVariedad);


// Listar características de un producto
router.get('/admin/lista-caracteristicas/:id', soloAdmin, productoControlador.mostrarListaCaracteristicas);

// Formulario nueva característica
router.get('/admin/lista-caracteristicas/:id/nueva', soloAdmin, productoControlador.mostrarFormularioCaracteristica);

// Guardar nueva característica
router.post('/admin/lista-caracteristicas/:id/nueva', soloAdmin, productoControlador.guardarCaracteristica);

// Formulario editar característica
router.get('/admin/lista-caracteristicas/:id/:idCaracteristica/editar', soloAdmin, productoControlador.mostrarEditarCaracteristica);

// Actualizar característica
router.post('/admin/lista-caracteristicas/:id/:idCaracteristica/editar', soloAdmin, productoControlador.actualizarCaracteristica);

// Eliminar característica
router.get('/admin/lista-caracteristicas/:id/:idCaracteristica/eliminar', soloAdmin, productoControlador.eliminarCaracteristica);




// rutas proveedor
router.get('/admin/listar-proveedor', soloAdmin, medidacontrolador.mostrarListarProveedor);

router.get('/proveedor/agregar',soloAdmin, medidacontrolador.mostrarFormularioAgregarproveedor);
router.post('/admin/proveedor/agregar', soloAdmin, medidacontrolador.GuardarProveedor);
router.get('/proveedor',soloAdmin, medidacontrolador.mostrarListarProveedor);
router.get('/proveedor/editar/:id', soloAdmin, medidacontrolador.mostrarformularioproveedorEditar);
router.post('/admin/proveedor/editar/:id', soloAdmin, medidacontrolador.ActualizarProveedor);
router.get('/proveedor/eliminar/:id', soloAdmin, medidacontrolador.mostrarEliminarProveedor);

// rutas para categoria 
router.get('/admin/listar-categorias', soloAdmin, medidacontrolador.mostrarListarCategoria);
router.get('/categorias/agregar', soloAdmin, medidacontrolador.mostrarFormularioAgregarCategoria);
router.post('/categoria/agregar', soloAdmin, medidacontrolador.GuardarCategoria);
router.get('/categorias/editar/:id', soloAdmin, medidacontrolador.mostrarFormularioEditarCategoria);
router.post('/categoria/editar/:id', soloAdmin, medidacontrolador.ActualizarCategoriaEditar);
router.post('/categoria/eliminar/:id', soloAdmin, medidacontrolador.mostrarEliminarCategoria);


//rutas para marca
router.get('/admin/listar-marcas', soloAdmin, medidacontrolador.mostrarListarMarcas);
router.get('/marca/agregar', soloAdmin, medidacontrolador.mostrarFormularioAgregarMarca);
router.post('/marcas/agregar', soloAdmin, medidacontrolador.GuardarMarca);
 router.get('/marcas/editar/:id', soloAdmin, medidacontrolador.mostrarFormularioMarcaEditar);
router.post('/marcas/editar/:id', soloAdmin, medidacontrolador.ActualizarMarcaEditar);
router.get('/marca/eliminar', soloAdmin, medidacontrolador.mostrarEliminarMarca);

module.exports = router;


