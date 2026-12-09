(() => {
  const STORAGE_KEY = "uni_conecta_state_v1";

  const DIAS = ["L", "M", "M", "J", "V"];
  const DIAS_NOMBRES = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
  const TURNOS = ["Mañana", "Tarde", "Noche"];

  const CANDIDATOS_BASE = [
    {
      id: "c1",
      nombre: "Camila Rojas",
      facultad: "FIIS - UNI",
      ciclo: "3er ciclo",
      carrera: "Sistemas",
      categoria: "Estudio",
      genero: "Femenino",
      rol: "Repaso de Cálculo y Algoritmos",
      bio: "Me acomoda estudiar en biblioteca o en bloque de tarde para resolver prácticas pasadas.",
      disponibilidad: [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 0, 0],
      intereses: ["Cálculo", "C++", "Estructuras de datos", "Prácticas pasadas"]
    },
    {
      id: "c2",
      nombre: "Diego Mendoza",
      facultad: "FIIS - UNI",
      ciclo: "5to ciclo",
      carrera: "Software",
      categoria: "Proyectos",
      genero: "Masculino",
      rol: "Front-end & Arquitectura Web",
      bio: "Busco compañeros con ganas de armar proyectos web limpios y repartir tareas por sprints.",
      disponibilidad: [0, 1, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0],
      intereses: ["HTML / CSS", "JavaScript", "Git", "UI/UX"]
    },
    {
      id: "c3",
      nombre: "Valeria Quispe",
      facultad: "FIIS - UNI",
      ciclo: "4to ciclo",
      carrera: "Inteligencia Artificial",
      categoria: "Estudio",
      genero: "Femenino",
      rol: "Álgebra Lineal y Lógica",
      bio: "Prefiero sesiones enfocadas de 1 o 2 horas, sin distracciones y con metas claras.",
      disponibilidad: [1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1],
      intereses: ["Álgebra Lineal", "Lógica", "Python", "Resúmenes"]
    },
    {
      id: "c4",
      nombre: "Mateo Paredes",
      facultad: "FIIS - UNI",
      ciclo: "6to ciclo",
      carrera: "Industrial",
      categoria: "Proyectos",
      genero: "Masculino",
      rol: "Organización, Documentación y Pitch",
      bio: "Me gusta ordenar cronogramas, redactar informes claros y preparar presentaciones del equipo.",
      disponibilidad: [0, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0],
      intereses: ["Gestión de proyectos", "Documentación", "Presentaciones", "Análisis"]
    }
  ];

  const SESIONES_INICIALES = [
    {
      id: "s1",
      titulo: "Repaso de Cálculo y Ejercicios Guiados",
      lugar: "Biblioteca Central UNI",
      horario: "Miércoles 4:00 PM",
      asistentes: ["Camila Rojas"]
    },
    {
      id: "s2",
      titulo: "Revisión de Avance y Diseño de Interfaz",
      lugar: "Sala de estudio FIIS",
      horario: "Viernes 2:30 PM",
      asistentes: ["Diego Mendoza", "Mateo Paredes"]
    }
  ];

  function crearEstadoInicial() {
    return {
      usuarioActualId: null,
      cuentas: [],
      matchesIds: ["c1"],
      rechazadosIds: [],
      categoriaActiva: "Todos",
      indiceCandidato: 0,
      matchSeleccionadoId: "c1",
      conversaciones: {
        c1: [
          {
            tipo: "texto",
            remitente: "ellos",
            texto: "¡Hola! Vi que coincidimos en bloques para estudiar. ¿Armamos repaso esta semana?"
          }
        ]
      },
      sesiones: SESIONES_INICIALES.map((s) => ({ ...s, asistentes: [...s.asistentes] }))
    };
  }

  function cargarEstado() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return crearEstadoInicial();
      const parsed = JSON.parse(raw);
      return {
        ...crearEstadoInicial(),
        ...parsed,
        cuentas: Array.isArray(parsed.cuentas) ? parsed.cuentas : [],
        matchesIds: Array.isArray(parsed.matchesIds) ? parsed.matchesIds : [],
        rechazadosIds: Array.isArray(parsed.rechazadosIds) ? parsed.rechazadosIds : [],
        conversaciones: parsed.conversaciones && typeof parsed.conversaciones === "object" ? parsed.conversaciones : {},
        sesiones: Array.isArray(parsed.sesiones) && parsed.sesiones.length ? parsed.sesiones : SESIONES_INICIALES
      };
    } catch (_) {
      return crearEstadoInicial();
    }
  }

  let estado = cargarEstado();

  function guardarEstado() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
    } catch (_) {}
  }

  function obtenerUsuarioActual() {
    if (!estado.usuarioActualId) return null;
    return estado.cuentas.find((c) => c.id === estado.usuarioActualId) || null;
  }

  function obtenerIniciales(nombre = "") {
    const partes = String(nombre).trim().split(/\s+/).filter(Boolean);
    if (!partes.length) return "US";
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[1][0]).toUpperCase();
  }

  function contarCoincidencias(dispA = [], dispB = []) {
    let total = 0;
    for (let i = 0; i < 15; i++) {
      if (dispA[i] && dispB[i]) total++;
    }
    return total;
  }

  function mostrarAlertaAcceso(msg) {
    const el = document.getElementById("alerta-acceso");
    if (!el) return;
    if (!msg) {
      el.hidden = true;
      el.textContent = "";
    } else {
      el.hidden = false;
      el.textContent = msg;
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

    if (!estado.cuentas.length) {
      bloque.hidden = true;
      lista.innerHTML = "";
      return;
    }

    bloque.hidden = false;
    lista.innerHTML = "";

    estado.cuentas.forEach((cta) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill-contacto";
      btn.textContent = `${cta.nombre} (${cta.carrera || "UNI"})`;
      btn.addEventListener("click", () => {
        estado.usuarioActualId = cta.id;
        guardarEstado();
        sincizarShell();
      });
      lista.appendChild(btn);
    });
  }

  function obtenerCandidatosDisponibles() {
    const usuario = obtenerUsuarioActual();
    const dispUsuario = usuario ? usuario.disponibilidad : Array(15).fill(0);

    return CANDIDATOS_BASE
      .filter((c) => !estado.matchesIds.includes(c.id) && !estado.rechazadosIds.includes(c.id))
      .filter((c) => estado.categoriaActiva === "Todos" || c.categoria === estado.categoriaActiva)
      .map((c) => ({
        ...c,
        coincidencias: contarCoincidencias(dispUsuario, c.disponibilidad)
      }));
  }

  function renderMatches() {
    const contador = document.getElementById("contador-matches");
    const zona = document.getElementById("zona-candidato");
    if (!zona) return;

    if (contador) {
      const n = estado.matchesIds.length;
      contador.textContent = `${n} ${n === 1 ? "match" : "matches"}`;
    }

    const candidatos = obtenerCandidatosDisponibles();
    if (!candidatos.length) {
      zona.innerHTML = `
        <div class="vacio-app">
          <p>No hay más perfiles en esta categoría por ahora.</p>
          <button type="button" id="btn-reiniciar-candidatos" class="btn-mini">Mostrar candidatos de nuevo</button>
        </div>
      `;
      const btnReiniciar = document.getElementById("btn-reiniciar-candidatos");
      if (btnReiniciar) {
        btnReiniciar.addEventListener("click", () => {
          estado.rechazadosIds = [];
          estado.indiceCandidato = 0;
          guardarEstado();
          renderMatches();
        });
      }
      return;
    }

    if (estado.indiceCandidato >= candidatos.length) {
      estado.indiceCandidato = 0;
    }

    const actual = candidatos[estado.indiceCandidato];
    const iniciales = obtenerIniciales(actual.nombre);

    zona.innerHTML = `
      <article class="tarjeta-candidato">
        <div class="portada-candidato">
          <span class="badge-coincidencias">${actual.coincidencias} bloques en común</span>
          <span class="badge-categoria-card">${actual.categoria}</span>
          <div class="portada-iniciales-respaldo">${iniciales}</div>
        </div>
        <div class="cuerpo-candidato">
          <div class="candidato-titulo">
            <h3 class="candidato-nombre">${actual.nombre}</h3>
            <span class="candidato-ciclo">• ${actual.ciclo} • ${actual.carrera}</span>
          </div>
          <p class="candidato-rol">${actual.rol}</p>
          <p class="candidato-bio">${actual.bio}</p>
          <div class="chips-wrap">
            ${actual.intereses.map((tag) => `<span class="chip-interes">${tag}</span>`).join("")}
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
      btnRechazar.addEventListener("click", () => {
        estado.rechazadosIds.push(actual.id);
        guardarEstado();
        renderMatches();
      });
    }

    if (btnAceptar) {
      btnAceptar.addEventListener("click", () => {
        if (!estado.matchesIds.includes(actual.id)) {
          estado.matchesIds.push(actual.id);
        }
        if (!estado.conversaciones[actual.id]) {
          estado.conversaciones[actual.id] = [
            {
              tipo: "texto",
              remitente: "ellos",
              texto: `¡Hicimos match! Coordinemos para ${actual.categoria.toLowerCase()}.`
            }
          ];
        }
        estado.matchSeleccionadoId = actual.id;
        guardarEstado();
        renderMatches();
      });
    }
  }

  function abrirModalPerfil(candidatoId) {
    const cand = CANDIDATOS_BASE.find((c) => c.id === candidatoId);
    const modal = document.getElementById("modal-perfil-match");
    const titulo = document.getElementById("modal-perfil-titulo");
    const cuerpo = document.getElementById("modal-perfil-cuerpo");
    if (!cand || !modal || !titulo || !cuerpo) return;

    titulo.textContent = cand.nombre;
    cuerpo.innerHTML = `
      <div class="bloque-detalle-perfil">
        <h4>Datos académicos</h4>
        <div class="perfil-meta-pills">
          <span class="pill-dato">${cand.facultad}</span>
          <span class="pill-dato">${cand.ciclo}</span>
          <span class="pill-dato">${cand.carrera}</span>
          <span class="pill-dato">${cand.categoria}</span>
        </div>
      </div>
      <div class="bloque-detalle-perfil">
        <h4>Descripción</h4>
        <p class="perfil-bio">${cand.bio}</p>
      </div>
      <div class="bloque-detalle-perfil">
        <h4>Temas de interés</h4>
        <div class="chips-wrap">
          ${cand.intereses.map((i) => `<span class="chip-interes domina">${i}</span>`).join("")}
        </div>
      </div>
    `;

    modal.style.display = "flex";
  }

  function renderChats() {
    const selector = document.getElementById("selector-conversaciones");
    const pillsWrap = document.getElementById("lista-pills-chat");
    const activoCont = document.getElementById("chat-activo-contenedor");
    const vacio = document.getElementById("chat-vacio");
    const btnTogglePlan = document.getElementById("btn-toggle-plan");

    const matches = CANDIDATOS_BASE.filter((c) => estado.matchesIds.includes(c.id));

    if (!matches.length) {
      if (selector) selector.hidden = true;
      if (activoCont) activoCont.hidden = true;
      if (btnTogglePlan) btnTogglePlan.hidden = true;
      if (vacio) vacio.hidden = false;
      return;
    }

    if (!matches.some((m) => m.id === estado.matchSeleccionadoId)) {
      estado.matchSeleccionadoId = matches[0].id;
    }

    if (vacio) vacio.hidden = true;
    if (selector) selector.hidden = false;
    if (activoCont) activoCont.hidden = false;
    if (btnTogglePlan) btnTogglePlan.hidden = false;

    if (pillsWrap) {
      pillsWrap.innerHTML = "";
      matches.forEach((m) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `pill-contacto ${m.id === estado.matchSeleccionadoId ? "activa" : ""}`;
        btn.textContent = m.nombre;
        btn.addEventListener("click", () => {
          estado.matchSeleccionadoId = m.id;
          guardarEstado();
          renderChats();
        });
        pillsWrap.appendChild(btn);
      });
    }

    const actual = matches.find((m) => m.id === estado.matchSeleccionadoId) || matches[0];
    const avatar = document.getElementById("chat-avatar");
    const nombre = document.getElementById("chat-nombre");
    const subtitulo = document.getElementById("chat-subtitulo");
    const box = document.getElementById("mensajes-box");

    if (avatar) avatar.textContent = obtenerIniciales(actual.nombre);
    if (nombre) nombre.textContent = actual.nombre;
    if (subtitulo) subtitulo.textContent = `${actual.carrera} • ${actual.ciclo}`;

    const msgs = estado.conversaciones[actual.id] || [];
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
            <span class="plan-estado">Listo para coordinar</span>
          `;
          box.appendChild(card);
        } else {
          const burbuja = document.createElement("div");
          burbuja.className = `burbuja ${msg.remitente === "mio" ? "mio" : "ellos"}`;
          burbuja.textContent = msg.texto;
          box.appendChild(burbuja);
        }
      });
      box.scrollTop = box.scrollHeight;
    }
  }

  function renderHorarios() {
    const pillsWrap = document.getElementById("lista-pills-horario");
    const matriz = document.getElementById("matriz-horarios");
    const textoCoinc = document.getElementById("texto-coincidencias");
    if (!pillsWrap || !matriz || !textoCoinc) return;

    const usuario = obtenerUsuarioActual();
    const dispUsuario = usuario ? usuario.disponibilidad : Array(15).fill(0);
    const matches = CANDIDATOS_BASE.filter((c) => estado.matchesIds.includes(c.id));

    pillsWrap.innerHTML = "";

    if (!matches.length) {
      matriz.innerHTML = `<p class="ayuda-mini">Haz match con alguien en <strong>Matches</strong> para comparar horarios.</p>`;
      textoCoinc.textContent = "Sin matches activos para comparar.";
      return;
    }

    if (!matches.some((m) => m.id === estado.matchSeleccionadoId)) {
      estado.matchSeleccionadoId = matches[0].id;
    }

    matches.forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `pill-contacto ${m.id === estado.matchSeleccionadoId ? "activa" : ""}`;
      btn.textContent = m.nombre.split(" ")[0];
      btn.addEventListener("click", () => {
        estado.matchSeleccionadoId = m.id;
        guardarEstado();
        renderHorarios();
      });
      pillsWrap.appendChild(btn);
    });

    const compañero = matches.find((m) => m.id === estado.matchSeleccionadoId) || matches[0];
    const dispComp = compañero.disponibilidad || Array(15).fill(0);

    let html = `
      <div class="fila-dias-header">
        <span></span>
        ${DIAS.map((d) => `<span>${d}</span>`).join("")}
      </div>
    `;

    let coincidencias = 0;

    TURNOS.forEach((turno, idxTurno) => {
      html += `<div class="fila-turno"><span class="etiqueta-turno">${turno}</span>`;
      for (let idxDia = 0; idxDia < 5; idxDia++) {
        const pos = idxTurno * 5 + idxDia;
        const uLibre = Boolean(dispUsuario[pos]);
        const cLibre = Boolean(dispComp[pos]);
        let claseEstado = "";
        if (uLibre && cLibre) {
          claseEstado = "libre-ambos";
          coincidencias++;
        } else if (uLibre || cLibre) {
          claseEstado = "libre-uno";
        }
        html += `<div class="celda-horario ${claseEstado}" title="${DIAS_NOMBRES[idxDia]} - ${turno}"></div>`;
      }
      html += `</div>`;
    });

    matriz.innerHTML = html;
    textoCoinc.innerHTML = `<strong>${coincidencias} ${coincidencias === 1 ? "franja coincidente" : "franjas coincidentes"}</strong> con ${compañero.nombre.split(" ")[0]}`;
  }

  function renderSesiones() {
    const lista = document.getElementById("lista-sesiones");
    if (!lista) return;

    const usuario = obtenerUsuarioActual();
    const nombreUsuario = usuario ? usuario.nombre : "Tú";

    lista.innerHTML = "";
    estado.sesiones.forEach((ses) => {
      const unido = ses.asistentes.includes(nombreUsuario);
      const card = document.createElement("article");
      card.className = "tarjeta-sesion";
      card.innerHTML = `
        <div class="sesion-top">
          <h3 class="sesion-titulo">${ses.titulo}</h3>
          <button type="button" class="btn-unirme ${unido ? "unido" : ""}" data-id="${ses.id}">
            ${unido ? "Unido ✓" : "Unirme"}
          </button>
        </div>
        <p class="sesion-meta">📍 ${ses.lugar} • 🕒 ${ses.horario}</p>
        <p class="sesion-asistentes">Asistentes (${ses.asistentes.length}): ${ses.asistentes.join(", ")}</p>
      `;

      const btn = card.querySelector(".btn-unirme");
      if (btn) {
        btn.addEventListener("click", () => {
          if (unido) {
            ses.asistentes = ses.asistentes.filter((a) => a !== nombreUsuario);
          } else {
            ses.asistentes.push(nombreUsuario);
          }
          guardarEstado();
          renderSesiones();
        });
      }

      lista.appendChild(card);
    });
  }

  function renderPerfil() {
    const usuario = obtenerUsuarioActual();
    if (!usuario) return;

    if (!Array.isArray(usuario.disponibilidad) || usuario.disponibilidad.length !== 15) {
      usuario.disponibilidad = Array(15).fill(0);
    }

    const avatar = document.getElementById("perfil-avatar");
    const nombre = document.getElementById("perfil-nombre");
    const procedencia = document.getElementById("perfil-procedencia");
    const carreraPill = document.getElementById("perfil-carrera-pill");
    const categoriaPill = document.getElementById("perfil-categoria-pill");
    const generoPill = document.getElementById("perfil-genero-pill");
    const bio = document.getElementById("perfil-bio");
    const contadorBloques = document.getElementById("contador-bloques-perfil");
    const grilla = document.getElementById("grilla-disponibilidad-perfil");

    if (avatar) avatar.textContent = obtenerIniciales(usuario.nombre);
    if (nombre) nombre.innerHTML = `${usuario.nombre} <span class="verificado-dot">✔</span>`;
    if (procedencia) procedencia.textContent = `${usuario.facultad} • ${usuario.ciclo}`;
    if (carreraPill) carreraPill.textContent = usuario.carrera || "Carrera";
    if (categoriaPill) categoriaPill.textContent = usuario.categoria || "Estudio";
    if (generoPill) generoPill.textContent = usuario.genero || "Prefiero no decirlo";
    if (bio) bio.textContent = usuario.bio || "";

    const libres = usuario.disponibilidad.filter(Boolean).length;
    if (contadorBloques) {
      contadorBloques.textContent = `${libres} ${libres === 1 ? "bloque libre" : "bloques libres"}`;
    }

    if (grilla) {
      grilla.innerHTML = "";
      TURNOS.forEach((turno, idxTurno) => {
        for (let idxDia = 0; idxDia < 5; idxDia++) {
          const pos = idxTurno * 5 + idxDia;
          const activa = Boolean(usuario.disponibilidad[pos]);

          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `franja-bloque ${activa ? "activa" : ""}`;
          btn.innerHTML = `
            <span class="franja-dia">${DIAS[idxDia]}</span>
            <span class="franja-turno">${turno}</span>
            <span class="franja-estado">${activa ? "Libre" : "Marcar"}</span>
          `;

          btn.addEventListener("click", () => {
            usuario.disponibilidad[pos] = usuario.disponibilidad[pos] ? 0 : 1;
            guardarEstado();
            renderPerfil();
          });

          grilla.appendChild(btn);
        }
      });
    }
  }

  function enlazarEventos() {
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
      btnLogout.addEventListener("click", () => {
        estado.usuarioActualId = null;
        guardarEstado();
        sincronizarShell();
      });
    }

    const btnTopbarUser = document.getElementById("btn-topbar-usuario");
    if (btnTopbarUser) {
      btnTopbarUser.addEventListener("click", () => cambiarVista("vista-perfil"));
    }

    const formRegistro = document.getElementById("form-registro");
    if (formRegistro) {
      formRegistro.addEventListener("submit", (e) => {
        e.preventDefault();
        const nombre = document.getElementById("reg-nombre")?.value.trim() || "";
        const facultad = document.getElementById("reg-facultad")?.value.trim() || "";
        const ciclo = document.getElementById("reg-ciclo")?.value || "1er ciclo";
        const carrera = document.getElementById("reg-carrera")?.value || "";
        const categoria = document.getElementById("reg-categoria")?.value || "Estudio";
        const genero = document.getElementById("reg-genero")?.value || "Prefiero no decirlo";
        const contacto = document.getElementById("reg-contacto")?.value.trim() || "";
        const pass = document.getElementById("reg-pass")?.value || "";
        const bio = document.getElementById("reg-bio")?.value.trim() || "";

        if (!carrera) {
          mostrarAlertaAcceso("Selecciona tu carrera profesional.");
          return;
        }

        const existe = estado.cuentas.some(
          (c) => c.contacto.toLowerCase() === contacto.toLowerCase()
        );
        if (existe) {
          mostrarAlertaAcceso("Ese correo o WhatsApp ya está registrado. Intenta iniciar sesión.");
          return;
        }

        const nuevaCuenta = {
          id: "u_" + Date.now(),
          nombre,
          facultad,
          ciclo,
          carrera,
          categoria,
          genero,
          contacto,
          pass,
          bio,
          disponibilidad: Array(15).fill(0)
        };

        estado.cuentas.push(nuevaCuenta);
        estado.usuarioActualId = nuevaCuenta.id;
        mostrarAlertaAcceso("");
        guardarEstado();
        formRegistro.reset();
        sincronizarShell();
      });
    }

    const formLogin = document.getElementById("form-login");
    if (formLogin) {
      formLogin.addEventListener("submit", (e) => {
        e.preventDefault();
        const contacto = document.getElementById("login-contacto")?.value.trim().toLowerCase() || "";
        const pass = document.getElementById("login-pass")?.value || "";

        const encontrada = estado.cuentas.find(
          (c) => c.contacto.toLowerCase() === contacto && c.pass === pass
        );

        if (!encontrada) {
          mostrarAlertaAcceso("Correo/WhatsApp o contraseña incorrectos.");
          return;
        }

        estado.usuarioActualId = encontrada.id;
        mostrarAlertaAcceso("");
        guardarEstado();
        formLogin.reset();
        sincronizarShell();
      });
    }

    document.querySelectorAll("#vista-matches .tab-cat").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll("#vista-matches .tab-cat").forEach((t) => t.classList.remove("activa"));
        tab.classList.add("activa");
        estado.categoriaActiva = tab.dataset.categoria || "Todos";
        estado.indiceCandidato = 0;
        guardarEstado();
        renderMatches();
      });
    });

    const btnTogglePlan = document.getElementById("btn-toggle-plan");
    const formPlan = document.getElementById("form-plan");
    if (btnTogglePlan && formPlan) {
      btnTogglePlan.addEventListener("click", () => {
        formPlan.hidden = !formPlan.hidden;
      });
    }

    if (formPlan) {
      formPlan.addEventListener("submit", (e) => {
        e.preventDefault();
        const lugarInput = document.getElementById("plan-lugar");
        const horaInput = document.getElementById("plan-hora");
        const lugar = lugarInput?.value.trim() || "";
        const hora = horaInput?.value.trim() || "";
        if (!lugar || !hora || !estado.matchSeleccionadoId) return;

        if (!estado.conversaciones[estado.matchSeleccionadoId]) {
          estado.conversaciones[estado.matchSeleccionadoId] = [];
        }
        estado.conversaciones[estado.matchSeleccionadoId].push({
          tipo: "plan",
          lugar,
          hora
        });
        lugarInput.value = "";
        horaInput.value = "";
        formPlan.hidden = true;
        guardarEstado();
        renderChats();
      });
    }

    const formMensaje = document.getElementById("form-mensaje");
    if (formMensaje) {
      formMensaje.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = document.getElementById("input-mensaje");
        const texto = input?.value.trim() || "";
        if (!texto || !estado.matchSeleccionadoId) return;

        if (!estado.conversaciones[estado.matchSeleccionadoId]) {
          estado.conversaciones[estado.matchSeleccionadoId] = [];
        }
        estado.conversaciones[estado.matchSeleccionadoId].push({
          tipo: "texto",
          remitente: "mio",
          texto
        });
        input.value = "";
        guardarEstado();
        renderChats();
      });
    }

    const btnVerPerfilChat = document.getElementById("btn-ver-perfil-chat");
    if (btnVerPerfilChat) {
      btnVerPerfilChat.addEventListener("click", () => {
        if (estado.matchSeleccionadoId) abrirModalPerfil(estado.matchSeleccionadoId);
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
      btnRomperMatch.addEventListener("click", () => {
        if (!estado.matchSeleccionadoId) return;
        estado.matchesIds = estado.matchesIds.filter((id) => id !== estado.matchSeleccionadoId);
        delete estado.conversaciones[estado.matchSeleccionadoId];
        estado.matchSeleccionadoId = estado.matchesIds[0] || null;
        guardarEstado();
        renderChats();
        renderMatches();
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
      formNuevaSesion.addEventListener("submit", (e) => {
        e.preventDefault();
        const usuario = obtenerUsuarioActual();
        const creador = usuario ? usuario.nombre : "Tú";
        const titulo = document.getElementById("sesion-titulo")?.value.trim() || "";
        const lugar = document.getElementById("sesion-lugar")?.value.trim() || "";
        const horario = document.getElementById("sesion-horario")?.value.trim() || "";
        if (!titulo || !lugar || !horario) return;

        estado.sesiones.unshift({
          id: "s_" + Date.now(),
          titulo,
          lugar,
          horario,
          asistentes: [creador]
        });

        formNuevaSesion.reset();
        if (panelNuevaSesion) panelNuevaSesion.hidden = true;
        guardarEstado();
        renderSesiones();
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
        document.getElementById("edit-facultad").value = usuario.facultad || "";
        document.getElementById("edit-ciclo").value = usuario.ciclo || "1er ciclo";
        document.getElementById("edit-carrera").value = usuario.carrera || "Sistemas";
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
      formEditarPerfil.addEventListener("submit", (e) => {
        e.preventDefault();
        const usuario = obtenerUsuarioActual();
        if (!usuario) return;

        usuario.nombre = document.getElementById("edit-nombre")?.value.trim() || usuario.nombre;
        usuario.facultad = document.getElementById("edit-facultad")?.value.trim() || usuario.facultad;
        usuario.ciclo = document.getElementById("edit-ciclo")?.value || usuario.ciclo;
        usuario.carrera = document.getElementById("edit-carrera")?.value || usuario.carrera;
        usuario.bio = document.getElementById("edit-bio")?.value.trim() || usuario.bio;

        if (panelEditarPerfil) panelEditarPerfil.hidden = true;
        guardarEstado();
        renderPerfil();
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    enlazarEventos();
    sincronizarShell();
  });
})();
