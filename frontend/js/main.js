/* Mi Dulce Pedido – lógica del front-end.
   Eventos, manipulación del DOM y validación de formulario (sin librerías). */
(() => {
  'use strict';

  const ESTADOS = ['Recibido', 'En preparación', 'Listo', 'Entregado'];
  const CAMPOS = ['nombre', 'contacto', 'producto', 'sabor', 'tamano', 'fechaEntrega', 'dedicatoria', 'consentimiento'];
  const LIMITE_DEDICATORIA = 60;

  const $ = (selector) => document.querySelector(selector);

  /* ---------- utilidades ---------- */

  function hoyLocal() {
    const d = new Date();
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mes}-${dia}`;
  }

  function formatearFecha(iso) {
    const [anio, mes, dia] = String(iso).split('-');
    return `${dia}/${mes}/${anio}`;
  }

  function claseEstado(estado) {
    const mapa = { 'Recibido': 'recibido', 'En preparación': 'preparacion', 'Listo': 'listo', 'Entregado': 'entregado' };
    return 'estado estado--' + (mapa[estado] || 'recibido');
  }

  function crearElemento(etiqueta, clase, texto) {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto; // textContent evita inyectar HTML
    return el;
  }

  function mostrarMensaje(el, texto, tipo) {
    el.textContent = texto;
    el.classList.remove('mensaje--error', 'mensaje--ok');
    if (texto && tipo) el.classList.add('mensaje--' + tipo);
  }

  /* ---------- validación del formulario de pedido (CA1.1, CA1.2) ---------- */

  function leerFormulario(form) {
    return {
      nombre: form.nombre.value.trim(),
      contacto: form.contacto.value.trim(),
      producto: form.producto.value,
      sabor: form.sabor.value,
      tamano: form.tamano.value,
      fechaEntrega: form.fechaEntrega.value,
      dedicatoria: form.dedicatoria.value.trim(),
      consentimiento: form.consentimiento.checked,
    };
  }

  function validar(d) {
    const e = {};
    if (!/^[\p{L}\p{N} .'-]{2,40}$/u.test(d.nombre)) {
      e.nombre = 'Escribe tu nombre de pila o un alias (2 a 40 caracteres).';
    }
    if (!/^\d{9}$/.test(d.contacto)) {
      e.contacto = 'Escribe un número telefónico de 9 dígitos.';
    }
    if (!d.producto) e.producto = 'Elige un producto de la lista.';
    if (!d.sabor) e.sabor = 'Elige un sabor de la lista.';
    if (!d.tamano) e.tamano = 'Elige un tamaño de la lista.';
    if (!d.fechaEntrega) {
      e.fechaEntrega = 'Elige la fecha de entrega.';
    } else if (d.fechaEntrega < hoyLocal()) {
      e.fechaEntrega = 'La fecha de entrega no puede ser anterior a hoy.';
    }
    if (d.dedicatoria.length > LIMITE_DEDICATORIA) {
      e.dedicatoria = `La dedicatoria admite hasta ${LIMITE_DEDICATORIA} caracteres.`;
    }
    if (!d.consentimiento) e.consentimiento = 'Marca la casilla para poder enviar tu pedido.';
    return e;
  }

  function limpiarErrores(form) {
    CAMPOS.forEach((campo) => {
      $('#error-' + campo).textContent = '';
      form[campo].removeAttribute('aria-invalid');
    });
  }

  function mostrarErrores(form, errores) {
    let primero = null;
    CAMPOS.forEach((campo) => {
      if (errores[campo]) {
        $('#error-' + campo).textContent = errores[campo];
        form[campo].setAttribute('aria-invalid', 'true');
        if (!primero) primero = form[campo];
      }
    });
    if (primero) primero.focus();
  }

  /* ---------- llamadas a la API ---------- */

  async function pedirJSON(url, opciones) {
    const respuesta = await fetch(url, opciones);
    let cuerpo = null;
    try { cuerpo = await respuesta.json(); } catch { cuerpo = null; }
    return { ok: respuesta.ok, estado: respuesta.status, cuerpo };
  }

  function enviarJSON(url, datos) {
    return pedirJSON(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos),
    });
  }

  /* ---------- hacer un pedido (HU1) ---------- */

  const formPedido = $('#form-pedido');
  const mensajePedido = $('#mensaje-pedido');
  const boleta = $('#boleta');

  $('#fechaEntrega').min = hoyLocal();

  $('#dedicatoria').addEventListener('input', (evento) => {
    $('#contador-dedicatoria').textContent = `${evento.target.value.length}/${LIMITE_DEDICATORIA}`;
  });

  formPedido.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limpiarErrores(formPedido);
    mostrarMensaje(mensajePedido, '', null);
    boleta.hidden = true;

    const datos = leerFormulario(formPedido);
    const errores = validar(datos);
    if (Object.keys(errores).length > 0) {
      mostrarErrores(formPedido, errores);
      mostrarMensaje(mensajePedido, 'Revisa los campos marcados antes de enviar.', 'error');
      return;
    }

    const boton = formPedido.querySelector('button[type="submit"]');
    boton.disabled = true;
    try {
      const r = await enviarJSON('/api/pedidos', datos);
      if (r.ok) {
        $('#boleta-codigo').textContent = r.cuerpo.codigo;
        $('#boleta-detalle').textContent = `Entrega: ${formatearFecha(r.cuerpo.fechaEntrega)}. Estado: ${r.cuerpo.estado}.`;
        boleta.hidden = false;
        formPedido.reset();
        $('#contador-dedicatoria').textContent = `0/${LIMITE_DEDICATORIA}`;
        boleta.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        cargarLista();
      } else if (r.estado === 400 && r.cuerpo && r.cuerpo.errores) {
        mostrarErrores(formPedido, r.cuerpo.errores);
        mostrarMensaje(mensajePedido, 'El servidor rechazó algunos datos. Revisa los campos marcados.', 'error');
      } else {
        mostrarMensaje(mensajePedido, 'No pudimos registrar tu pedido. Inténtalo otra vez.', 'error');
      }
    } catch {
      mostrarMensaje(mensajePedido, 'No hay conexión con el servidor. Revisa que esté encendido.', 'error');
    } finally {
      boton.disabled = false;
    }
  });

  /* ---------- consultar un pedido (HU2) ---------- */

  const formConsulta = $('#form-consulta');
  const resultado = $('#resultado-consulta');

  function mostrarResultado(contenido, esError) {
    resultado.replaceChildren();
    const caja = crearElemento('div', 'resultado__caja' + (esError ? ' resultado__caja--error' : ''));
    contenido.forEach((nodo) => caja.appendChild(nodo));
    resultado.appendChild(caja);
  }

  formConsulta.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const campo = formConsulta.codigo;
    const codigo = campo.value.trim().toUpperCase();
    $('#error-codigo').textContent = '';
    campo.removeAttribute('aria-invalid');
    resultado.replaceChildren();

    if (!codigo) {
      $('#error-codigo').textContent = 'Escribe el código de tu pedido.';
      campo.setAttribute('aria-invalid', 'true');
      campo.focus();
      return;
    }

    try {
      const r = await pedirJSON('/api/pedidos/' + encodeURIComponent(codigo));
      if (r.ok) {
        const linea1 = crearElemento('p');
        linea1.append('Estado: ', crearElemento('span', claseEstado(r.cuerpo.estado), r.cuerpo.estado));
        mostrarResultado([
          crearElemento('p', '', 'Pedido ' + r.cuerpo.codigo),
          linea1,
          crearElemento('p', '', 'Fecha de entrega: ' + formatearFecha(r.cuerpo.fechaEntrega)),
        ], false);
      } else if (r.estado === 404) {
        mostrarResultado([crearElemento('p', '', 'Pedido no encontrado. Revisa el código e inténtalo otra vez.')], true);
      } else {
        mostrarResultado([crearElemento('p', '', 'No pudimos consultar el pedido. Inténtalo otra vez.')], true);
      }
    } catch {
      mostrarResultado([crearElemento('p', '', 'No hay conexión con el servidor.')], true);
    }
  });

  /* ---------- panel del personal (HU3, HU4) ---------- */

  const lista = $('#lista-pedidos');
  const mensajePersonal = $('#mensaje-personal');

  function crearItem(pedido) {
    const item = crearElemento('li', 'pedido-item');
    item.appendChild(crearElemento('span', 'pedido-item__codigo', pedido.codigo));
    item.appendChild(crearElemento('p', 'pedido-item__detalle',
      `${pedido.producto}, entrega ${formatearFecha(pedido.fechaEntrega)}`));
    item.appendChild(crearElemento('span', claseEstado(pedido.estado), pedido.estado));

    const acciones = crearElemento('div', 'pedido-item__acciones');
    const id = 'estado-' + pedido.codigo;
    const etiqueta = crearElemento('label', 'visually-hidden', 'Nuevo estado del pedido ' + pedido.codigo);
    etiqueta.htmlFor = id;
    const select = crearElemento('select', 'form-select');
    select.id = id;
    ESTADOS.forEach((estado) => {
      const opcion = crearElemento('option', '', estado);
      opcion.value = estado;
      if (estado === pedido.estado) opcion.selected = true;
      select.appendChild(opcion);
    });
    const boton = crearElemento('button', 'btn btn-outline-primary', 'Guardar estado');
    boton.type = 'button';
    boton.addEventListener('click', () => cambiarEstado(pedido.codigo, select.value, boton));
    acciones.append(etiqueta, select, boton);
    item.appendChild(acciones);
    return item;
  }

  async function cargarLista() {
    try {
      const r = await pedirJSON('/api/pedidos');
      lista.replaceChildren();
      if (!r.ok) {
        mostrarMensaje(mensajePersonal, 'No pudimos cargar la lista de pedidos.', 'error');
        return;
      }
      if (r.cuerpo.length === 0) {
        lista.appendChild(crearElemento('li', 'lista__vacio', 'Todavía no hay pedidos. Registra el primero desde el formulario.'));
        return;
      }
      r.cuerpo.forEach((pedido) => lista.appendChild(crearItem(pedido)));
    } catch {
      mostrarMensaje(mensajePersonal, 'No hay conexión con el servidor.', 'error');
    }
  }

  async function cambiarEstado(codigo, estado, boton) {
    boton.disabled = true;
    try {
      const r = await enviarJSON(`/api/pedidos/${encodeURIComponent(codigo)}/estado`, { estado });
      if (r.ok) {
        mostrarMensaje(mensajePersonal, `Pedido ${codigo} actualizado a "${r.cuerpo.estado}".`, 'ok');
        await cargarLista();
      } else if (r.estado === 400) {
        mostrarMensaje(mensajePersonal, 'Ese estado no está permitido.', 'error');
      } else if (r.estado === 404) {
        mostrarMensaje(mensajePersonal, 'Ese pedido ya no existe. Actualiza la lista.', 'error');
      } else {
        mostrarMensaje(mensajePersonal, 'No pudimos guardar el estado. Inténtalo otra vez.', 'error');
      }
    } catch {
      mostrarMensaje(mensajePersonal, 'No hay conexión con el servidor.', 'error');
    } finally {
      boton.disabled = false;
    }
  }

  $('#btn-actualizar').addEventListener('click', () => {
    mostrarMensaje(mensajePersonal, '', null);
    cargarLista();
  });

  cargarLista();
})();
