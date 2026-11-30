/*
 * Tour guiado de bienvenida · Matriz OMS API
 * ---------------------------------------------------------------------------
 * Mintlify incluye automáticamente cualquier archivo .js de la raíz del
 * repositorio en todas las páginas (igual que splash.js): no hace falta
 * referenciarlo desde docs.json. Los estilos están en styles.css (sección 6d).
 * Este archivo incluye también la capa ambiental de fondo (ver más abajo).
 *
 * Comportamiento
 *  - Se abre solo la primera vez que alguien entra a la home ("/" o
 *    "/introduction", o "/es" y "/es/introduction"), después de que se cierra
 *    el splash de bienvenida.
 *  - Al terminarlo ("Comenzar →") u omitirlo ("Omitir" o Escape) se guarda
 *    localStorage.matriz_oms_tour_completed = "true" y no vuelve a abrirse
 *    solo. Si el navegador bloquea localStorage, se abre una vez por carga.
 *  - Se relanza con el botón "Tour guiado" de la barra superior (al lado de
 *    "Guía rápida"). Si ese lugar no está visible (por ejemplo, en mobile), el
 *    botón queda flotante abajo a la derecha.
 *  - Parámetros de URL:
 *      ?tour=1  lo abre aunque ya se haya completado
 *      ?tour=0  no lo abre automáticamente en esta carga
 *  - Teclado: ← y → para navegar, Escape para omitir.
 *  - Cada paso destaca una pestaña real de docs.json y muestra una demo
 *    animada en loop (HTML/CSS, sin archivos externos).
 *
 * Mintlify es una SPA: este script se ejecuta una vez por carga completa. Para
 * detectar la llegada a la home por navegación interna revisa la ruta cada
 * medio segundo hasta que el tour se muestra o ya estaba completado.
 */
/*
 * Capa ambiental de fondo · #mx-ambient-bg
 * ---------------------------------------------------------------------------
 * Inserta una capa fija con el degradado monocromático de fondo (estilos en styles.css,
 * sección 6e) y marca <html> con la clase mx-ambient-ready. Sin este script,
 * el CSS dibuja la misma capa con body::before.
 *
 * Además barre los contenedores grandes del layout de Mintlify que pintan el
 * color base (#ECEFF4 o #0B111E) y les agrega la clase mx-bg-clear, que los
 * vuelve transparentes. Nunca toca diálogos (búsqueda Ctrl+K), menús, listas
 * desplegables, tooltips, la barra superior, el tour, el splash ni elementos
 * fijos o sticky (paneles superpuestos y encabezados que tapan el scroll).
 * En desktop (>= 1024px) barre también el menú lateral (#sidebar).
 */
(function () {
  "use strict";

  if (window.__mxAmbientLoaded) return;
  window.__mxAmbientLoaded = true;

  var BASE_COLORS = ["rgb(236, 239, 244)", "rgb(11, 17, 30)"];
  var SKIP =
    '[role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"], ' +
    "[data-radix-popper-content-wrapper], [cmdk-root], #navbar, .mx-tour, .mx-splash, #mx-ambient-bg";
  var layer = null;

  function ensureLayer() {
    if (!document.body) return;
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "mx-ambient-bg";
      layer.setAttribute("aria-hidden", "true");
    }
    // Se agrega al final del <body> (como el splash) para no interferir con
    // la hidratación de Mintlify; el z-index: -1 lo deja detrás de todo.
    if (layer.parentNode !== document.body) document.body.appendChild(layer);
    document.documentElement.classList.add("mx-ambient-ready");
  }

  function sweep() {
    if (!document.body) return;
    var minWidth = window.innerWidth * 0.5;
    var els = document.body.querySelectorAll("div, main, section, article, aside");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.classList.contains("mx-bg-clear")) continue;
      var cs = window.getComputedStyle(el);
      if (BASE_COLORS.indexOf(cs.backgroundColor) === -1) continue;
      if (cs.position === "fixed" || cs.position === "sticky") continue;
      if (el.closest(SKIP)) continue;
      if (el.getBoundingClientRect().width < minWidth) continue;
      el.classList.add("mx-bg-clear");
    }
    sweepSidebar();
  }

  // Desktop: el menú lateral es una columna del layout. Cualquier contenedor
  // ancho del menú que pinte un fondo propio (por ejemplo, el wrapper sticky
  // de arriba de "PRIMEROS PASOS") recibe .mx-sb-clear, que en styles.css
  // solo actúa desde 1024px: en mobile el menú es un panel y sigue opaco.
  // Se respetan las cápsulas de los grupos, los enlaces y los controles.
  function sweepSidebar() {
    if (window.innerWidth < 1024) return;
    var sb = document.getElementById("sidebar");
    if (!sb) return;
    var sbWidth = sb.getBoundingClientRect().width;
    if (!sbWidth) return;
    var keep = ".sidebar-group-header, a, li, button, input, kbd, [role='dialog'], [role='menu'], [role='listbox']";
    var els = [sb].concat(Array.prototype.slice.call(sb.querySelectorAll("div, nav, header, section, aside, ul")));
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.classList.contains("mx-sb-clear")) continue;
      if (el !== sb && el.closest(keep)) continue;
      var cs = window.getComputedStyle(el);
      var painted =
        (cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent") ||
        cs.backgroundImage !== "none";
      if (!painted) continue;
      if (el.getBoundingClientRect().width < sbWidth * 0.8) continue;
      el.classList.add("mx-sb-clear");
    }
  }

  var pending = 0;
  function schedule() {
    if (pending) return;
    pending = window.setTimeout(function () {
      pending = 0;
      ensureLayer();
      sweep();
    }, 400);
  }

  function start() {
    ensureLayer();
    sweep();
    window.setTimeout(schedule, 1500); // después de la hidratación
    if (window.MutationObserver) {
      // Navegación interna (SPA) o cambio de tema: vuelve a barrer.
      new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
      new MutationObserver(schedule).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });
    }
    window.addEventListener("resize", schedule); // pasar a desktop: barre el menú lateral
  }

  try {
    if (document.body) start();
    else document.addEventListener("DOMContentLoaded", start);
  } catch (e) {
    if (window.console) console.warn("[fondo] no se pudo inicializar:", e);
  }
})();

(function () {
  "use strict";

  if (window.__mxTourLoaded) return;
  window.__mxTourLoaded = true;

  var STORAGE_KEY = "matriz_oms_tour_completed";
  var HOME_PATHS = ["/", "/introduction", "/es", "/es/introduction"];
  var LEAVE_MS = 350; // coincide con la transición de .mx-tour__card en styles.css
  var SPOT_PAD = 6; // margen alrededor de la pestaña destacada (px)

  /* ----- pasos ------------------------------------------------------------ */

  var STEPS = [
    {
      tab: "Guías",
      href: "/introduction",
      bar: "Autenticación · token",
      title: "Guías: empezá por acá",
      text:
        "Introducción, guía rápida, ambientes y autenticación, más los conceptos clave: " +
        "el ciclo de vida de una orden, la diferencia entre el ID de cliente y el ID de orden, " +
        "y cuándo conviene REST o WebSocket.",
      how:
        "Pedí el token con <code>POST /auth/getToken</code> y mandalo en el header " +
        "<code>X-Auth-Token</code> en cada request. Dura 24 horas.",
      demo:
        '<div class="mx-tour__screen mx-demo-auth">' +
        '<div class="mx-d mx-d-node n-app"><span class="mx-d-ico">&lt;/&gt;</span>Tu app<small>cliente</small></div>' +
        '<div class="mx-d mx-d-wire w"></div>' +
        '<div class="mx-d mx-d-node n-api"><span class="mx-d-ico">API</span>Matriz OMS<small>dominio api</small></div>' +
        '<div class="mx-d mx-d-pkt p1">POST /auth/getToken<small>X-Username · X-Password</small></div>' +
        '<div class="mx-d mx-d-pkt mx-d-pkt--ok p2"><span class="mx-d-ok">200 OK</span><small>header X-Auth-Token</small></div>' +
        '<div class="mx-d mx-d-pkt p3">GET /rest/segment/all<small>X-Auth-Token: eyJhbGci…</small></div>' +
        '<div class="mx-d tok"><b>X-Auth-Token</b> eyJhbGciOiJIUzI1NiJ9… · válido 24 h</div>' +
        '<div class="mx-d mx-d-pill chk"><i></i>200 OK</div>' +
        "</div>",
    },
    {
      tab: "API REST de Trading",
      href: "/reference-data/segments/list",
      bar: "REST · ingreso de una orden",
      title: "API REST de Trading",
      text:
        "Datos de referencia (segmentos e instrumentos), ruteo de órdenes, consulta de estado y " +
        "Market Data por HTTP. Cada endpoint trae sus parámetros, ejemplos en cURL, Python y " +
        "JavaScript y un playground para probarlo.",
      how:
        "Ingresá la orden con <code>newSingleOrder</code>, guardá el <code>clientId</code> de la " +
        "respuesta y consultá el estado hasta que pase de <code>PENDING_NEW</code> a <code>NEW</code>.",
      demo:
        '<div class="mx-tour__screen mx-demo-rest">' +
        '<div class="mx-d url"><span class="m">GET</span><span class="q"><span>/rest/order/newSingleOrder?marketId=ROFX&amp;symbol=DLR/DIC26&amp;side=BUY&amp;price=1596&amp;orderQty=10&amp;ordType=LIMIT</span></span><span class="go">Enviar</span></div>' +
        '<div class="mx-d res">{\n  <span class="k">"status"</span>: "OK",\n  <span class="k">"order"</span>: {\n    <span class="k">"clientId"</span>: "…",\n    <span class="k">"proprietary"</span>: "…"\n  }\n}</div>' +
        '<div class="mx-d life">' +
        '<div class="st s1"><i></i><span>PENDING_NEW<small>enviada</small></span></div>' +
        '<div class="st s2"><i></i><span>NEW<small>aceptada</small></span></div>' +
        '<div class="st s3"><i></i><span>FILLED<small>operada</small></span></div>' +
        "</div>" +
        "</div>",
    },
    {
      tab: "API WebSocket",
      href: "/websockets/overview",
      bar: "WebSocket · Market Data",
      title: "API WebSocket",
      text:
        "Una conexión persistente para recibir Market Data y Execution Reports en tiempo real, " +
        "y para enviar o cancelar órdenes sin tener que consultar a cada rato.",
      how:
        "Conectate por <code>wss://</code> con el token en el handshake y suscribite con el mensaje " +
        "<code>smd</code> a los instrumentos que necesitás.",
      demo:
        '<div class="mx-tour__screen mx-demo-ws">' +
        '<div class="mx-d mx-d-pill conn"><i></i>wss:// conectado</div>' +
        '<div class="mx-d mx-d-pill smd">→ {"type":"smd","level":1,"entries":["BI","OF","LA"]}</div>' +
        '<div class="mx-d md">← Md · cada vez que cambia</div>' +
        '<div class="mx-d tbl">' +
        '<div class="h">Símbolo</div><div class="h">BI</div><div class="h">OF</div><div class="h">LA</div>' +
        '<div class="sym">DLR/DIC26</div>' +
        '<div class="v" style="--dl:0s"><b>1595.5</b><b>1596.0</b></div>' +
        '<div class="v" style="--dl:-1.2s"><b>1596.5</b><b>1597.0</b></div>' +
        '<div class="v" style="--dl:-2.4s"><b>1596.0</b><b>1596.5</b></div>' +
        '<div class="sym">DLR/ENE27</div>' +
        '<div class="v" style="--dl:-0.6s"><b>1631.0</b><b>1631.5</b></div>' +
        '<div class="v" style="--dl:-1.8s"><b>1632.5</b><b>1632.0</b></div>' +
        '<div class="v" style="--dl:-3s"><b>1632.0</b><b>1631.5</b></div>' +
        "</div>" +
        "</div>",
    },
    {
      tab: "Risk API · Administradores ALyC",
      href: "/risk/overview",
      bar: "Risk API · reporte de cuenta",
      title: "Risk API · Administradores ALyC",
      text:
        "Posiciones, detalle de posiciones y reporte de cuenta sobre el sistema RIMA. " +
        "Es de acceso restringido: la usan los administradores de ALyC.",
      how:
        "Consultá garantías, márgenes y disponible para colateral de una cuenta con " +
        "<code>accountReport/{accountName}</code>.",
      demo:
        '<div class="mx-tour__screen mx-demo-risk">' +
        '<div class="mx-d mx-d-pill req"><i></i>GET …/risk/accountReport/{accountName}</div>' +
        '<div class="mx-d mx-d-pill lock">' +
        '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>' +
        "Restringido</div>" +
        '<div class="mx-d acc"><h6>Cuenta 30 · reporte</h6>' +
        '<div class="row"><span>Garantías</span><div class="bar"><i style="--w:82%"></i></div></div>' +
        '<div class="row"><span>Margen</span><div class="bar bar--alt"><i style="--w:46%;--dl:0.15s"></i></div></div>' +
        '<div class="row"><span>Disponible</span><div class="bar"><i style="--w:64%;--dl:0.3s"></i></div></div>' +
        "</div>" +
        '<div class="mx-d pos"><h6>Posiciones</h6>' +
        '<div style="--dl:0s"><span>DLR/DIC26</span><span>+10</span></div>' +
        '<div style="--dl:0.25s"><span>DLR/ENE27</span><span>−5</span></div>' +
        "</div>" +
        "</div>",
    },
    {
      tab: "Referencia",
      href: "/reference/errors",
      bar: "Referencia · códigos CFI",
      title: "Referencia",
      text:
        "Los anexos para tener a mano mientras integrás: errores, diccionario de campos, " +
        "entradas de Market Data, códigos CFI, estados de orden y novedades.",
      how:
        "Usá el buscador (<code>Ctrl K</code> o <code>⌘ K</code>) para ir directo a un código CFI, " +
        "un campo o un error.",
      demo:
        '<div class="mx-tour__screen mx-demo-ref">' +
        '<div class="mx-d search">' +
        '<svg viewBox="0 0 24 24" width="1.1em" height="1.1em" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
        '<span class="typed">ESXXXX</span><span class="caret"></span><kbd>Ctrl K</kbd></div>' +
        '<div class="mx-d list">' +
        '<div class="hit"><b>ESXXXX</b><span>Acciones</span><span>STOCK</span></div>' +
        "<div><b>EMXXXX</b><span>CEDEARs</span><span>CEDEAR</span></div>" +
        "<div><b>DBXXXX</b><span>Bonos</span><span>BOND</span></div>" +
        "<div><b>RPXXXX</b><span>Cauciones y pases</span><span>REPURCHASE</span></div>" +
        "</div>" +
        "</div>",
    },
    {
      tab: "Homologación de APIs",
      href: "/homologacion/proceso",
      bar: "Homologación · relevamiento previo",
      title: "Homologación de APIs",
      text:
        "El camino a producción: el proceso en 3 pasos, las reglas de consumo obligatorias y el " +
        "relevamiento previo, que reemplaza la reunión inicial.",
      how:
        "Completá el relevamiento: vas a recibir un código de referencia y Soporte te envía las " +
        "credenciales de Demo. Podés volver a ver este tour con el botón <strong>Tour guiado</strong> " +
        "de la barra superior.",
      demo:
        '<div class="mx-tour__screen mx-demo-hml">' +
        '<div class="mx-d form"><h6>Relevamiento previo</h6>' +
        '<div class="fld">Responsable técnico<span><em style="--dl:0s">Equipo de integración</em></span></div>' +
        '<div class="fld">IP pública<span><em style="--dl:0.9s">203.0.113.10</em></span></div>' +
        '<div class="fld">Stack<span><em style="--dl:1.8s">Python · desarrollo propio</em></span></div>' +
        '<div class="send">Enviar relevamiento</div>' +
        "</div>" +
        '<div class="mx-d ok"><i>✓</i>Relevamiento enviado<small>Código de referencia y copia por correo</small></div>' +
        "</div>",
    },
  ];

  /* ----- utilidades ------------------------------------------------------- */

  function isDone() {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === "true";
    } catch (e) {
      return false;
    }
  }

  function markDone() {
    try {
      window.localStorage.setItem(STORAGE_KEY, "true");
    } catch (e) {
      /* sin almacenamiento: se vuelve a mostrar en la próxima carga */
    }
  }

  function isHome() {
    var path = window.location.pathname.replace(/\/+$/, "") || "/";
    return HOME_PATHS.indexOf(path) !== -1;
  }

  function urlParam() {
    try {
      return new URLSearchParams(window.location.search).get("tour");
    } catch (e) {
      return null;
    }
  }

  function norm(s) {
    return (s || "").replace(/\s+/g, " ").trim();
  }

  function isVisible(el) {
    if (!el || !el.getClientRects().length) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    if (r.bottom <= 0 || r.top >= window.innerHeight || r.right <= 0 || r.left >= window.innerWidth) return false;
    var cs = window.getComputedStyle(el);
    return cs.visibility !== "hidden" && cs.display !== "none" && cs.opacity !== "0";
  }

  // Busca la pestaña real de la barra superior por su texto (o por su enlace).
  // Ignora el menú lateral, el contenido y el footer, donde pueden repetirse.
  function findTab(step) {
    var scopes = [".nav-tabs", "#navbar", "header", "body"];
    var skip = "#sidebar-content, #content, #footer, .mx-tour, .mx-splash";
    for (var s = 0; s < scopes.length; s++) {
      var root = document.querySelector(scopes[s]);
      if (!root) continue;
      var els = root.querySelectorAll("a, button");
      var byHref = null;
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el.closest(skip)) continue;
        if (norm(el.textContent) === step.tab && isVisible(el)) return el;
        if (!byHref && s < 2 && step.href) {
          var href = el.getAttribute("href") || "";
          if (href.replace(/\/+$/, "") === step.href && isVisible(el)) byHref = el;
        }
      }
      if (byHref) return byHref;
    }
    return null;
  }

  /* ----- estado ----------------------------------------------------------- */

  var tour = null; // nodos y estado del tour abierto
  var launcher = null;
  var autoDone = false; // el tour automático ya se mostró o no corresponde
  var autoPending = false;
  var t0 = Date.now();

  /* ----- marcado ---------------------------------------------------------- */

  function build() {
    var root = document.createElement("div");
    root.className = "mx-tour is-entering";

    var segs = "";
    for (var i = 0; i < STEPS.length; i++) {
      segs +=
        '<li><button type="button" class="mx-tour__seg" data-mx-tour-go="' + i + '" aria-label="Ir al paso ' +
        (i + 1) + '"></button></li>';
    }

    root.innerHTML =
      '<div class="mx-tour__shade" data-side="top"></div>' +
      '<div class="mx-tour__shade" data-side="bottom"></div>' +
      '<div class="mx-tour__shade" data-side="left"></div>' +
      '<div class="mx-tour__shade" data-side="right"></div>' +
      '<div class="mx-tour__ring is-hidden" aria-hidden="true"></div>' +
      '<div class="mx-tour__card" role="dialog" aria-modal="true" aria-labelledby="mx-tour-title" aria-describedby="mx-tour-text" tabindex="-1">' +
      '  <div class="mx-tour__top">' +
      '    <span class="mx-tour__count" aria-live="polite" data-mx-tour-count></span>' +
      '    <span class="mx-tour__chip" data-mx-tour-chip></span>' +
      "  </div>" +
      '  <ol class="mx-tour__progress">' + segs + "</ol>" +
      '  <div class="mx-tour__body" data-mx-tour-body>' +
      '    <div class="mx-tour__stage" aria-hidden="true">' +
      '      <div class="mx-tour__stage-bar"><i></i><i></i><i></i><span data-mx-tour-bar></span><span class="mx-tour__stage-tag">Demo</span></div>' +
      '      <div data-mx-tour-demo></div>' +
      '      <div class="mx-tour__stage-time"></div>' +
      "    </div>" +
      '    <h2 class="mx-tour__title" id="mx-tour-title" data-mx-tour-title></h2>' +
      '    <p class="mx-tour__text" id="mx-tour-text" data-mx-tour-text></p>' +
      '    <p class="mx-tour__how"><b>Cómo usarlo</b><span data-mx-tour-how></span></p>' +
      "  </div>" +
      '  <div class="mx-tour__actions">' +
      '    <button type="button" class="mx-tour__btn mx-tour__btn--ghost" data-mx-tour-skip>Omitir</button>' +
      '    <span class="mx-tour__spacer"></span>' +
      '    <span class="mx-tour__keys" aria-hidden="true">← → · Esc</span>' +
      '    <button type="button" class="mx-tour__btn mx-tour__btn--secondary" data-mx-tour-prev>← Anterior</button>' +
      '    <button type="button" class="mx-tour__btn mx-tour__btn--primary" data-mx-tour-next>Siguiente →</button>' +
      "  </div>" +
      "</div>";

    function q(sel) {
      return root.querySelector(sel);
    }

    return {
      root: root,
      card: q(".mx-tour__card"),
      ring: q(".mx-tour__ring"),
      shades: {
        top: q('[data-side="top"]'),
        bottom: q('[data-side="bottom"]'),
        left: q('[data-side="left"]'),
        right: q('[data-side="right"]'),
      },
      count: q("[data-mx-tour-count]"),
      chip: q("[data-mx-tour-chip]"),
      body: q("[data-mx-tour-body]"),
      bar: q("[data-mx-tour-bar]"),
      demo: q("[data-mx-tour-demo]"),
      title: q("[data-mx-tour-title]"),
      text: q("[data-mx-tour-text]"),
      how: q("[data-mx-tour-how]"),
      skip: q("[data-mx-tour-skip]"),
      prev: q("[data-mx-tour-prev]"),
      next: q("[data-mx-tour-next]"),
      segs: root.querySelectorAll(".mx-tour__seg"),
      index: 0,
      target: null,
      closing: false,
      inertEls: [],
      observer: null,
      returnFocus: null,
    };
  }

  /* ----- posición del spotlight y la tarjeta ------------------------------ */

  function box(el, x, y, w, h) {
    el.style.left = Math.round(x) + "px";
    el.style.top = Math.round(y) + "px";
    el.style.width = Math.max(0, Math.round(w)) + "px";
    el.style.height = Math.max(0, Math.round(h)) + "px";
  }

  function layout() {
    if (!tour) return;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var t = tour.target && tour.target.isConnected && isVisible(tour.target) ? tour.target : null;
    var sh = tour.shades;

    if (t) {
      var r = t.getBoundingClientRect();
      var x1 = Math.max(0, r.left - SPOT_PAD);
      var y1 = Math.max(0, r.top - SPOT_PAD);
      var x2 = Math.min(vw, r.right + SPOT_PAD);
      var y2 = Math.min(vh, r.bottom + SPOT_PAD);
      box(sh.top, 0, 0, vw, y1);
      box(sh.bottom, 0, y2, vw, vh - y2);
      box(sh.left, 0, y1, x1, y2 - y1);
      box(sh.right, x2, y1, vw - x2, y2 - y1);
      box(tour.ring, x1, y1, x2 - x1, y2 - y1);
      tour.ring.classList.remove("is-hidden");
    } else {
      box(sh.top, 0, 0, vw, vh);
      box(sh.bottom, 0, vh, vw, 0);
      box(sh.left, 0, 0, 0, 0);
      box(sh.right, vw, 0, 0, 0);
      tour.ring.classList.add("is-hidden");
    }

    // En pantallas chicas la tarjeta se ubica por CSS (abajo, a todo el ancho).
    var card = tour.card;
    if (vw <= 640) {
      card.style.top = "";
      card.style.left = "";
      return;
    }
    var cw = card.offsetWidth;
    var ch = card.offsetHeight;
    var top;
    var left;
    if (t) {
      var tr = t.getBoundingClientRect();
      top = tr.bottom + SPOT_PAD + 14;
      left = tr.left + tr.width / 2 - cw / 2;
      if (top + ch > vh - 16) top = Math.max(16, (vh - ch) / 2);
    } else {
      top = (vh - ch) / 2;
      left = (vw - cw) / 2;
    }
    left = Math.min(Math.max(16, left), vw - cw - 16);
    top = Math.max(16, top);
    card.style.top = Math.round(top) + "px";
    card.style.left = Math.round(left) + "px";
  }

  /* ----- render de cada paso ---------------------------------------------- */

  function render(i, dir) {
    var step = STEPS[i];
    var last = i === STEPS.length - 1;
    tour.index = i;

    tour.count.textContent = "Paso " + (i + 1) + " de " + STEPS.length;
    tour.chip.textContent = step.tab;
    tour.bar.textContent = step.bar;
    tour.demo.innerHTML = step.demo; // reinicia las animaciones de la demo
    tour.title.textContent = step.title;
    tour.text.textContent = step.text;
    tour.how.innerHTML = step.how;

    for (var s = 0; s < tour.segs.length; s++) {
      tour.segs[s].classList.toggle("is-done", s < i);
      tour.segs[s].classList.toggle("is-current", s === i);
      if (s === i) tour.segs[s].setAttribute("aria-current", "step");
      else tour.segs[s].removeAttribute("aria-current");
    }

    tour.prev.hidden = i === 0;
    tour.next.textContent = last ? "Comenzar →" : "Siguiente →";

    if (dir) {
      tour.body.style.setProperty("--t-dir", dir > 0 ? "14px" : "-14px");
      tour.body.classList.remove("is-swapping");
      void tour.body.offsetWidth; // reinicia la animación de cambio de paso
      tour.body.classList.add("is-swapping");
    }

    tour.target = findTab(step);
    layout();
  }

  function go(i) {
    if (!tour || tour.closing) return;
    if (i < 0 || i >= STEPS.length || i === tour.index) return;
    render(i, i > tour.index ? 1 : -1);
  }

  function next() {
    if (!tour) return;
    if (tour.index === STEPS.length - 1) close();
    else go(tour.index + 1);
  }

  function prev() {
    if (tour) go(tour.index - 1);
  }

  /* ----- apertura y cierre ------------------------------------------------ */

  function setBackgroundInert(on) {
    if (on) {
      Array.prototype.forEach.call(document.body.children, function (el) {
        if (el === tour.root || /^(SCRIPT|STYLE|LINK|NOSCRIPT)$/.test(el.tagName)) return;
        if (el.hasAttribute("inert")) return;
        el.setAttribute("inert", "");
        tour.inertEls.push(el);
      });
    } else {
      tour.inertEls.forEach(function (el) {
        el.removeAttribute("inert");
      });
      tour.inertEls = [];
    }
  }

  function focusables() {
    return Array.prototype.filter.call(tour.card.querySelectorAll("button"), function (b) {
      return !b.hidden && !b.disabled;
    });
  }

  function onKey(e) {
    if (!tour || tour.closing) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      next();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      prev();
    } else if (e.key === "Tab") {
      // El foco queda dentro de la tarjeta.
      var f = focusables();
      if (!f.length) return;
      var idx = f.indexOf(document.activeElement);
      e.preventDefault();
      var n = e.shiftKey ? (idx <= 0 ? f.length - 1 : idx - 1) : idx === -1 || idx === f.length - 1 ? 0 : idx + 1;
      f[n].focus();
    }
  }

  var resizeRaf = 0;
  function onResize() {
    if (resizeRaf) return;
    resizeRaf = window.requestAnimationFrame(function () {
      resizeRaf = 0;
      if (tour) {
        tour.target = findTab(STEPS[tour.index]);
        layout();
      }
      placeLauncher();
    });
  }

  function open(startAt) {
    if (tour) return;
    if (document.querySelector(".mx-splash")) return; // primero el splash
    tour = build();
    tour.returnFocus = document.activeElement;

    tour.skip.addEventListener("click", function () {
      close();
    });
    tour.prev.addEventListener("click", prev);
    tour.next.addEventListener("click", next);
    Array.prototype.forEach.call(tour.segs, function (b) {
      b.addEventListener("click", function () {
        go(parseInt(b.getAttribute("data-mx-tour-go"), 10));
      });
    });

    document.body.appendChild(tour.root);
    document.documentElement.classList.add("mx-tour-open");
    setBackgroundInert(true);
    document.addEventListener("keydown", onKey, true);

    render(startAt || 0, 0);

    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        if (tour) tour.root.classList.remove("is-entering");
      });
    });
    try {
      tour.card.focus({ preventScroll: true });
    } catch (e) {
      tour.card.focus();
    }

    // Si el framework vuelve a renderizar el <body> y quita el tour, se reinserta.
    if (window.MutationObserver) {
      var root = tour.root;
      tour.observer = new MutationObserver(function () {
        if (tour && !tour.closing && !document.body.contains(root)) {
          document.body.appendChild(root);
          setBackgroundInert(true);
        }
      });
      tour.observer.observe(document.body, { childList: true });
    }
  }

  // Omitir, Escape y "Comenzar →" cierran el tour y lo marcan como completado.
  function close() {
    if (!tour || tour.closing) return;
    var t = tour;
    t.closing = true;
    markDone();
    if (t.observer) t.observer.disconnect();
    document.removeEventListener("keydown", onKey, true);
    document.documentElement.classList.remove("mx-tour-open");
    setBackgroundInert(false);
    t.root.classList.add("is-leaving");
    window.setTimeout(function () {
      if (t.root.parentNode) t.root.parentNode.removeChild(t.root);
      if (tour === t) tour = null;
      var back = t.returnFocus;
      if (back && back.isConnected && typeof back.focus === "function") {
        try {
          back.focus({ preventScroll: true });
        } catch (e) {
          /* sin foco previo */
        }
      }
    }, LEAVE_MS);
  }

  function safeOpen(startAt) {
    try {
      open(startAt);
    } catch (e) {
      // Si algo falla, la documentación tiene que seguir siendo usable.
      document.documentElement.classList.remove("mx-tour-open");
      if (tour) {
        if (tour.observer) tour.observer.disconnect();
        setBackgroundInert(false);
        if (tour.root.parentNode) tour.root.parentNode.removeChild(tour.root);
        tour = null;
      }
      document.removeEventListener("keydown", onKey, true);
      if (window.console) console.warn("[tour] no se pudo mostrar:", e);
    }
  }

  /* ----- botón para relanzar el tour -------------------------------------- */

  function createLauncher() {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "mx-tour-launcher";
    b.setAttribute("aria-label", "Abrir el tour guiado de la documentación");
    b.title = "Tour guiado";
    b.innerHTML =
      '<span class="mx-tour-launcher__icon" aria-hidden="true">?</span>' +
      '<span class="mx-tour-launcher__label">Tour guiado</span>';
    b.addEventListener("click", function () {
      safeOpen(0);
    });
    return b;
  }

  function placeLauncher() {
    if (!document.body) return;
    if (!launcher) launcher = createLauncher();
    var cta = document.getElementById("topbar-cta-button");
    if (cta && cta.parentNode && isVisible(cta)) {
      launcher.classList.remove("mx-tour-launcher--floating");
      if (launcher.parentNode !== cta.parentNode || launcher.nextSibling !== cta) {
        cta.parentNode.insertBefore(launcher, cta);
      }
    } else {
      launcher.classList.add("mx-tour-launcher--floating");
      if (launcher.parentNode !== document.body) document.body.appendChild(launcher);
    }
  }

  var placeRaf = 0;
  function schedulePlace() {
    if (placeRaf) return;
    placeRaf = window.requestAnimationFrame(function () {
      placeRaf = 0;
      placeLauncher();
    });
  }

  /* ----- arranque --------------------------------------------------------- */

  function pageReady() {
    return document.readyState === "complete" || Date.now() - t0 > 4000;
  }

  var timer = 0;
  function tick() {
    if (!pageReady()) return;

    if (!launcher || !launcher.isConnected) placeLauncher();

    if (autoDone || autoPending) return;
    var param = urlParam();
    var forced = param === "1";
    if (param === "0" || (!forced && isDone())) {
      autoDone = true;
      return;
    }
    if (!forced && !isHome()) return; // sigue esperando una navegación a la home
    if (tour || document.querySelector(".mx-splash")) return; // espera a que se cierre el splash
    autoPending = true;
    window.setTimeout(function () {
      autoPending = false;
      if (tour || document.querySelector(".mx-splash")) return; // se reintenta en el próximo tick
      if (!forced && !isHome()) return;
      autoDone = true;
      safeOpen(0);
    }, 600);
  }

  function start() {
    tick();
    timer = window.setInterval(function () {
      tick();
      if (autoDone && launcher && launcher.isConnected) {
        // Ya no hace falta revisar la ruta; el observer mantiene el botón.
        window.clearInterval(timer);
      }
    }, 500);

    // Mintlify puede volver a renderizar la barra superior al navegar:
    // si el botón desaparece, se vuelve a ubicar.
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (pageReady() && (!launcher || !launcher.isConnected)) schedulePlace();
      }).observe(document.body, { childList: true, subtree: true });
    }
    window.addEventListener("resize", onResize);

    // API mínima para soporte: window.MatrizOmsTour.open() / .reset()
    window.MatrizOmsTour = {
      open: function () {
        safeOpen(0);
      },
      reset: function () {
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch (e) {
          /* sin almacenamiento */
        }
      },
    };
  }

  if (document.body) {
    start();
  } else {
    document.addEventListener("DOMContentLoaded", start);
  }
})();
