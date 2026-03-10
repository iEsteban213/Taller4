/* ================================================
   local.js — Sistema de Inventario
   Manejo de: Usuarios, Sesión, Productos, Roles
   Persistencia: localStorage
   ================================================ */

/* ============================================================
   DATOS INICIALES — Usuarios predefinidos
   Roles: "admin" puede crear/editar/eliminar
          "vendedor" solo puede ver y buscar
   ============================================================ */
const USUARIOS_DEFAULT = [
  { id: 1, nombre: "Administrador", email: "admin@inventario.com", password: "admin123", rol: "admin" },
  { id: 2, nombre: "Vendedor Demo",  email: "vendedor@inventario.com", password: "vendedor123", rol: "vendedor" }
];

const PRODUCTOS_DEFAULT = [
  { id: 1, nombre: "Hamburguesa", descripcion: "Deliciosa hamburguesa con papas fritas", precio: 30000, stock: 50, imagen: "https://th.bing.com/th/id/R.c691ed37c9ce3040c3ebd2892e88870c?rik=QUBcFflN%2b9oqPQ&pid=ImgRaw&r=0" },
  { id: 2, nombre: "Pizza",       descripcion: "Pizza artesanal con ingredientes frescos",  precio: 45000, stock: 30, imagen: "https://www.ocu.org/-/media/ocu/images/home/alimentacion/alimentos/pizzas_selector_1600x900.jpg" },
  { id: 3, nombre: "Pasta",       descripcion: "Pasta italiana con salsa de tomate",        precio: 25000, stock: 40, imagen: "https://cdn.shopify.com/s/files/1/2538/5286/products/Spaghetti-with-Meat-Sauce-Recipe-1-1200_787x787.jpg" },
  { id: 4, nombre: "Perro",       descripcion: "Perro caliente con todos los complementos", precio: 22000, stock: 60, imagen: "https://th.bing.com/th/id/OIP.2QjcuwsTimAImo8WSQdTdAHaFp?rs=1&pid=ImgDetMain" },
  { id: 5, nombre: "Burrito",     descripcion: "Burrito mexicano con frijoles y aguacate",  precio: 25000, stock: 35, imagen: "https://th.bing.com/th/id/R.1a7d6f0af7be590eb4e27d96ce3530e5?rik=eiCcb%2f%2b9TYNzXQ&pid=ImgRaw&r=0" }
];

/* ============================================================
   HELPERS DE localStorage
   ============================================================ */

/** Retorna los usuarios guardados, o los predefinidos si no hay */
function getUsuarios() {
  const data = localStorage.getItem('inventario_usuarios');
  if (!data) {
    localStorage.setItem('inventario_usuarios', JSON.stringify(USUARIOS_DEFAULT));
    return USUARIOS_DEFAULT;
  }
  return JSON.parse(data);
}

/** Guarda el array de usuarios */
function saveUsuarios(usuarios) {
  localStorage.setItem('inventario_usuarios', JSON.stringify(usuarios));
}

/** Retorna los productos guardados, o los predefinidos si no hay */
function getProductos() {
  const data = localStorage.getItem('inventario_productos');
  if (!data) {
    localStorage.setItem('inventario_productos', JSON.stringify(PRODUCTOS_DEFAULT));
    return PRODUCTOS_DEFAULT;
  }
  return JSON.parse(data);
}

/** Guarda el array de productos */
function saveProductos(productos) {
  localStorage.setItem('inventario_productos', JSON.stringify(productos));
}

/** Retorna el usuario de sesión activa, o null */
function getSesion() {
  const data = sessionStorage.getItem('inventario_sesion');
  return data ? JSON.parse(data) : null;
}

/** Guarda el usuario en sesión */
function setSesion(usuario) {
  sessionStorage.setItem('inventario_sesion', JSON.stringify(usuario));
}

/** Elimina la sesión activa */
function cerrarSesion() {
  sessionStorage.removeItem('inventario_sesion');
  window.location.href = 'login.html';
}

/** Genera un ID único incremental para productos */
function generarId(lista) {
  if (lista.length === 0) return 1;
  return Math.max(...lista.map(p => p.id)) + 1;
}

/* ============================================================
   GUARD — Proteger páginas que requieren sesión
   Llama a esta función al inicio de cada página protegida
   ============================================================ */
function requireAuth() {
  const sesion = getSesion();
  if (!sesion) {
    window.location.href = 'login.html';
    return null;
  }
  return sesion;
}

/** Verifica si el usuario es admin, si no redirige o bloquea UI */
function esAdmin() {
  const sesion = getSesion();
  return sesion && sesion.rol === 'admin';
}

/* ============================================================
   TOPBAR — Inyectar nombre de usuario y rol en el navbar
   ============================================================ */
function inyectarUsuarioTopbar() {
  const sesion = getSesion();
  if (!sesion) return;

  const spanNombre = document.getElementById('topbar-usuario-nombre');
  const spanRol    = document.getElementById('topbar-usuario-rol');
  if (spanNombre) spanNombre.textContent = sesion.nombre;
  if (spanRol)    spanRol.textContent    = sesion.rol.toUpperCase();
}

/* ============================================================
   TOAST — Notificaciones flotantes
   ============================================================ */
function mostrarToast(mensaje, tipo = 'success') {
  // Crear contenedor si no existe
  let cont = document.getElementById('toast-container');
  if (!cont) {
    cont = document.createElement('div');
    cont.id = 'toast-container';
    cont.style.cssText = 'position:fixed;top:20px;right:20px;z-index:9999;';
    document.body.appendChild(cont);
  }

  const colores = { success: '#1cc88a', danger: '#e74a3b', warning: '#f6c23e', info: '#36b9cc' };
  const iconos  = { success: 'check-circle', danger: 'times-circle', warning: 'exclamation-triangle', info: 'info-circle' };

  const toast = document.createElement('div');
  toast.style.cssText = `
    background:#fff; border-left:4px solid ${colores[tipo]};
    padding:14px 20px; margin-bottom:10px; border-radius:4px;
    box-shadow:0 4px 12px rgba(0,0,0,0.15); display:flex; align-items:center;
    gap:10px; min-width:280px; animation: slideIn .3s ease;
    font-family:'Nunito',sans-serif; font-size:14px; color:#5a5c69;
  `;
  toast.innerHTML = `
    <i class="fas fa-${iconos[tipo]}" style="color:${colores[tipo]};font-size:1.1rem;"></i>
    <span>${mensaje}</span>
  `;

  cont.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity .3s'; setTimeout(() => toast.remove(), 300); }, 3000);
}

/* ============================================================
   MÓDULO: LOGIN
   ============================================================ */
function iniciarLogin() {
  // Si ya hay sesión, ir directo al listado
  if (getSesion()) { window.location.href = 'listado-pro.html'; return; }

  const btnLogin   = document.getElementById('btn-login');
  const inputEmail = document.getElementById('exampleInputEmail');
  const inputPass  = document.getElementById('exampleInputPassword');
  const mensajeErr = document.getElementById('login-error');

  if (!btnLogin) return;

  btnLogin.addEventListener('click', function(e) {
    e.preventDefault();
    const email = inputEmail.value.trim();
    const pass  = inputPass.value.trim();

    if (!email || !pass) {
      mostrarError(mensajeErr, 'Por favor completa todos los campos.');
      return;
    }

    const usuarios = getUsuarios();
    const usuario  = usuarios.find(u => u.email === email && u.password === pass);

    if (!usuario) {
      mostrarError(mensajeErr, 'Credenciales incorrectas. Verifica tu email y contraseña.');
      inputPass.value = '';
      return;
    }

    setSesion(usuario);
    mostrarToast(`¡Bienvenido, ${usuario.nombre}!`, 'success');
    setTimeout(() => { window.location.href = 'listado-pro.html'; }, 800);
  });

  // Enter en password también loguea
  inputPass && inputPass.addEventListener('keydown', e => { if (e.key === 'Enter') btnLogin.click(); });
}

function mostrarError(el, msg) {
  if (!el) return;
  el.textContent = msg;
  el.style.display = 'block';
  setTimeout(() => { el.style.display = 'none'; }, 4000);
}

/* ============================================================
   MÓDULO: REGISTRO
   ============================================================ */
function iniciarRegistro() {
  const form = document.getElementById('form-registro');
  if (!form) return;

  form.addEventListener('submit', function(e) {
    e.preventDefault();
    const nombre   = document.getElementById('reg-nombre').value.trim();
    const email    = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value.trim();
    const rol      = document.getElementById('reg-rol').value;
    const errEl    = document.getElementById('registro-error');

    if (!nombre || !email || !password || !rol) {
      mostrarError(errEl, 'Completa todos los campos.');
      return;
    }

    const usuarios = getUsuarios();
    if (usuarios.find(u => u.email === email)) {
      mostrarError(errEl, 'Ya existe una cuenta con ese email.');
      return;
    }

    const nuevo = { id: generarId(usuarios), nombre, email, password, rol };
    usuarios.push(nuevo);
    saveUsuarios(usuarios);

    mostrarToast('Cuenta creada exitosamente. ¡Ya puedes iniciar sesión!', 'success');
    setTimeout(() => { window.location.href = 'login.html'; }, 1200);
  });
}

/* ============================================================
   IMÁGENES PREDEFINIDAS POR PRODUCTO
   ============================================================ */
const IMAGENES_PRODUCTO = {
  "Hamburguesa": { precio: 30000, url: "https://th.bing.com/th/id/R.c691ed37c9ce3040c3ebd2892e88870c?rik=QUBcFflN%2b9oqPQ&pid=ImgRaw&r=0" },
  "Pizza":       { precio: 45000, url: "https://www.ocu.org/-/media/ocu/images/home/alimentacion/alimentos/pizzas_selector_1600x900.jpg" },
  "Pasta":       { precio: 25000, url: "https://cdn.shopify.com/s/files/1/2538/5286/products/Spaghetti-with-Meat-Sauce-Recipe-1-1200_787x787.jpg" },
  "Perro":       { precio: 22000, url: "https://th.bing.com/th/id/OIP.2QjcuwsTimAImo8WSQdTdAHaFp?rs=1&pid=ImgDetMain" },
  "Burrito":     { precio: 25000, url: "https://th.bing.com/th/id/R.1a7d6f0af7be590eb4e27d96ce3530e5?rik=eiCcb%2f%2b9TYNzXQ&pid=ImgRaw&r=0" },
  "Tacos":       { precio: 26000, url: "https://th.bing.com/th/id/R.d50b293e5d2de51d349691db78f71f8c?rik=FfttXcgxjuqR%2fQ&pid=ImgRaw&r=0" },
  "Pollo":       { precio: 35000, url: "https://th.bing.com/th/id/OIP.IAza-1yPPvzA55qlI0VqvQHaF7?w=744&h=595&rs=1&pid=ImgDetMain" },
  "Chuzo":       { precio: 22000, url: "https://th.bing.com/th/id/R.c0d3de5bd13edcc5323d074e4ba8f864?rik=lFbTsZF0ESAN5w&pid=ImgRaw&r=0" },
  "Sanchipapa":  { precio: 20000, url: "https://1.bp.blogspot.com/-6lKIIVq3CXw/WK8raCAD-gI/AAAAAAABMnI/5VoCplTPogASfSZS5XzIFZizMBZ8yO8bQCLcB/s1600/salchipapa%2Bcolombiana.png" },
  "Picada":      { precio: 65000, url: "https://cdn.colombia.com/gastronomia/2016/06/21/picada-colombiana-2990.jpg" }
};

/* ============================================================
   MÓDULO: CREAR / EDITAR PRODUCTO
   ============================================================ */
function iniciarFormProducto() {
  const sesion = requireAuth();
  if (!sesion) return;
  inyectarUsuarioTopbar();

  // Si es vendedor, redirigir al listado (no puede crear)
  if (sesion.rol === 'vendedor') {
    mostrarToast('Acceso denegado. Solo los administradores pueden crear productos.', 'danger');
    setTimeout(() => { window.location.href = 'listado-pro.html'; }, 1200);
    return;
  }

  const selectProducto = document.getElementById('productos-select');
  const imagenMostrada = document.getElementById('imagen-pro');
  const precioInput    = document.getElementById('precio-pro');
  const stockInput     = document.getElementById('stock-pro');
  const descInput      = document.getElementById('desc-pro');
  const btnCrear       = document.getElementById('btn-crear-producto');
  const tituloForm     = document.getElementById('titulo-form');

  // ¿Estamos editando?
  const params = new URLSearchParams(window.location.search);
  const editId = params.get('edit') ? parseInt(params.get('edit')) : null;

  if (editId) {
    // Modo edición: precargar datos
    const productos = getProductos();
    const prod = productos.find(p => p.id === editId);
    if (prod) {
      if (tituloForm) tituloForm.textContent = 'Editar Producto';
      if (btnCrear)   btnCrear.textContent   = 'Guardar Cambios';

      // Precargar select si coincide
      if (selectProducto) {
        const opt = Array.from(selectProducto.options).find(o => o.value === prod.nombre);
        if (opt) { selectProducto.value = prod.nombre; }
      }
      if (imagenMostrada) imagenMostrada.src = prod.imagen;
      if (precioInput)    precioInput.value  = prod.precio;
      if (stockInput)     stockInput.value   = prod.stock;
      if (descInput)      descInput.value    = prod.descripcion;
    }
  }

  // Cambio en select → actualizar imagen y precio
  if (selectProducto) {
    selectProducto.addEventListener('change', () => {
      const data = IMAGENES_PRODUCTO[selectProducto.value];
      if (data) {
        if (imagenMostrada) { imagenMostrada.src = data.url; }
        if (precioInput)    { precioInput.value  = data.precio; }
      }
    });
  }

  // Botón crear/guardar
  if (btnCrear) {
    btnCrear.addEventListener('click', function() {
      const nombre      = selectProducto ? selectProducto.value : '';
      const precio      = precioInput    ? parseFloat(precioInput.value) : 0;
      const stock       = stockInput     ? parseInt(stockInput.value)    : 0;
      const descripcion = descInput      ? descInput.value.trim()        : '';
      const imagen      = imagenMostrada ? imagenMostrada.src            : '';

      if (!nombre || nombre === 'Seleccionar un producto') {
        mostrarToast('Selecciona un producto del listado.', 'warning'); return;
      }
      if (!precio || precio <= 0) {
        mostrarToast('El precio debe ser mayor a 0.', 'warning'); return;
      }
      if (stock < 0) {
        mostrarToast('El stock no puede ser negativo.', 'warning'); return;
      }

      const productos = getProductos();

      if (editId) {
        // PUT — Actualizar producto existente
        const idx = productos.findIndex(p => p.id === editId);
        if (idx !== -1) {
          productos[idx] = { ...productos[idx], nombre, precio, stock, descripcion, imagen };
          saveProductos(productos);
          mostrarToast('Producto actualizado correctamente.', 'success');
          setTimeout(() => { window.location.href = 'listado-pro.html'; }, 900);
        }
      } else {
        // POST — Crear nuevo producto
        const nuevo = { id: generarId(productos), nombre, precio, stock, descripcion, imagen };
        productos.push(nuevo);
        saveProductos(productos);
        mostrarToast('Producto creado exitosamente.', 'success');

        // Limpiar form
        if (selectProducto)    selectProducto.value   = 'Seleccionar un producto';
        if (precioInput)       precioInput.value       = '';
        if (stockInput)        stockInput.value        = '';
        if (descInput)         descInput.value         = '';
        if (imagenMostrada)    imagenMostrada.src       = 'https://m.media-amazon.com/images/I/61XV8PihCwL._SY250_.jpg';
      }
    });
  }

  // Logout
  configurarLogout();
}

/* ============================================================
   MÓDULO: LISTADO DE PRODUCTOS
   ============================================================ */
function iniciarListado() {
  const sesion = requireAuth();
  if (!sesion) return;
  inyectarUsuarioTopbar();

  const tbody      = document.querySelector('#tabla-productos tbody');
  const buscador   = document.getElementById('buscador-producto');
  const btnCrearTop = document.getElementById('btn-ir-crear');

  // Si es vendedor, ocultar botón de crear
  if (sesion.rol === 'vendedor' && btnCrearTop) {
    btnCrearTop.style.display = 'none';
  }

  let productos = getProductos();
  let filtro    = '';

  /** Renderiza la tabla con el array recibido */
  function renderTabla(lista) {
    if (!tbody) return;
    tbody.innerHTML = '';

    if (lista.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-4">No se encontraron productos.</td></tr>`;
      return;
    }

    lista.forEach((prod, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${i + 1}</td>
        <td><strong>${prod.nombre}</strong></td>
        <td class="text-muted" style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${prod.descripcion}</td>
        <td>$${Number(prod.precio).toLocaleString('es-CO')}</td>
        <td>
          <span class="badge badge-${prod.stock > 10 ? 'success' : prod.stock > 0 ? 'warning' : 'danger'}">
            ${prod.stock} uds.
          </span>
        </td>
        <td>
          <img src="${prod.imagen}" alt="${prod.nombre}"
            style="width:50px;height:50px;object-fit:cover;border-radius:6px;cursor:pointer;"
            onclick="verImagenGrande('${prod.imagen}','${prod.nombre}')">
        </td>
        <td>
          ${sesion.rol === 'admin' ? `
            <a href="crear-pro.html?edit=${prod.id}" class="btn btn-sm btn-warning mr-1" title="Editar">
              <i class="fas fa-edit"></i>
            </a>
            <button class="btn btn-sm btn-danger" onclick="eliminarProducto(${prod.id})" title="Eliminar">
              <i class="fas fa-trash"></i>
            </button>
          ` : `<span class="badge badge-secondary">Solo lectura</span>`}
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  /** Filtra y renderiza */
  function filtrarYRenderizar() {
    const lista = filtro
      ? productos.filter(p =>
          p.nombre.toLowerCase().includes(filtro) ||
          p.descripcion.toLowerCase().includes(filtro) ||
          String(p.precio).includes(filtro)
        )
      : productos;
    renderTabla(lista);
  }

  // Buscador en tiempo real
  if (buscador) {
    buscador.addEventListener('input', () => {
      filtro = buscador.value.trim().toLowerCase();
      filtrarYRenderizar();
    });
  }

  // Render inicial
  filtrarYRenderizar();
  configurarLogout();
}

/* ============================================================
   ELIMINAR PRODUCTO — DELETE (llamada desde HTML)
   ============================================================ */
function eliminarProducto(id) {
  if (!esAdmin()) {
    mostrarToast('Sin permisos para eliminar productos.', 'danger');
    return;
  }

  if (!confirm('¿Estás seguro de que deseas eliminar este producto? Esta acción no se puede deshacer.')) return;

  let productos = getProductos();
  productos = productos.filter(p => p.id !== id);
  saveProductos(productos);
  mostrarToast('Producto eliminado.', 'danger');

  // Recargar tabla
  setTimeout(() => { location.reload(); }, 600);
}

/* ============================================================
   VER IMAGEN GRANDE — Modal simple
   ============================================================ */
function verImagenGrande(url, nombre) {
  let modal = document.getElementById('modal-imagen');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-imagen';
    modal.style.cssText = `
      position:fixed;inset:0;background:rgba(0,0,0,0.75);
      display:flex;align-items:center;justify-content:center;z-index:9999;cursor:pointer;
    `;
    modal.innerHTML = `
      <div style="background:#fff;border-radius:12px;padding:20px;max-width:500px;text-align:center;">
        <img id="modal-img-src" src="" alt="" style="max-width:100%;border-radius:8px;margin-bottom:12px;">
        <p id="modal-img-nombre" style="font-weight:700;font-family:'Nunito',sans-serif;"></p>
        <button onclick="document.getElementById('modal-imagen').style.display='none'"
          class="btn btn-secondary btn-sm">Cerrar</button>
      </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', e => { if (e.target === modal) modal.style.display = 'none'; });
  }
  document.getElementById('modal-img-src').src         = url;
  document.getElementById('modal-img-nombre').textContent = nombre;
  modal.style.display = 'flex';
}

/* ============================================================
   LOGOUT — Conectar botón de cerrar sesión
   ============================================================ */
function configurarLogout() {
  const btnLogout = document.getElementById('btn-logout');
  if (btnLogout) {
    btnLogout.addEventListener('click', e => { e.preventDefault(); cerrarSesion(); });
  }
}

/* ============================================================
   AUTO-INIT — Detectar en qué página estamos y ejecutar
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const pagina = window.location.pathname.split('/').pop();

  if (pagina === 'login.html' || pagina === '')  iniciarLogin();
  if (pagina === 'register.html')                iniciarRegistro();
  if (pagina === 'crear-pro.html')               iniciarFormProducto();
  if (pagina === 'listado-pro.html')             iniciarListado();
});
