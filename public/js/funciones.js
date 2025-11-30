/**
 * funciones.js - Sistema de Interfaz y Animaciones
 * Maneja animaciones visuales, menú de usuario, filtros y búsqueda
 */

// ===== SISTEMA DE ANIMACIONES =====
class AnimacionesManager {
  constructor() {
    this.inicializar();
  }

  inicializar() {
    this.animarCarrito();
    this.configurarMenuCuenta();
  }

  // Animar carrito al agregar productos
  animarCarrito() {
    const carrito = document.querySelector('.carrito');
    if (!carrito) return;

    document.addEventListener('submit', e => {
      if (e.target.action && e.target.action.includes('agregar-carrito')) {
        carrito.classList.add('carrito-animado');
        setTimeout(() => carrito.classList.remove('carrito-animado'), 600);
      }
    });
  }

  // Configurar menú de usuario
  configurarMenuCuenta() {
    const btnCuenta = document.getElementById('btnCuenta');
    const menuCuenta = document.getElementById('menuCuenta');

    if (!btnCuenta || !menuCuenta) return;

    btnCuenta.addEventListener('click', e => {
      e.stopPropagation();
      menuCuenta.classList.toggle('mostrar');
      btnCuenta.classList.toggle('activo');
    });

    // Cerrar menú al hacer clic fuera
    document.addEventListener('click', e => {
      if (!btnCuenta.contains(e.target) && !menuCuenta.contains(e.target)) {
        menuCuenta.classList.remove('mostrar');
        btnCuenta.classList.remove('activo');
      }
    });

    // Cerrar menú con tecla Escape
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        menuCuenta.classList.remove('mostrar');
        btnCuenta.classList.remove('activo');
      }
    });
  }
}

// ===== SISTEMA DE INTERFAZ =====
class InterfazManager {
  constructor() {
    this.inicializar();
  }

  inicializar() {
    this.configurarFiltros();
    this.configurarBusqueda();
    this.configurarAnimacionesEntrada();
  }

  // ===== FILTROS LATERALES =====
  configurarFiltros() {
    const btnFiltros = document.getElementById('btnFiltros');
    const barraLateral = document.getElementById('barraLateral');
    const btnCerrar = document.getElementById('btnCerrar');
    const overlay = this.crearOverlay();

    if (btnFiltros && barraLateral) {
      btnFiltros.addEventListener('click', () => {
        barraLateral.classList.toggle('oculto');
        overlay.classList.toggle('activo');
        document.body.classList.toggle('filtros-abiertos');
      });
    }

    if (btnCerrar) {
      btnCerrar.addEventListener('click', () => {
        barraLateral?.classList.add('oculto');
        overlay.classList.remove('activo');
        document.body.classList.remove('filtros-abiertos');
      });
    }

    overlay.addEventListener('click', () => {
      barraLateral?.classList.add('oculto');
      overlay.classList.remove('activo');
      document.body.classList.remove('filtros-abiertos');
    });
  }

  crearOverlay() {
    let overlay = document.querySelector('.filtros-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'filtros-overlay';
      overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.5);
        z-index: 999;
        opacity: 0;
        visibility: hidden;
        transition: all 0.3s ease;
      `;
      document.body.appendChild(overlay);
    }

    if (!document.querySelector('#overlay-styles')) {
      const style = document.createElement('style');
      style.id = 'overlay-styles';
      style.textContent = `
        .filtros-overlay.activo { opacity: 1 !important; visibility: visible !important; }
        body.filtros-abiertos { overflow: hidden; }
      `;
      document.head.appendChild(style);
    }

    return overlay;
  }

  // ===== BÚSQUEDA EN TIEMPO REAL =====
  configurarBusqueda() {
    const input = document.querySelector('input[name="q"]');
    if (!input) return;

    let timeoutId;
    input.addEventListener('input', e => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => this.filtrarProductos(e.target.value), 300);
    });
  }

  filtrarProductos(termino) {
    const productos = document.querySelectorAll('.producto-card');
    const t = termino.toLowerCase();

    productos.forEach(producto => {
      const nombre = producto.querySelector('.producto-nombre')?.textContent.toLowerCase() || '';
      const descripcion = producto.querySelector('.producto-descripcion')?.textContent.toLowerCase() || '';

      if (nombre.includes(t) || descripcion.includes(t) || termino === '') {
        producto.style.display = 'block';
        producto.style.animation = 'fadeIn 0.3s ease';
      } else {
        producto.style.display = 'none';
      }
    });
  }

  // ===== ANIMACIONES DE ENTRADA =====
  configurarAnimacionesEntrada() {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.animation = 'slideInUp 0.6s ease forwards';
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.producto-card').forEach(card => {
      card.style.opacity = '0';
      card.style.transform = 'translateY(20px)';
      observer.observe(card);
    });

    if (!document.querySelector('#animaciones-styles')) {
      const style = document.createElement('style');
      style.id = 'animaciones-styles';
      style.textContent = `
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
      `;
      document.head.appendChild(style);
    }
  }
}

// ===== INICIALIZACIÓN GLOBAL =====
document.addEventListener('DOMContentLoaded', () => {
  window.animacionesManager = new AnimacionesManager();
  window.interfazManager = new InterfazManager();
  console.log('🛍️ funciones.js inicializado correctamente');
});

// ===== FUNCIONES GLOBALES =====
function agregarAlCarrito(nombre, precio, id = Date.now()) {
  if (window.animacionesManager) window.animacionesManager.animarCarrito();
}

function vaciarCarrito() {
  console.log('Vaciar carrito - manejado por backend');
}

// ===== FILTROS LATERALES CON ANIMACIÓN =====
configurarFiltros() 
  const btnFiltros = document.getElementById('btnFiltros');
  const barraLateral = document.getElementById('barraLateral');
  const btnCerrar = document.getElementById('btnCerrar');
  const overlay = this.crearOverlay();

  if (btnFiltros && barraLateral) {
    btnFiltros.addEventListener('click', () => {
      barraLateral.classList.add('mostrar'); // animar entrada
      barraLateral.classList.remove('oculto'); 
      overlay.classList.add('activo');
      document.body.classList.add('filtros-abiertos');
    });
  }

  if (btnCerrar) {
    btnCerrar.addEventListener('click', () => {
      barraLateral.classList.remove('mostrar');
      barraLateral.classList.add('oculto'); // animar salida
      overlay.classList.remove('activo');
      document.body.classList.remove('filtros-abiertos');
    });
  }

  // Cerrar con overlay
  overlay.addEventListener('click', () => {
    barraLateral.classList.remove('mostrar');
    barraLateral.classList.add('oculto');
    overlay.classList.remove('activo');
    document.body.classList.remove('filtros-abiertos');
  });


  // Mostrar / ocultar menú de cuenta
const btnCuenta = document.getElementById('btnCuenta');
const menuCuenta = document.getElementById('menuCuenta');

btnCuenta.addEventListener('click', () => {
  menuCuenta.classList.toggle('mostrar');
});

// Cerrar menú al hacer clic afuera
document.addEventListener('click', (e) => {
  if (!btnCuenta.contains(e.target) && !menuCuenta.contains(e.target)) {
    menuCuenta.classList.remove('mostrar');
  }
});





