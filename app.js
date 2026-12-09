(() => {
  const IMAGENES_CATEGORIA = {
    Estudio: "assets/img/Banner-Estudio.jpg",
    Networking: "assets/img/Banner-Networking.jpg",
    Actividades: "assets/img/Banner-Actividades.jpg"
  };

  const IMAGEN_YUI = "assets/img/calendario-yui.jpg";

  const CATALOGO_CURSOS =
    typeof CURSOS_BASE !== "undefined" && Array.isArray(CURSOS_BASE)
      ? CURSOS_BASE
      : [
          "Programación",
          "Cálculo Diferencial",
          "Cálculo Integral",
          "Química General",
          "Física I",
          "IA",
          "Diseño UX",
          "Investigación"
        ];

  let estadoApp = {
    sesionActivaId: null,
    cuentas: [],
    relacionesPorUsuario: {},
    sesiones: []
  };

  let categoriaFiltroActual = "Todos";
  let indiceCandidatoActual = 0;
  let matchSeleccionadoActual = null;
  let intervaloChat = null;
  let sincronizandoChat = false;

  function obtenerUsuarioActual() {
    if (!estadoApp.sesionActivaId) return null;
    return estadoApp.cuentas.find((u) => Number(u.id) === Number(estadoApp.sesionActivaId)) || null;
  }

  function obtenerRelacionDeId(usuarioId) {
    const id = Number(usuarioId);
    if (!estadoApp.relacionesPorUsuario[id]) {
      estadoApp.relacionesPorUsuario[id] = {
        matchesIds: [],
        descartadosIds: [],
        chatActivoId: null,
        conversaciones: {}
      };
    }
    return estadoApp.relacionesPorUsuario[id];
  }

  function obtenerRelacionActual() {
    const usuario = obtenerUsuarioActual();
    if (!usuario) {
      return {
        matchesIds: [],
        descartadosIds: [],
        chatActivoId: null,
        conversaciones: {}
      };
    }
    return obtenerRelacionDeId(usuario.id);
  }

  function obtenerIniciales(nombre = "") {
    const partes = String(nombre).trim().split(/\s+/).filter(Boolean);
    if (!partes.length) return "US";
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[1][0]).toUpperCase();
  }

  function imagenPorCategoria(cat) {
    return IMAGENES_CATEGORIA[cat] || IMAGENES_CATEGORIA.Estudio;
  }

  function mostrarAlertaAcceso(mensaje) {
    const alerta = document.getElementById("alerta-acceso");
    if (!alerta) return;
    if (!mensaje) {
      alerta.hidden = true;
      alerta.textContent = "";
    } else {
      alerta.hidden = false;
      alerta.textContent = mensaje;
    }
  }

  function cambiarTabAcceso(modo) {
    const esLogin = modo === "login";
    const tabRegistro = document.getElementById("tab-ir-registro");
    const tabLogin = document.getElementById("tab-ir-login");
    const panelRegistro = document.getElementById("panel-registro");
    const panelLogin = document.getElementById("panel-login");

    if (tabRegistro) tabRegistro.classList.toggle("activa", !esLogin);
    if (tabLogin) tabLogin.classList.toggle("activa", esLogin);
    if (panelRegistro) panelRegistro.hidden = esLogin;
    if (panelLogin) panelLogin.hidden = !esLogin;

    mostrarAlertaAcceso("");
    renderCuentasGuardadas();
  }

  async function refrescarMensajesEntrantesAhora() {
    if (document.hidden || sincronizandoChat) return;
    const usuario = obtenerUsuarioActual();
    if (!usuario || typeof obtenerRelacionFrescaUsuario !== "function") return;
    sincronizandoChat = true;
    try {
      const fresca = await obtenerRelacionFrescaUsuario(usuario.id);
      const actual = obtenerRelacionActual();
      const lenActual = Array.isArray(actual.conversaciones?.[String(matchSeleccionadoActual)])
        ? actual.conversaciones[String(matchSeleccionadoActual)].length
        : 0;
      const lenFresca = Array.isArray(fresca.conversaciones?.[String(matchSeleccionadoActual)])
        ? fresca.conversaciones[String(matchSeleccionadoActual)].length
        : 0;
      const matchesCambio =
        JSON.stringify(fresca.matchesIds || []) !== JSON.stringify(actual.matchesIds || []);

      if (lenFresca !== lenActual || matchesCambio) {
        estadoApp.relacionesPorUsuario[Number(usuario.id)] = fresca;
        renderChats();
      }
    } finally {
      sincronizandoChat = false;
    }
  }

  function gestionarIntervaloChat(vistaId) {
    if (intervaloChat) {
      clearInterval(intervaloChat);
      intervaloChat = null;
    }
    if (vistaId === "vista-chats" && obtenerUsuarioActual()) {
      refrescarMensajesEntrantesAhora();
      intervaloChat = setInterval(refrescarMensajesEntrantesAhora, 1000);
    }
  }

  function cambiarVista(vistaId) {
    const usuario = obtenerUsuarioActual();
    if (!usuario && vistaId !== "vista-acceso") {
      vistaId = "vista-acceso";
    }

    document.querySelectorAll(".vista").forEach((sec) => {
      sec.classList.toggle("activa", sec.id === vistaId);
    });

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.classList.toggle("activa", btn.dataset.vista === vistaId);
    });

    gestionarIntervaloChat(vistaId);

    if (vistaId === "vista-matches") renderMatches();
    if (vistaId === "vista-chats") renderChats();
    if (vistaId === "vista-horarios") renderHorarios();
    if (vistaId === "vista-sesiones") renderSesiones();
    if (vistaId === "vista-perfil") renderPerfil();
  }

  function sincronizarShell() {
    const usuario = obtenerUsuarioActual();
    const nav = document.getElementById("barra-navegacion");
    const btnUser = document.getElementById("btn-topbar-usuario");
    const btnLogout = document.getElementById("btn-cerrar-sesion");

    if (usuario) {
      if (nav) nav.hidden = false;
      if (btnUser) {
        btnUser.hidden = false;
        btnUser.textContent = usuario.nombre.split(" ")[0] || "Usuario";
      }
      if (btnLogout) btnLogout.hidden = false;

      const vistaActiva = document.querySelector(".vista.activa");
      if (!vistaActiva || vistaActiva.id === "vista-acceso") {
        cambiarVista("vista-matches");
      } else {
        cambiarVista(vistaActiva.id);
      }
    } else {
      if (intervaloChat) {
        clearInterval(intervaloChat);
        intervaloChat = null;
      }
      if (nav) nav.hidden = true;
      if (btnUser) btnUser.hidden = true;
      if (btnLogout) btnLogout.hidden = true;
      cambiarVista("vista-acceso");
      renderCuentasGuardadas();
    }
  }

  function renderCuentasGuardadas() {
    const bloque = document.getElementById("bloque-cuentas-guardadas");
    const lista = document.getElementById("lista-cuentas-guardadas");
    if (!bloque || !lista) return;

    if (!estadoApp.cuentas.length) {
      bloque.hidden = true;
      lista.innerHTML = "";
      return;
    }

    bloque.hidden = false;
    lista.innerHTML = "";

    estadoApp.cuentas.slice(-6).forEach((cta) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill-contacto";
      btn.textContent = `${cta.nombre} (${cta.carrera || "UNI"})`;
      btn.addEventListener("click", async () => {
        estadoApp.sesionActivaId = Number(cta.id);
        await guardarSesionActivaLocal(cta.id);
        sincronizarShell();
      });
      lista.appendChild(btn);
    });
  }

  function sincronizarTabsCategoriasMatches() {
    const tabsContainer = document.querySelector("#vista-matches .tabs-categorias");
    if (!tabsContainer) return;

    const categorias = ["Todos", "Estudio", "Networking", "Actividades"];
    tabsContainer.innerHTML = categorias
      .map(
        (cat) =>
          `<button type="button" class="tab-cat ${categoriaFiltroActual === cat ? "activa" : ""}" data-categoria="${cat}">${cat}</button>`
      )
      .join("");

    tabsContainer.querySelectorAll(".tab-cat").forEach((tab) => {
      tab.addEventListener("click", () => {
        categoriaFiltroActual = tab.dataset.categoria || "Todos";
        indiceCandidatoActual = 0;
        sincronizarTabsCategoriasMatches();
        renderMatches();
      });
    });
  }

  function obtenerListaCandidatosFiltrados() {
    const usuario = obtenerUsuarioActual();
    const rel = obtenerRelacionActual();
    if (!usuario) return [];

    const excluidos = [...(rel.matchesIds || []), ...(rel.descartadosIds || [])];
    const catParam = categoriaFiltroActual === "Todos" ? null : categoriaFiltroActual;

    if (typeof obtenerCandidatosOrdenados === "function") {
      return obtenerCandidatosOrdenados(usuario, estadoApp.cuentas, catParam, excluidos);
    }

    return estadoApp.cuentas
      .filter((u) => Number(u.id) !== Number(usuario.id) && !excluidos.includes(Number(u.id)))
      .filter((u) => !catParam || u.categoria === catParam)
      .map((u) => ({
        candidato: u,
        porcentaje: 0,
        bEnsenaAA: [],
        aEnsenaAB: [],
        enComun: [],
        esBidireccional: false
      }));
  }

  function renderMatches() {
    sincronizarTabsCategoriasMatches();

    const usuario = obtenerUsuarioActual();
    const rel = obtenerRelacionActual();
    const contador = document.getElementById("contador-matches");
    const zona = document.getElementById("zona-candidato");
    if (!zona || !usuario) return;

    if (contador) {
      const totalMatches = (rel.matchesIds || []).length;
      contador.textContent = `${totalMatches} ${totalMatches === 1 ? "match" : "matches"}`;
    }

    const candidatos = obtenerListaCandidatosFiltrados();
    if (!candidatos.length) {
      const imgVacio =
        categoriaFiltroActual === "Todos"
          ? IMAGENES_CATEGORIA.Estudio
          : imagenPorCategoria(categoriaFiltroActual);

      zona.innerHTML = `
        <div class="vacio-app">
          <img src="${imgVacio}" alt="${categoriaFiltroActual}" style="width:100%;max-height:140px;object-fit:cover;border-radius:12px;margin-bottom:10px;" onerror="this.style.display='none'" />
          <p>No hay más compañeros disponibles en <strong>${categoriaFiltroActual}</strong> por ahora.</p>
          <button type="button" id="btn-reiniciar-descartados" class="btn-mini">Mostrar descartados de nuevo</button>
        </div>
      `;

      const btnReiniciar = document.getElementById("btn-reiniciar-descartados");
      if (btnReiniciar) {
        btnReiniciar.addEventListener("click", async () => {
          rel.descartadosIds = [];
          indiceCandidatoActual = 0;
          renderMatches();
          await guardarRelacionRemota(usuario.id, rel);
        });
      }
      return;
    }

    if (indiceCandidatoActual >= candidatos.length) {
      indiceCandidatoActual = 0;
    }

    const item = candidatos[indiceCandidatoActual];
    const cand = item.candidato;
    const catCard = cand.categoria || "Estudio";
    const imgSrc = imagenPorCategoria(catCard);

    const relCand = obtenerRelacionDeId(cand.id);
    const yaMeDioLike = (relCand.matchesIds || []).includes(Number(usuario.id));

    const dominaCand = cand.cursosDomina || [];
    const necesitaCand = cand.cursosNecesita || [];
    const etiquetas = [...new Set([...dominaCand, ...necesitaCand])];

    const detalleCompatibilidad = [];
    if ((item.bEnsenaAA || []).length) {
      detalleCompatibilidad.push(`Te apoya en: ${item.bEnsenaAA.join(", ")}`);
    }
    if ((item.aEnsenaAB || []).length) {
      detalleCompatibilidad.push(`Puedes apoyarle en: ${item.aEnsenaAB.join(", ")}`);
    }

    zona.innerHTML = `
      <article class="tarjeta-candidato">
        <div class="portada-candidato" style="background-image:url('${imgSrc}');background-size:cover;background-position:center;">
          <span class="badge-coincidencias">${item.porcentaje}% compatibilidad</span>
          <span class="badge-categoria-card">${yaMeDioLike ? `${catCard} • ¡Te dio like!` : catCard}</span>
          <div class="portada-iniciales-respaldo">${obtenerIniciales(cand.nombre)}</div>
        </div>
        <div class="cuerpo-candidato">
          <div class="candidato-titulo">
            <h3 class="candidato-nombre">${cand.nombre}</h3>
            <span class="candidato-ciclo">• ${cand.ciclo} • ${cand.carrera}</span>
          </div>
          <p class="candidato-rol">${cand.procedencia || "UNI"}</p>
          <p class="candidato-bio">${cand.bio || "Compañero de la comunidad UNI."}</p>
          ${
            detalleCompatibilidad.length
              ? `<p class="compatibilidad-detalle">${detalleCompatibilidad.join(" • ")}</p>`
              : ""
          }
          <div class="chips-wrap">
            ${
              etiquetas.length
                ? etiquetas
                    .map((tag) => {
                      const esDomina = dominaCand.includes(tag);
                      return `<span class="chip-interes ${esDomina ? "domina" : ""}">${esDomina ? "★ " : ""}${tag}</span>`;
                    })
                    .join("")
                : `<span class="ayuda-mini">Aún no registró cursos específicos</span>`
            }
          </div>
        </div>
      </article>
      <div class="acciones-swipe">
        <button type="button" id="btn-rechazar-cand" class="btn-swipe btn-rechazar" title="Pasar">✕</button>
        <button type="button" id="btn-aceptar-cand" class="btn-swipe btn-aceptar" title="Hacer match">♥</button>
      </div>
    `;

    const btnRechazar = document.getElementById("btn-rechazar-cand");
    const btnAceptar = document.getElementById("btn-aceptar-cand");

    if (btnRechazar) {
      btnRechazar.addEventListener("click", async () => {
        const idCand = Number(cand.id);
        if (!rel.descartadosIds.includes(idCand)) {
          rel.descartadosIds.push(idCand);
        }
        renderMatches();
        await guardarRelacionRemota(usuario.id, rel);
      });
    }

    if (btnAceptar) {
      btnAceptar.addEventListener("click", async () => {
        const idUsuario = Number(usuario.id);
        const idCand = Number(cand.id);

        if (!rel.matchesIds.includes(idCand)) {
          rel.matchesIds.push(idCand);
        }
        rel.chatActivoId = idCand;
        matchSeleccionadoActual = idCand;
        if (!Array.isArray(rel.conversaciones[String(idCand)])) {
          rel.conversaciones[String(idCand)] = [];
        }

        const relOtro = obtenerRelacionDeId(idCand);
        const ambosHicieronMatch = (relOtro.matchesIds || []).includes(idUsuario);
        if (ambosHicieronMatch) {
          if (!relOtro.chatActivoId) relOtro.chatActivoId = idUsuario;
          if (!Array.isArray(relOtro.conversaciones[String(idUsuario)])) {
            relOtro.conversaciones[String(idUsuario)] = [];
          }
        }

        renderMatches();

        await guardarRelacionRemota(idUsuario, rel);
        if (typeof obtenerRelacionFrescaUsuario === "function") {
          const relOtroFresco = await obtenerRelacionFrescaUsuario(idCand);
          if ((relOtroFresco.matchesIds || []).includes(idUsuario)) {
            if (!relOtroFresco.chatActivoId) relOtroFresco.chatActivoId = idUsuario;
            if (!Array.isArray(relOtroFresco.conversaciones[String(idUsuario)])) {
              relOtroFresco.conversaciones[String(idUsuario)] = [];
            }
            estadoApp.relacionesPorUsuario[idCand] = relOtroFresco;
            await guardarRelacionRemota(idCand, relOtroFresco);
          }
        }
      });
    }
  }

  function abrirModalPerfil(candidatoId) {
    const cand = estadoApp.cuentas.find((c) => Number(c.id) === Number(candidatoId));
    const modal = document.getElementById("modal-perfil-match");
    const titulo = document.getElementById("modal-perfil-titulo");
    const cuerpo = document.getElementById("modal-perfil-cuerpo");
    if (!cand || !modal || !titulo || !cuerpo) return;

    titulo.textContent = cand.nombre;
    cuerpo.innerHTML = `
      <div class="bloque-detalle-perfil">
        <h4>Datos académicos</h4>
        <div class="perfil-meta-pills">
          <span class="pill-dato">${cand.procedencia || "UNI"}</span>
          <span class="pill-dato">${cand.ciclo || ""}</span>
          <span class="pill-dato">${cand.carrera || ""}</span>
          <span class="pill-dato">${cand.categoria || "Estudio"}</span>
        </div>
      </div>
      <div class="bloque-detalle-perfil">
        <h4>Descripción</h4>
        <p class="perfil-bio">${cand.bio || "Sin descripción."}</p>
      </div>
      <div class="bloque-detalle-perfil">
        <h4>Cursos que sí domina</h4>
        <div class="chips-wrap">
          ${
            (cand.cursosDomina || []).length
              ? cand.cursosDomina.map((c) => `<span class="chip-interes domina">${c}</span>`).join("")
              : `<span class="ayuda-mini">No especificados</span>`
          }
        </div>
      </div>
      <div class="bloque-detalle-perfil">
        <h4>Cursos que no domina (busca apoyo)</h4>
        <div class="chips-wrap">
          ${
            (cand.cursosNecesita || []).length
              ? cand.cursosNecesita.map((c) => `<span class="chip-interes">${c}</span>`).join("")
              : `<span class="ayuda-mini">No especificados</span>`
          }
        </div>
      </div>
    `;

    modal.style.display = "flex";
  }

  function renderChats() {
    const usuario = obtenerUsuarioActual();
    const rel = obtenerRelacionActual();
    const selector = document.getElementById("selector-conversaciones");
    const pillsWrap = document.getElementById("lista-pills-chat");
    const activoCont = document.getElementById("chat-activo-contenedor");
    const vacio = document.getElementById("chat-vacio");
    const btnTogglePlan = document.getElementById("btn-toggle-plan");
    const formPlan = document.getElementById("form-plan");

    if (formPlan) {
      formPlan.hidden = true;
    }

    const misMatchesIds = new Set((rel.matchesIds || []).map(Number));
    const matches = estadoApp.cuentas.filter((c) => {
      const idCand = Number(c.id);
      if (!misMatchesIds.has(idCand)) return false;
      const relCand = obtenerRelacionDeId(idCand);
      const ellosTambienHicieronMatch = (relCand.matchesIds || []).includes(Number(usuario?.id));
      const yaHayMensajes =
        Array.isArray(rel.conversaciones?.[String(idCand)]) &&
        rel.conversaciones[String(idCand)].length > 0;
      return ellosTambienHicieronMatch || yaHayMensajes;
    });

    if (!matches.length) {
      if (selector) {
        selector.hidden = true;
        selector.style.display = "none";
      }
      if (activoCont) {
        activoCont.hidden = true;
        activoCont.style.display = "none";
      }
      if (btnTogglePlan) {
        btnTogglePlan.hidden = true;
        btnTogglePlan.style.display = "none";
      }
      if (vacio) {
        vacio.hidden = false;
        vacio.style.display = "";
      }
      return;
    }

    if (vacio) {
      vacio.hidden = true;
      vacio.style.display = "none";
    }
    if (selector) {
      selector.hidden = false;
      selector.style.display = "";
    }
    if (activoCont) {
      activoCont.hidden = false;
      activoCont.style.display = "";
    }
    if (btnTogglePlan) {
      btnTogglePlan.hidden = false;
      btnTogglePlan.style.display = "";
    }

    const idActual =
      matchSeleccionadoActual && matches.some((m) => Number(m.id) === Number(matchSeleccionadoActual))
        ? Number(matchSeleccionadoActual)
        : rel.chatActivoId && matches.some((m) => Number(m.id) === Number(rel.chatActivoId))
          ? Number(rel.chatActivoId)
          : Number(matches[0].id);

    matchSeleccionadoActual = idActual;

    if (pillsWrap) {
      pillsWrap.innerHTML = "";
      matches.forEach((m) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `pill-contacto ${Number(m.id) === idActual ? "activa" : ""}`;
        btn.textContent = m.nombre;
        btn.addEventListener("click", async () => {
          matchSeleccionadoActual = Number(m.id);
          rel.chatActivoId = Number(m.id);
          renderChats();
          if (usuario) await guardarRelacionRemota(usuario.id, rel);
        });
        pillsWrap.appendChild(btn);
      });
    }

    const actual = matches.find((m) => Number(m.id) === idActual) || matches[0];
    const avatar = document.getElementById("chat-avatar");
    const nombre = document.getElementById("chat-nombre");
    const subtitulo = document.getElementById("chat-subtitulo");
    const box = document.getElementById("mensajes-box");

    if (avatar) avatar.textContent = obtenerIniciales(actual.nombre);
    if (nombre) nombre.textContent = actual.nombre;
    if (subtitulo) subtitulo.textContent = `${actual.carrera || ""} • ${actual.ciclo || ""}`;

    const msgs = Array.isArray(rel.conversaciones[String(actual.id)])
      ? rel.conversaciones[String(actual.id)]
      : [];

    if (box) {
      box.innerHTML = "";
      msgs.forEach((msg) => {
        if (msg.tipo === "plan") {
          const card = document.createElement("div");
          card.className = "tarjeta-plan";
          card.innerHTML = `
            <span class="plan-etiqueta">Propuesta de junta</span>
            <span class="plan-dato">📍 ${msg.lugar}</span>
            <span class="plan-dato">🕒 ${msg.hora}</span>
            <span class="plan-estado">Propuesta enviada</span>
          `;
          box.appendChild(card);
        } else {
          const burbuja = document.createElement("div");
          burbuja.className = `burbuja ${msg.tipo === "mio" ? "mio" : "ellos"}`;
          burbuja.textContent = msg.texto;
          box.appendChild(burbuja);
        }
      });
      box.scrollTop = box.scrollHeight;
    }
  }

  async function despacharMensajeInstantaneo(itemMensaje) {
    const usuario = obtenerUsuarioActual();
    if (!usuario || !matchSeleccionadoActual) return;

    const idRem = Number(usuario.id);
    const idDest = Number(matchSeleccionadoActual);
    const relRem = obtenerRelacionActual();
    const relDest = obtenerRelacionDeId(idDest);

    if (!relRem.matchesIds.includes(idDest)) relRem.matchesIds.push(idDest);
    relRem.chatActivoId = idDest;
    if (!Array.isArray(relRem.conversaciones[String(idDest)])) {
      relRem.conversaciones[String(idDest)] = [];
    }
    relRem.conversaciones[String(idDest)].push({
      ...itemMensaje,
      tipo: itemMensaje.tipo === "plan" ? "plan" : "mio"
    });

    if (!relDest.matchesIds.includes(idRem)) relDest.matchesIds.push(idRem);
    if (!relDest.chatActivoId) relDest.chatActivoId = idRem;
    if (!Array.isArray(relDest.conversaciones[String(idRem)])) {
      relDest.conversaciones[String(idRem)] = [];
    }
    relDest.conversaciones[String(idRem)].push({
      ...itemMensaje,
      tipo: itemMensaje.tipo === "plan" ? "plan" : "ellos"
    });

    renderChats();

    sincronizandoChat = true;
    try {
      if (typeof enviarMensajeRapidoEntreUsuarios === "function") {
        const res = await enviarMensajeRapidoEntreUsuarios(
          idRem,
          idDest,
          itemMensaje,
          relRem,
          relDest
        );
        estadoApp.relacionesPorUsuario[idRem] = res.relRemitente;
        estadoApp.relacionesPorUsuario[idDest] = res.relDestinatario;
      } else if (typeof enviarMensajeEntreUsuarios === "function") {
        const res = await enviarMensajeEntreUsuarios(idRem, idDest, itemMensaje);
        estadoApp.relacionesPorUsuario[idRem] = res.relRemitente;
        estadoApp.relacionesPorUsuario[idDest] = res.relDestinatario;
      }
    } finally {
      sincronizandoChat = false;
    }
  }

  function renderHorarios() {
    const usuario = obtenerUsuarioActual();
    const rel = obtenerRelacionActual();
    const pillsWrap = document.getElementById("lista-pills-horario");
    const matriz = document.getElementById("matriz-horarios");
    const textoCoinc = document.getElementById("texto-coincidencias");
    if (!usuario || !pillsWrap || !matriz || !textoCoinc) return;

    const matches = estadoApp.cuentas.filter((c) => (rel.matchesIds || []).includes(Number(c.id)));
    pillsWrap.innerHTML = "";

    if (!matches.length) {
      matriz.innerHTML = `<p class="ayuda-mini">Conecta con alguien en <strong>Matches</strong> para comparar horarios.</p>`;
      textoCoinc.textContent = "Sin matches activos para comparar.";
      return;
    }

    const idActual =
      matchSeleccionadoActual && matches.some((m) => Number(m.id) === Number(matchSeleccionadoActual))
        ? Number(matchSeleccionadoActual)
        : Number(matches[0].id);
    matchSeleccionadoActual = idActual;

    matches.forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `pill-contacto ${Number(m.id) === idActual ? "activa" : ""}`;
      btn.textContent = m.nombre.split(" ")[0];
      btn.addEventListener("click", () => {
        matchSeleccionadoActual = Number(m.id);
        renderHorarios();
      });
      pillsWrap.appendChild(btn);
    });

    const compañero = matches.find((m) => Number(m.id) === idActual) || matches[0];
    const resultado =
      typeof compararDisponibilidades === "function"
        ? compararDisponibilidades(usuario.disponibilidad || [], compañero.disponibilidad || [])
        : { bloques: [], coincidentes: 0 };

    const diasHeader = ["Lun", "Mar", "Mié", "Jue", "Vie"];
    const turnosHeader = ["Mañana", "Tarde", "Noche"];

    let html = `
      <div class="fila-dias-header">
        <span>Turno</span>
        ${diasHeader.map((d) => `<span>${d}</span>`).join("")}
      </div>
    `;

    turnosHeader.forEach((turno, idxTurno) => {
      html += `<div class="fila-turno"><span class="etiqueta-turno">${turno}</span>`;
      for (let idxDia = 0; idxDia < 5; idxDia++) {
        const pos = idxTurno * 5 + idxDia;
        const bloque = resultado.bloques[pos];
        let claseEstado = "";
        let etiquetaCelda = "—";
        if (bloque?.estado === "ambos") {
          claseEstado = "libre-ambos";
          etiquetaCelda = "Ambos";
        } else if (bloque?.estado === "uno") {
          claseEstado = "libre-uno";
          etiquetaCelda = "1 libre";
        }
        html += `<div class="celda-horario ${claseEstado}" title="${diasHeader[idxDia]} - ${turno}">${etiquetaCelda}</div>`;
      }
      html += `</div>`;
    });

    matriz.innerHTML = html;
    textoCoinc.innerHTML = `<strong>${resultado.coincidentes} ${resultado.coincidentes === 1 ? "franja coincidente" : "franjas coincidentes"}</strong> con ${compañero.nombre.split(" ")[0]}`;
  }

  function renderSesiones() {
    const lista = document.getElementById("lista-sesiones");
    if (!lista) return;

    const usuario = obtenerUsuarioActual();
    const nombreUsuario = usuario ? usuario.nombre : "Tú";

    lista.innerHTML = "";
    if (!estadoApp.sesiones.length) {
      lista.innerHTML = `
        <div class="vacio-app">
          <img src="${IMAGENES_CATEGORIA.Actividades}" alt="Actividades" style="width:100%;max-height:130px;object-fit:cover;border-radius:12px;margin-bottom:10px;" onerror="this.style.display='none'" />
          <p>No hay sesiones publicadas aún. Crea la primera con <strong>+ Crear sesión</strong>.</p>
        </div>
      `;
      return;
    }

    estadoApp.sesiones.forEach((ses) => {
      const asistentes = Array.isArray(ses.asistentes) ? ses.asistentes : [];
      const unido = asistentes.includes(nombreUsuario);
      const card = document.createElement("article");
      card.className = "tarjeta-sesion";
      card.innerHTML = `
        <div class="sesion-top">
          <h3 class="sesion-titulo">${ses.titulo}</h3>
          <button type="button" class="btn-unirme ${unido ? "unido" : ""}" data-id="${ses.id}">
            ${unido ? "Unido ✓" : "Unirme"}
          </button>
        </div>
        <p class="sesion-meta">📍 ${ses.lugar || ""} • 🕒 ${ses.fechaHora || ""}</p>
        <p class="sesion-asistentes">Asistentes (${asistentes.length}): ${asistentes.join(", ") || "Ninguno aún"}</p>
      `;

      const btn = card.querySelector(".btn-unirme");
      if (btn) {
        btn.addEventListener("click", async () => {
          if (!usuario) return;
          const nuevosAsistentes = unido
            ? asistentes.filter((a) => a !== nombreUsuario)
            : [...asistentes, nombreUsuario];
          ses.asistentes = nuevosAsistentes;
          renderSesiones();
          await actualizarAsistentesSesionRemota(ses.id, nuevosAsistentes);
        });
      }

      lista.appendChild(card);
    });
  }

  async function alternarCursoUsuario(usuario, tipo, curso) {
    const limpio = String(curso || "").trim();
    if (!limpio) return;

    if (!Array.isArray(usuario.cursosDomina)) usuario.cursosDomina = [];
    if (!Array.isArray(usuario.cursosNecesita)) usuario.cursosNecesita = [];

    if (tipo === "domina") {
      if (usuario.cursosDomina.includes(limpio)) {
        usuario.cursosDomina = usuario.cursosDomina.filter((c) => c !== limpio);
      } else {
        usuario.cursosDomina.push(limpio);
        usuario.cursosNecesita = usuario.cursosNecesita.filter((c) => c !== limpio);
      }
    } else {
      if (usuario.cursosNecesita.includes(limpio)) {
        usuario.cursosNecesita = usuario.cursosNecesita.filter((c) => c !== limpio);
      } else {
        usuario.cursosNecesita.push(limpio);
        usuario.cursosDomina = usuario.cursosDomina.filter((c) => c !== limpio);
      }
    }

    renderPerfil();
    await actualizarCuentaRemota(usuario);
  }

  function renderSeccionCursosPerfil(usuario) {
    const dominaSet = new Set(usuario.cursosDomina || []);
    const necesitaSet = new Set(usuario.cursosNecesita || []);

    const contador = document.getElementById("resumen-cursos-contador");
    if (contador) {
      contador.textContent = `${dominaSet.size} domina • ${necesitaSet.size} apoyo`;
    }

    const wrapDomina = document.getElementById("chips-cursos-domina");
    if (wrapDomina) {
      wrapDomina.innerHTML = "";
      CATALOGO_CURSOS.forEach((curso) => {
        const activa = dominaSet.has(curso);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `chip-curso-toggle ${activa ? "activo-domina" : ""}`;
        btn.textContent = activa ? `✓ ${curso}` : curso;
        btn.addEventListener("click", () => alternarCursoUsuario(usuario, "domina", curso));
        wrapDomina.appendChild(btn);
      });
    }

    const wrapNecesita = document.getElementById("chips-cursos-necesita");
    if (wrapNecesita) {
      wrapNecesita.innerHTML = "";
      CATALOGO_CURSOS.forEach((curso) => {
        const activa = necesitaSet.has(curso);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `chip-curso-toggle ${activa ? "activo-necesita" : ""}`;
        btn.textContent = activa ? `! ${curso}` : curso;
        btn.addEventListener("click", () => alternarCursoUsuario(usuario, "necesita", curso));
        wrapNecesita.appendChild(btn);
      });
    }
  }

  function renderPerfil() {
    const usuario = obtenerUsuarioActual();
    if (!usuario) return;

    if (!Array.isArray(usuario.disponibilidad)) {
      usuario.disponibilidad = [];
    }

    const categoriaActual = usuario.categoria || "Estudio";
    const avatar = document.getElementById("perfil-avatar");
    const nombre = document.getElementById("perfil-nombre");
    const procedencia = document.getElementById("perfil-procedencia");
    const carreraPill = document.getElementById("perfil-carrera-pill");
    const categoriaPill = document.getElementById("perfil-categoria-pill");
    const generoPill = document.getElementById("perfil-genero-pill");
    const bio = document.getElementById("perfil-bio");
    const imgCategoriaPerfil = document.getElementById("perfil-imagen-categoria");
    const selectorCat = document.getElementById("selector-categoria-perfil");
    const contadorBloques = document.getElementById("contador-bloques-perfil");
    const grilla = document.getElementById("grilla-disponibilidad-perfil");

    if (avatar) avatar.textContent = obtenerIniciales(usuario.nombre);
    if (nombre) nombre.innerHTML = `${usuario.nombre} <span class="verificado-dot">✔</span>`;
    if (procedencia) procedencia.textContent = `${usuario.procedencia || "UNI"} • ${usuario.ciclo || ""}`;
    if (carreraPill) carreraPill.textContent = usuario.carrera || "Carrera";
    if (categoriaPill) categoriaPill.textContent = categoriaActual;
    if (generoPill) generoPill.textContent = usuario.genero || "Comunidad UNI";
    if (bio) bio.textContent = usuario.bio || "";

    if (imgCategoriaPerfil) {
      imgCategoriaPerfil.src = imagenPorCategoria(categoriaActual);
      imgCategoriaPerfil.alt = `Banner de ${categoriaActual}`;
    }

    if (selectorCat) {
      selectorCat.querySelectorAll("[data-perfil-categoria]").forEach((btn) => {
        const catBtn = btn.dataset.perfilCategoria;
        btn.classList.toggle("activa", catBtn === categoriaActual);
        btn.onclick = async () => {
          if (usuario.categoria === catBtn) return;
          usuario.categoria = catBtn;
          renderPerfil();
          await actualizarCuentaRemota(usuario);
        };
      });
    }

    renderSeccionCursosPerfil(usuario);

    const setDisp = new Set(usuario.disponibilidad.map(Number));
    const totalLibres = setDisp.size;
    if (contadorBloques) {
      contadorBloques.textContent = `${totalLibres} ${totalLibres === 1 ? "bloque libre" : "bloques libres"}`;
    }

    if (grilla) {
      grilla.innerHTML = "";
      const dias = ["Lun", "Mar", "Mié", "Jue", "Vie"];
      const turnos = ["Mañana", "Tarde", "Noche"];

      turnos.forEach((turno, idxTurno) => {
        for (let idxDia = 0; idxDia < 5; idxDia++) {
          const pos = idxTurno * 5 + idxDia;
          const activa = setDisp.has(pos);

          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `franja-bloque ${activa ? "activa" : ""}`;
          btn.innerHTML = `
            <span class="franja-dia">${dias[idxDia]}</span>
            <span class="franja-turno">${turno}</span>
            <span class="franja-estado">${activa ? "Libre" : "Marcar"}</span>
          `;

          btn.addEventListener("click", async () => {
            if (setDisp.has(pos)) {
              setDisp.delete(pos);
            } else {
              setDisp.add(pos);
            }
            usuario.disponibilidad = [...setDisp].sort((a, b) => a - b);
            renderPerfil();
            await actualizarCuentaRemota(usuario);
          });

          grilla.appendChild(btn);
        }
      });
    }

    const imgYui = document.querySelector(".mascota-calendario-img");
    if (imgYui) {
      imgYui.src = IMAGEN_YUI;
    }
  }

  function enlazarEventos() {
    document.addEventListener("visibilitychange", async () => {
      if (!document.hidden && obtenerUsuarioActual() && typeof obtenerRelacionFrescaUsuario === "function") {
        const usuario = obtenerUsuarioActual();
        const fresca = await obtenerRelacionFrescaUsuario(usuario.id);
        estadoApp.relacionesPorUsuario[Number(usuario.id)] = fresca;
        if (document.getElementById("vista-chats")?.classList.contains("activa")) {
          renderChats();
        }
      }
    });

    const tabRegistro = document.getElementById("tab-ir-registro");
    const tabLogin = document.getElementById("tab-ir-login");

    if (tabRegistro) {
      tabRegistro.addEventListener("click", (e) => {
        e.preventDefault();
        cambiarTabAcceso("registro");
      });
    }

    if (tabLogin) {
      tabLogin.addEventListener("click", (e) => {
        e.preventDefault();
        cambiarTabAcceso("login");
      });
    }

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.dataset.vista) cambiarVista(btn.dataset.vista);
      });
    });

    const btnLogout = document.getElementById("btn-cerrar-sesion");
    if (btnLogout) {
      btnLogout.addEventListener("click", async () => {
        estadoApp.sesionActivaId = null;
        await guardarSesionActivaLocal(null);
        sincronizarShell();
      });
    }

    const btnTopbarUser = document.getElementById("btn-topbar-usuario");
    if (btnTopbarUser) {
      btnTopbarUser.addEventListener("click", () => cambiarVista("vista-perfil"));
    }

    const formRegistro = document.getElementById("form-registro");
    if (formRegistro) {
      formRegistro.addEventListener("submit", async (e) => {
        e.preventDefault();
        const nombre = document.getElementById("reg-nombre")?.value.trim() || "";
        const procedencia = document.getElementById("reg-facultad")?.value.trim() || "";
        const ciclo = document.getElementById("reg-ciclo")?.value || "1er ciclo";
        const carrera = document.getElementById("reg-carrera")?.value || "";
        const categoria = document.getElementById("reg-categoria")?.value || "Estudio";
        const genero = document.getElementById("reg-genero")?.value || "Prefiero no decirlo";
        const contacto = document.getElementById("reg-contacto")?.value.trim() || "";
        const password = document.getElementById("reg-pass")?.value || "";
        const bio = document.getElementById("reg-bio")?.value.trim() || "";

        if (!carrera) {
          mostrarAlertaAcceso("Selecciona tu carrera profesional.");
          return;
        }

        const yaExiste = estadoApp.cuentas.some(
          (c) => String(c.contacto || "").toLowerCase() === contacto.toLowerCase()
        );
        if (yaExiste) {
          mostrarAlertaAcceso("Ese correo o WhatsApp ya está registrado. Intenta iniciar sesión.");
          return;
        }

        try {
          const creada = await registrarCuentaRemota({
            nombre,
            procedencia,
            carrera,
            ciclo,
            contacto,
            password,
            bio,
            categoria
          });
          creada.genero = genero;
          estadoApp.cuentas.push(creada);
          estadoApp.sesionActivaId = Number(creada.id);
          estadoApp.relacionesPorUsuario[Number(creada.id)] = {
            matchesIds: [],
            descartadosIds: [],
            chatActivoId: null,
            conversaciones: {}
          };
          mostrarAlertaAcceso("");
          formRegistro.reset();
          sincronizarShell();
        } catch (err) {
          mostrarAlertaAcceso("No se pudo registrar la cuenta. Revisa tu conexión o datos.");
          console.error(err);
        }
      });
    }

    const formLogin = document.getElementById("form-login");
    if (formLogin) {
      formLogin.addEventListener("submit", async (e) => {
        e.preventDefault();
        const contacto = document.getElementById("login-contacto")?.value.trim().toLowerCase() || "";
        const password = document.getElementById("login-pass")?.value || "";

        const encontrada = estadoApp.cuentas.find(
          (c) =>
            String(c.contacto || "").toLowerCase() === contacto &&
            String(c.password || "") === password
        );

        if (!encontrada) {
          mostrarAlertaAcceso("Correo/WhatsApp o contraseña incorrectos.");
          return;
        }

        estadoApp.sesionActivaId = Number(encontrada.id);
        await guardarSesionActivaLocal(encontrada.id);
        mostrarAlertaAcceso("");
        formLogin.reset();
        sincronizarShell();
      });
    }

    const btnTogglePlan = document.getElementById("btn-toggle-plan");
    const formPlan = document.getElementById("form-plan");
    if (btnTogglePlan && formPlan) {
      formPlan.hidden = true;
      btnTogglePlan.addEventListener("click", () => {
        formPlan.hidden = !formPlan.hidden;
        if (!formPlan.hidden) {
          document.getElementById("plan-lugar")?.focus();
        }
      });
    }

    if (formPlan) {
      formPlan.addEventListener("submit", async (e) => {
        e.preventDefault();
        const lugarInput = document.getElementById("plan-lugar");
        const horaInput = document.getElementById("plan-hora");
        const lugar = lugarInput?.value.trim() || "";
        const hora = horaInput?.value.trim() || "";
        if (!lugar || !hora) return;

        lugarInput.value = "";
        horaInput.value = "";
        formPlan.hidden = true;
        await despacharMensajeInstantaneo({ tipo: "plan", lugar, hora });
      });
    }

    const formMensaje = document.getElementById("form-mensaje");
    if (formMensaje) {
      formMensaje.addEventListener("submit", async (e) => {
        e.preventDefault();
        const input = document.getElementById("input-mensaje");
        const texto = input?.value.trim() || "";
        if (!texto) return;

        input.value = "";
        await despacharMensajeInstantaneo({ tipo: "mio", texto });
      });
    }

    const btnVerPerfilChat = document.getElementById("btn-ver-perfil-chat");
    if (btnVerPerfilChat) {
      btnVerPerfilChat.addEventListener("click", () => {
        if (matchSeleccionadoActual) abrirModalPerfil(matchSeleccionadoActual);
      });
    }

    const btnCerrarModal = document.getElementById("btn-cerrar-modal-perfil");
    const modalPerfil = document.getElementById("modal-perfil-match");
    if (btnCerrarModal && modalPerfil) {
      btnCerrarModal.addEventListener("click", () => {
        modalPerfil.style.display = "none";
      });
      modalPerfil.addEventListener("click", (e) => {
        if (e.target === modalPerfil) modalPerfil.style.display = "none";
      });
    }

    const btnRomperMatch = document.getElementById("btn-romper-match");
    if (btnRomperMatch) {
      btnRomperMatch.addEventListener("click", async () => {
        const usuario = obtenerUsuarioActual();
        const rel = obtenerRelacionActual();
        if (!usuario || !matchSeleccionadoActual) return;

        const idEliminar = Number(matchSeleccionadoActual);
        rel.matchesIds = (rel.matchesIds || []).filter((id) => Number(id) !== idEliminar);
        delete rel.conversaciones[String(idEliminar)];
        if (Number(rel.chatActivoId) === idEliminar) {
          rel.chatActivoId = rel.matchesIds[0] || null;
        }
        matchSeleccionadoActual = rel.chatActivoId || null;

        renderChats();
        renderMatches();
        await guardarRelacionRemota(usuario.id, rel);
      });
    }

    const btnNuevaSesion = document.getElementById("btn-nueva-sesion");
    const panelNuevaSesion = document.getElementById("panel-nueva-sesion");
    const btnCancelarSesion = document.getElementById("btn-cancelar-sesion");
    const formNuevaSesion = document.getElementById("form-nueva-sesion");

    if (btnNuevaSesion && panelNuevaSesion) {
      btnNuevaSesion.addEventListener("click", () => {
        panelNuevaSesion.hidden = !panelNuevaSesion.hidden;
      });
    }

    if (btnCancelarSesion && panelNuevaSesion) {
      btnCancelarSesion.addEventListener("click", () => {
        panelNuevaSesion.hidden = true;
      });
    }

    if (formNuevaSesion) {
      formNuevaSesion.addEventListener("submit", async (e) => {
        e.preventDefault();
        const usuario = obtenerUsuarioActual();
        const titulo = document.getElementById("sesion-titulo")?.value.trim() || "";
        const lugar = document.getElementById("sesion-lugar")?.value.trim() || "";
        const fechaHora = document.getElementById("sesion-horario")?.value.trim() || "";
        if (!usuario || !titulo || !lugar || !fechaHora) return;

        const nuevaSesion = {
          id: Date.now(),
          titulo,
          curso: titulo,
          categoria: "Actividades",
          fechaHora,
          lugar,
          asistentes: [usuario.nombre]
        };

        estadoApp.sesiones.unshift(nuevaSesion);
        formNuevaSesion.reset();
        if (panelNuevaSesion) panelNuevaSesion.hidden = true;
        renderSesiones();
        await crearSesionRemota(nuevaSesion);
      });
    }

    const btnEditarPerfil = document.getElementById("btn-editar-perfil");
    const panelEditarPerfil = document.getElementById("panel-editar-perfil");
    const btnCancelarEdicion = document.getElementById("btn-cancelar-edicion");
    const formEditarPerfil = document.getElementById("form-editar-perfil");

    if (btnEditarPerfil && panelEditarPerfil) {
      btnEditarPerfil.addEventListener("click", () => {
        const usuario = obtenerUsuarioActual();
        if (!usuario) return;

        document.getElementById("edit-nombre").value = usuario.nombre || "";
        document.getElementById("edit-facultad").value = usuario.procedencia || "";
        document.getElementById("edit-ciclo").value = usuario.ciclo || "1er ciclo";
        document.getElementById("edit-carrera").value = usuario.carrera || "Sistemas";
        document.getElementById("edit-categoria").value = usuario.categoria || "Estudio";
        document.getElementById("edit-bio").value = usuario.bio || "";

        panelEditarPerfil.hidden = !panelEditarPerfil.hidden;
      });
    }

    if (btnCancelarEdicion && panelEditarPerfil) {
      btnCancelarEdicion.addEventListener("click", () => {
        panelEditarPerfil.hidden = true;
      });
    }

    if (formEditarPerfil) {
      formEditarPerfil.addEventListener("submit", async (e) => {
        e.preventDefault();
        const usuario = obtenerUsuarioActual();
        if (!usuario) return;

        usuario.nombre = document.getElementById("edit-nombre")?.value.trim() || usuario.nombre;
        usuario.procedencia =
          document.getElementById("edit-facultad")?.value.trim().toUpperCase() || usuario.procedencia;
        usuario.ciclo = document.getElementById("edit-ciclo")?.value || usuario.ciclo;
        usuario.carrera = document.getElementById("edit-carrera")?.value || usuario.carrera;
        usuario.categoria =
          document.getElementById("edit-categoria")?.value || usuario.categoria || "Estudio";
        usuario.bio = document.getElementById("edit-bio")?.value.trim() || usuario.bio;

        if (panelEditarPerfil) panelEditarPerfil.hidden = true;
        renderPerfil();
        await actualizarCuentaRemota(usuario);
      });
    }
  }

  document.addEventListener("DOMContentLoaded", async () => {
    enlazarEventos();
    estadoApp = await cargarEstadoRemoto();
    sincronizarShell();
  });
})();
