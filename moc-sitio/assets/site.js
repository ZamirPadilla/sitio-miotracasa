/* =========================================================
   Mi Otra Casa — comportamiento del sitio
   Todo es progresivo: sin JS la página sigue siendo legible.

   Cada pieza es una función que busca sus elementos y, si la
   página no los tiene, no hace nada. Al final se llaman todas.

    1. Menú lateral (1b. barra transparente sobre la portada)
    2. Video de portada
    3. Filtros de suites
    4. Visor (lightbox con carrusel) de las galerías
    5. Carrusel único (un día en la casa, experiencias)
    6. Reservar fijo en teléfono
    7. Apariciones al entrar en pantalla
    8. Resumen del formulario de reserva
    9. Mapa que no captura el scroll
   10. Portada con fotos que cambian solas
   11. Video que se expande con el scroll
   12. Título de portada que baja con el scroll
   ========================================================= */
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  var menosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var idioma = document.documentElement.lang === 'en' ? 'en' : 'es';
  var texto = function (es, en) { return idioma === 'en' ? en : es; };


  /* ---------- 1. Menú lateral ---------- */
  function iniciarMenu() {
    var cortina = document.getElementById('cortina');
    if (!cortina) { return; }
    var abrir = document.getElementById('abrir');
    var cerrar = document.getElementById('cerrar');
    var velo = cortina.querySelector('.velo');
    var panel = cortina.querySelector('.panel');
    var ultimoFoco = null;

    var enfocables = function () {
      return panel.querySelectorAll('a[href], button:not([disabled])');
    };

    var abrirMenu = function () {
      ultimoFoco = document.activeElement;
      cortina.classList.add('abierta');
      cortina.removeAttribute('aria-hidden');
      abrir.setAttribute('aria-expanded', 'true');
      document.documentElement.classList.add('sin-scroll');
      document.body.classList.add('sin-scroll');
      window.setTimeout(function () { cerrar.focus(); }, menosMovimiento ? 0 : 380);
    };

    var cerrarMenu = function () {
      cortina.classList.remove('abierta');
      cortina.setAttribute('aria-hidden', 'true');
      abrir.setAttribute('aria-expanded', 'false');
      document.documentElement.classList.remove('sin-scroll');
      document.body.classList.remove('sin-scroll');
      if (ultimoFoco) { ultimoFoco.focus({ preventScroll: true }); }   // sin saltar: la barra es sticky
    };

    abrir.addEventListener('click', abrirMenu);
    cerrar.addEventListener('click', cerrarMenu);
    velo.addEventListener('click', cerrarMenu);
    panel.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', cerrarMenu);
    });

    // el foco no se sale del panel mientras está abierto
    cortina.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { cerrarMenu(); return; }
      if (e.key !== 'Tab') { return; }
      var lista = enfocables();
      if (!lista.length) { return; }
      var primero = lista[0], ultimo = lista[lista.length - 1];
      if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
    });
  }


  /* ---------- 1b. Barra: transparente sobre la portada solo arriba del todo;
     se oculta al bajar y reaparece al subir ---------- */
  function iniciarBarra() {
    var barra = document.querySelector('.barra');
    if (!barra) { return; }
    var raiz = document.documentElement;
    var pendiente = false;
    var ultimo = window.scrollY;
    var MARGEN = 6;   // px de scroll antes de cambiar, para que no parpadee

    var ocultar = function (si) {
      // con el menú abierto o el foco del teclado dentro de la barra, la barra no se esconde
      if (si && (raiz.classList.contains('sin-scroll') || barra.contains(document.activeElement))) { si = false; }
      barra.classList.toggle('barra--oculta', si);
      raiz.classList.toggle('barra-oculta', si);
    };

    var revisar = function () {
      pendiente = false;
      var y = window.scrollY;
      barra.classList.toggle('barra--solida', y > 8);
      var alto = barra.offsetHeight;
      if (y <= alto) { ocultar(false); }                  // arriba del todo, siempre visible
      else if (y > ultimo + MARGEN) { ocultar(true); }    // bajando
      else if (y < ultimo - MARGEN) { ocultar(false); }   // subiendo
      else { return; }                                    // movimiento mínimo: no se toca 'ultimo'
      ultimo = y;
    };
    barra.addEventListener('focusin', function () { ocultar(false); });
    window.addEventListener('scroll', function () {
      if (!pendiente) { pendiente = true; requestAnimationFrame(revisar); }
    }, { passive: true });
    revisar();
  }


  /* ---------- 2. Videos de portada: en bucle, sin sonido; se pausan fuera de pantalla ----------
     Sirve para cualquier banner con <video class="fondo">. El botón de pausa (#control) es opcional. */
  function iniciarVideo() {
    var videos = document.querySelectorAll('.portada video.fondo, .say-intro video');
    if (!videos.length) { return; }
    videos.forEach(function (video) {
      video.loop = true; video.muted = true;
      if (menosMovimiento) { video.removeAttribute('autoplay'); video.pause(); return; }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entradas) {
          entradas.forEach(function (e) {
            if (e.isIntersecting) { if (!video.dataset.pausadoAMano) { video.play().catch(function () {}); } }
            else if (!video.paused) { video.pause(); }
          });
        }, { threshold: 0.15 }).observe(video);
      }
    });
    var video = document.getElementById('video');
    var control = document.getElementById('control');
    if (!video || !control) { return; }
    var PAUSA = '&#10073;&#10073;', PLAY = '&#9654;';

    var pintar = function () {
      var pausado = video.paused;
      // el botón con íconos SVG (.slides-control) solo cambia de estado; el antiguo (.control) usa glifos
      if (control.classList.contains('slides-control')) { control.setAttribute('aria-pressed', String(pausado)); }
      else { control.innerHTML = pausado ? PLAY : PAUSA; }
      control.setAttribute('aria-label', pausado ? texto('Reproducir video', 'Play video') : texto('Pausar video', 'Pause video'));
    };

    control.addEventListener('click', function () {
      if (video.paused) { video.play(); } else { video.pause(); }
      pintar();
      // si quien visita lo pausó, no se reanuda solo al volver a la pantalla
      video.dataset.pausadoAMano = video.paused ? '1' : '';
    });

    if (menosMovimiento) { video.pause(); }

    // no gastar batería ni datos con el video fuera de pantalla
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entradas) {
        entradas.forEach(function (e) {
          if (e.isIntersecting) {
            if (!video.dataset.pausadoAMano && !menosMovimiento) { video.play().catch(function () {}); }
          } else if (!video.paused) {
            video.pause();
          }
          pintar();
        });
      }, { threshold: 0.15 }).observe(video);
    }

    video.addEventListener('play', pintar);
    video.addEventListener('pause', pintar);
    pintar();
  }


  /* ---------- 3. Filtros de suites ---------- */
  function iniciarFiltros() {
    var filtros = document.getElementById('filtros');
    if (!filtros) { return; }
    var botones = filtros.querySelectorAll('button');
    var suites = document.querySelectorAll('.suite');
    var aviso = document.getElementById('sin-resultados');

    botones.forEach(function (b) {
      b.addEventListener('click', function () {
        var tipo = b.dataset.tipo;
        botones.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        var visibles = 0;
        suites.forEach(function (c) {
          var mostrar = (tipo === 'todas' || c.dataset.tipo === tipo);
          c.hidden = !mostrar;
          if (mostrar) { visibles++; }
        });
        if (aviso) { aviso.hidden = visibles > 0; }
      });
    });
  }


  /* ---------- 3b. Filtros de la galería: por área de la casa o por suite ---------- */
  function iniciarFiltrosGaleria() {
    var caja = document.getElementById('filtros-galeria');
    var galeria = document.getElementById('galeria');
    if (!caja || !galeria) { return; }
    var botones = caja.querySelectorAll('button');
    var fotos = galeria.querySelectorAll(':scope > figure');
    var estado = document.getElementById('galeria-estado');
    botones.forEach(function (b) {
      b.addEventListener('click', function () {
        var g = b.dataset.grupo, n = 0;
        botones.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        fotos.forEach(function (f) {
          var ver = g === 'todas' || f.dataset.grupo === g;
          f.hidden = !ver;
          if (ver) { n++; }
        });
        if (estado) { estado.textContent = n + texto(' fotos', ' photos'); }
      });
    });
  }


  /* ---------- 4. Visor (lightbox con carrusel) de las galerías de la casa y de las suites ---------- */
  function iniciarVisor() {
    var visor = document.getElementById('visor');
    var galeria = document.getElementById('galeria');
    if (!visor || !galeria) { return; }
    var img = visor.querySelector('.visor-figura img');
    var pie = visor.querySelector('.visor-pie');
    var contador = visor.querySelector('.visor-contador');
    var ant = visor.querySelector('.visor-ant');
    var sig = visor.querySelector('.visor-sig');
    var cerrar = visor.querySelector('.visor-cerrar');
    var dos = function (n) { return (n < 10 ? '0' : '') + n; };

    // la casa usa <figure>; las suites, <a href="foto grande"> (sin JS el enlace abre la foto)
    var piezas = Array.prototype.slice.call(galeria.querySelectorAll(':scope > figure, :scope > a'));
    if (!piezas.length) { return; }
    var fotos = piezas.map(function (p) {
      var im = p.querySelector('img');
      return {
        src: im.dataset.grande || (p.tagName === 'A' && p.getAttribute('href')) || im.currentSrc || im.src,
        srcset: im.getAttribute('srcset') || '',
        alt: im.alt
      };
    });
    var actual = 0, abierto = false, origen = null;

    // en la galería con filtros solo se recorren las fotos visibles
    var orden = piezas.map(function (p, j) { return j; });
    var mostrar = function (j) {
      actual = (j + orden.length) % orden.length;
      var f = fotos[orden[actual]];
      img.removeAttribute('src');
      if (f.srcset) { img.srcset = f.srcset; img.sizes = '(max-width: 640px) 100vw, 86vw'; } else { img.removeAttribute('srcset'); }
      img.src = f.src;
      img.alt = f.alt;
      pie.textContent = f.alt;
      contador.textContent = dos(actual + 1) + ' / ' + dos(orden.length);
      ant.hidden = sig.hidden = orden.length < 2;
    };

    var abrir = function (j) {
      origen = piezas[j];
      orden = piezas.map(function (p, n) { return n; }).filter(function (n) { return !piezas[n].hidden; });
      mostrar(Math.max(0, orden.indexOf(j)));
      abierto = true;
      visor.classList.add('abierto');
      visor.removeAttribute('aria-hidden');
      document.documentElement.classList.add('sin-scroll');
      document.body.classList.add('sin-scroll');
      cerrar.focus();
      requestAnimationFrame(function () { if (abierto && !visor.contains(document.activeElement)) { cerrar.focus(); } });
    };

    var ocultar = function () {
      if (!abierto) { return; }
      abierto = false;
      visor.classList.remove('abierto');
      visor.setAttribute('aria-hidden', 'true');
      document.documentElement.classList.remove('sin-scroll');
      document.body.classList.remove('sin-scroll');
      if (origen) { origen.focus(); }   // el foco vuelve a la miniatura
    };

    piezas.forEach(function (p, j) {
      if (p.tagName !== 'A') {
        p.setAttribute('role', 'button');
        p.setAttribute('tabindex', '0');
      }
      p.setAttribute('aria-haspopup', 'dialog');
      p.addEventListener('click', function (e) { e.preventDefault(); abrir(j); });
      p.addEventListener('keydown', function (e) {
        if (p.tagName !== 'A' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abrir(j); }
      });
    });

    ant.addEventListener('click', function () { mostrar(actual - 1); });
    sig.addEventListener('click', function () { mostrar(actual + 1); });
    cerrar.addEventListener('click', ocultar);
    // clic fuera de la imagen (fondo, márgenes, pie): cierra
    visor.addEventListener('click', function (e) {
      if (e.target.closest('button') || e.target === img) { return; }
      ocultar();
    });

    visor.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); ocultar(); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); mostrar(actual - 1); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); mostrar(actual + 1); return; }
      if (e.key === 'Home') { e.preventDefault(); mostrar(0); return; }
      if (e.key === 'End') { e.preventDefault(); mostrar(orden.length - 1); return; }
      if (e.key !== 'Tab') { return; }
      // el foco no sale del visor mientras está abierto
      var lista = Array.prototype.filter.call(visor.querySelectorAll('button'), function (b) { return !b.hidden; });
      var primero = lista[0], ultimo = lista[lista.length - 1];
      if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
    });
    // si el foco escapa (clic en la imagen, por ejemplo), vuelve al visor
    document.addEventListener('focusin', function (e) {
      if (abierto && !visor.contains(e.target)) { cerrar.focus(); }
    });

    // deslizar en teléfono
    var x0 = null;
    img.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
    img.addEventListener('pointerup', function (e) {
      if (x0 === null) { return; }
      var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { mostrar(actual + (dx < 0 ? 1 : -1)); }
    });
  }


  /* ---------- 5. Carrusel único: flechas, contador, arrastre con mouse, swipe y teclado ---------- */
  function iniciarCarrusel(car) {
    var pista = car.querySelector('.carrusel-pista');
    var items = Array.prototype.slice.call(pista.querySelectorAll('.carrusel-item'));
    var ant = car.querySelector('.carrusel-ant');
    var sig = car.querySelector('.carrusel-sig');
    var actualEl = car.querySelector('.carrusel-actual');
    var avance = car.querySelector('.carrusel-avance i');
    var n = items.length;
    var dos = function (x) { return (x < 10 ? '0' : '') + x; };
    var suave = menosMovimiento ? 'auto' : 'smooth';

    // índice de la pieza alineada al inicio de la pista
    var indice = function () {
      var inicio = pista.scrollLeft, mejor = 0, dist = Infinity;
      items.forEach(function (it, j) {
        var d = Math.abs(it.offsetLeft - items[0].offsetLeft - inicio);
        if (d < dist) { dist = d; mejor = j; }
      });
      // al final de la pista cuenta la última, aunque no llegue a alinearse
      if (pista.scrollLeft + pista.clientWidth >= pista.scrollWidth - 2) { mejor = n - 1; }
      return mejor;
    };

    var ir = function (j) {
      j = Math.max(0, Math.min(n - 1, j));
      pista.scrollTo({ left: items[j].offsetLeft - items[0].offsetLeft, behavior: suave });
    };

    var pintar = function () {
      var j = indice();
      actualEl.textContent = dos(j + 1);
      // barra de avance: ancho = lo que se ve de la pista; posición = cuánto se ha recorrido
      if (avance) {
        var max = pista.scrollWidth - pista.clientWidth, parte = Math.min(1, pista.clientWidth / pista.scrollWidth);
        avance.style.setProperty('--a', parte.toFixed(4));
        avance.style.setProperty('--b', (max > 0 ? (pista.scrollLeft / max) * (1 / parte - 1) : 0).toFixed(4));
      }
      ant.setAttribute('aria-disabled', String(pista.scrollLeft <= 2));
      sig.setAttribute('aria-disabled', String(pista.scrollLeft + pista.clientWidth >= pista.scrollWidth - 2));
    };

    // anterior / siguiente según la posición real de la pista: al final, «anterior» lleva a la pieza
    // que queda justo antes de lo que se ve (antes no se movía porque la penúltima no podía alinearse)
    var desde = function (j) { return items[j].offsetLeft - items[0].offsetLeft; };
    var previa = function () { var x = pista.scrollLeft; for (var j = n - 1; j >= 0; j--) { if (desde(j) < x - 4) { return j; } } return 0; };
    var proxima = function () { var x = pista.scrollLeft; for (var j = 0; j < n; j++) { if (desde(j) > x + 4) { return j; } } return n - 1; };
    ant.addEventListener('click', function () { if (ant.getAttribute('aria-disabled') !== 'true') { ir(previa()); } });
    sig.addEventListener('click', function () { if (sig.getAttribute('aria-disabled') !== 'true') { ir(proxima()); } });

    var espera = null;
    pista.addEventListener('scroll', function () {
      if (espera) { cancelAnimationFrame(espera); }
      espera = requestAnimationFrame(pintar);
    }, { passive: true });
    window.addEventListener('resize', pintar);

    pista.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); ir(previa()); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); ir(proxima()); }
      else if (e.key === 'Home') { e.preventDefault(); ir(0); }
      else if (e.key === 'End') { e.preventDefault(); ir(n - 1); }
    });

    // arrastre con mouse (el táctil ya desliza de forma nativa)
    var arrastre = null;
    pista.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) { return; }
      arrastre = { x: e.clientX, left: pista.scrollLeft, movio: false };
    });
    window.addEventListener('pointermove', function (e) {
      if (!arrastre) { return; }
      var dx = e.clientX - arrastre.x;
      if (!arrastre.movio && Math.abs(dx) > 5) { arrastre.movio = true; pista.classList.add('arrastrando'); }
      if (arrastre.movio) { pista.scrollLeft = arrastre.left - dx; }
    });
    window.addEventListener('pointerup', function () {
      if (!arrastre) { return; }
      var movio = arrastre.movio; arrastre = null;
      if (!movio) { return; }
      pista.classList.remove('arrastrando');
      ir(indice());
      // el clic que cierra el arrastre no cuenta como clic
      pista.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); }, { capture: true, once: true });
    });

    pintar();
  }

  function iniciarCarruseles() {
    document.querySelectorAll('.carrusel').forEach(iniciarCarrusel);
  }


  /* ---------- 10. Portada con fotos que cambian solas ---------- */
  function iniciarSlides() {
    var portada = document.querySelector('.portada--slides');
    if (!portada) { return; }
    var slides = Array.prototype.slice.call(portada.querySelectorAll('.slide'));
    var boton = portada.querySelector('.slides-control');
    var intervalo = parseInt(portada.querySelector('.slides').dataset.intervalo, 10) || 6000;
    portada.classList.add('con-js');
    if (slides.length < 2) { if (boton) { boton.hidden = true; } return; }

    var actual = 0, timer = null;
    var pausadoAMano = menosMovimiento;   // con movimiento reducido no rota sola
    var enPausaTemporal = false;          // cursor encima o foco dentro
    var visible = true;

    // carga diferida: las fotos 2..n traen data-srcset/data-src
    var cargar = function (slide) {
      slide.querySelectorAll('[data-srcset]').forEach(function (el) { el.srcset = el.dataset.srcset; el.removeAttribute('data-srcset'); });
      slide.querySelectorAll('img[data-src]').forEach(function (el) { el.src = el.dataset.src; el.removeAttribute('data-src'); });
    };

    var mostrar = function (j) {
      var nuevo = slides[j];
      cargar(nuevo);
      cargar(slides[(j + 1) % slides.length]);   // la siguiente se va bajando antes de que toque
      var img = nuevo.querySelector('img');
      var pasar = function () {
        // la que sale conserva su movimiento mientras se desvanece (sin salto de escala)
        var sale = slides[actual];
        if (sale !== nuevo) {
          sale.classList.add('es-saliente');
          clearTimeout(sale._t);
          sale._t = setTimeout(function () { sale.classList.remove('es-saliente'); }, 2600);
        }
        nuevo.classList.remove('es-saliente');
        slides[actual].classList.remove('es-visible');
        slides[actual].setAttribute('aria-hidden', 'true');
        nuevo.classList.add('es-visible');
        nuevo.removeAttribute('aria-hidden');
        actual = j;
      };
      if (img.complete && img.naturalWidth) { pasar(); } else { img.addEventListener('load', pasar, { once: true }); }
    };

    // En el lienzo de diseño (window.__mocLienzo) la vista general dibuja cada página en un marco
    // de miles de px de alto: ahí no rota sola, para no repintar todo el lienzo. En Play, con la
    // página del alto de la pantalla, sí rota.
    var lienzoQuieto = function () {
      return !!window.__mocLienzo && window.innerHeight > 2400;
    };
    var programar = function () {
      clearInterval(timer); timer = null;
      if (!pausadoAMano && !enPausaTemporal && visible && !document.hidden && !lienzoQuieto()) {
        timer = setInterval(function () { mostrar((actual + 1) % slides.length); }, intervalo);
      }
    };

    var pintarBoton = function () {
      if (!boton) { return; }
      boton.setAttribute('aria-pressed', String(pausadoAMano));
      boton.setAttribute('aria-label', pausadoAMano ? boton.dataset.reanudar : boton.dataset.pausar);
    };

    if (boton) boton.addEventListener('click', function () {
      pausadoAMano = !pausadoAMano;
      if (!pausadoAMano) { mostrar((actual + 1) % slides.length); }
      pintarBoton(); programar();
    });
    portada.addEventListener('focusin', function () { enPausaTemporal = true; programar(); });
    portada.addEventListener('focusout', function (e) {
      if (!portada.contains(e.relatedTarget)) { enPausaTemporal = false; programar(); }
    });
    document.addEventListener('visibilitychange', programar);
    window.addEventListener('resize', programar);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; programar(); }).observe(portada);
    }
    // la segunda foto empieza a bajar cuando la página ya cargó
    window.addEventListener('load', function () { cargar(slides[1]); });

    pintarBoton(); programar();
  }


  /* ---------- 12. Titulares de portada que se disuelven con el scroll (ronda 8) ----------
     Al bajar, el titular y su rótulo se desvanecen con un desenfoque progresivo, suben apenas y se
     reducen un poco. El scroll se suaviza (inercia) para que el efecto sea lento y continuo, nunca a
     saltos. Se aplica a un envoltorio interno para no chocar con la entrada del titular. */
  function iniciarTituloPortada() {
    if (menosMovimiento) { return; }
    var portadas = Array.prototype.slice.call(document.querySelectorAll('main > .portada:first-child'));
    if (!portadas.length) { return; }
    var items = portadas.map(function (portada) {
      var txt = portada.querySelector('.txt');
      if (!txt) { return null; }
      var capa = document.createElement('div'); capa.className = 'txt__capa';
      while (txt.firstChild) { capa.appendChild(txt.firstChild); }
      txt.appendChild(capa);
      return { portada: portada, capa: capa };
    }).filter(Boolean);
    scrollSuave(function (y) {
      items.forEach(function (it) {
        var alto = it.portada.offsetHeight || window.innerHeight;
        var t = Math.max(0, Math.min(1, y / (alto * 0.62)));
        t = t * t * (3 - 2 * t);                       // entra y sale suave (smoothstep)
        it.capa.style.opacity = (1 - t).toFixed(3);
        it.capa.style.filter = t > 0.001 ? 'blur(' + (t * 18).toFixed(2) + 'px)' : '';
        it.capa.style.transform = t > 0.001 ? 'translate3d(0,' + (-t * 70).toFixed(1) + 'px,0) scale(' + (1 - t * 0.05).toFixed(4) + ')' : '';
      });
    });
  }


  /* ---------- 11. Video que se expande con el scroll ---------- */
  function iniciarVideoExpandible() {
    var seccion = document.querySelector('.video-expandible');
    if (!seccion) { return; }
    var marco = seccion.querySelector('.video-expandible__marco');
    var video = seccion.querySelector('.video-expandible__media');
    var control = seccion.querySelector('.video-expandible__control');

    // escala ligada al scroll: solo se lee la posición; el scroll nunca se toca
    if (!menosMovimiento) {
      var pendiente = false;
      var calcular = function () {
        pendiente = false;
        var r = seccion.getBoundingClientRect();
        var recorrido = seccion.offsetHeight - window.innerHeight;
        var p = recorrido > 0 ? Math.min(1, Math.max(0, -r.top / (recorrido * 0.6))) : 1;
        marco.style.setProperty('--p', p.toFixed(3));
      };
      var pedir = function () { if (!pendiente) { pendiente = true; requestAnimationFrame(calcular); } };
      window.addEventListener('scroll', pedir, { passive: true });
      window.addEventListener('resize', pedir);
      calcular();
    }

    // el video llega cuando exista (data-src en la etiqueta) y solo al acercarse a la pantalla
    if (!video.dataset.src) { return; }
    var cargado = false;
    var cargar = function () {
      if (cargado) { return; }
      cargado = true;
      var movil = window.matchMedia('(max-width: 767px)').matches;
      video.src = (movil && video.dataset.srcMovil) || video.dataset.src;
      video.hidden = false;
      control.hidden = false;
      if (!menosMovimiento) { video.play().catch(function () {}); }
      pintar();
    };
    var pintar = function () {
      control.setAttribute('aria-pressed', String(video.paused));
      control.setAttribute('aria-label', video.paused ? control.dataset.reanudar : control.dataset.pausar);
    };
    control.addEventListener('click', function () {
      if (video.paused) { video.play(); } else { video.pause(); }
    });
    video.addEventListener('play', pintar);
    video.addEventListener('pause', pintar);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en, obs) {
        if (en[0].isIntersecting) { cargar(); obs.disconnect(); }
      }, { rootMargin: '300px 0px' }).observe(seccion);
    } else {
      cargar();
    }
  }


  /* ---------- 6. Reservar fijo en teléfono, ya pasada la portada ---------- */
  function iniciarReservarMovil() {
    var fijo = document.querySelector('.reservar-movil');
    if (!fijo) { return; }
    var revisar = function () { fijo.classList.toggle('visible', window.scrollY > window.innerHeight * 0.6); };
    window.addEventListener('scroll', revisar, { passive: true });
    revisar();
  }


  /* ---------- 7. Apariciones al entrar en pantalla ---------- */
  function iniciarApariciones() {
    var reveladas = document.querySelectorAll('.rev');
    if (!reveladas.length) { return; }
    if (!('IntersectionObserver' in window) || menosMovimiento) {
      reveladas.forEach(function (el) { el.classList.add('vista'); });
      return;
    }
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('vista'); obs.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    reveladas.forEach(function (el) { obs.observe(el); });
  }


  /* ---------- 7b. Dosificar contenido denso: títulos, listas y fotos aparecen escalonados ----------
     Solo en los apartados con data-dosis. Sin JS, sin IntersectionObserver o con movimiento reducido,
     todo se ve desde el inicio; la clase dosis-activa en <html> es la que permite ocultar. */
  function iniciarDosis() {
    if (!('IntersectionObserver' in window) || menosMovimiento) { return; }
    var main = document.getElementById('contenido') || document.body;
    var fuera = '.portada, .suite-portada, .say-hero, .say-intro, .visor, .entrada-logo, .error-say, .filtros-galeria, form, .resumen, .tarjeta-reserva';

    // ronda 3: animación en todo el sitio. Los títulos y las fotos se marcan solos;
    // los textos que acompañan a un título entran justo después de él.
    main.querySelectorAll('h1.display, h2.display, h2:not(.oculto-visual):not(.display)').forEach(function (h) {
      if (h.closest(fuera) || h.closest('[data-dosis="lista"], [data-dosis="fotos"]')) { return; }
      h.setAttribute('data-dosis', 'titulo');
      var sig = h.nextElementSibling, n = 0;
      while (sig && n < 2 && sig.tagName === 'P' && !sig.closest(fuera)) { sig.classList.add('dosis-txt'); sig = sig.nextElementSibling; n++; }
    });
    main.querySelectorAll('img').forEach(function (im) {
      if (im.closest(fuera) || im.closest('[data-dosis="fotos"]') || im.closest('.explora') || im.classList.contains('alt') || im.closest('.rota') || im.closest('.carrusel-pista') || im.closest('.acerca__video, .completa__mosaico, .galeria--mosaico, .cc-espacio, .suite-fotos, .servicio-foto, .suite--casa .foto')) { return; }
      im.classList.add('dosis-img');
    });

    var titulos = document.querySelectorAll('[data-dosis="titulo"]');
    document.querySelectorAll('.portada .cartel, .suite-portada .cartel').forEach(function (h) {
      partirLetras(h);
      // portadas interiores: el titular entra al cargar; la del inicio, al despertar (reposo)
      if (!h.closest('.portada--reposo')) { setTimeout(function () { h.classList.add('cartel--on'); }, 350); }
    });
    titulos.forEach(partirPalabras);
    document.querySelectorAll('[data-dosis="lista"], [data-dosis="fotos"]').forEach(function (c) {
      Array.prototype.forEach.call(c.children, function (h, n) { h.style.setProperty('--i', n); });
    });

    // se ocultan sin transición (no deben verse desaparecer) y después se observan
    var raizDoc = document.documentElement;
    raizDoc.classList.add('dosis-activa', 'dosis-sin-trans');
    void raizDoc.offsetHeight;
    titulos.forEach(retrasosPorRenglon);
    requestAnimationFrame(function () { requestAnimationFrame(function () { raizDoc.classList.remove('dosis-sin-trans'); }); });
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (!e.isIntersecting) { return; }
        e.target.classList.add('dosis-on'); obs.unobserve(e.target);
        if (e.target.dataset.dosis === 'titulo') {
          // el texto que lo acompaña entra con su título
          var sig = e.target.nextElementSibling;
          while (sig && sig.classList.contains('dosis-txt')) { sig.classList.add('dosis-on'); obs.unobserve(sig); sig = sig.nextElementSibling; }
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-dosis], .dosis-txt, .dosis-img, .cita').forEach(function (c) { obs.observe(c); });
  }

  // titular del hero (como en Tengile): cada renglón es una máscara y cada letra sube desde abajo,
  // desenfocada, de izquierda a derecha; el segundo renglón empieza un poco después
  function partirLetras(h) {
    if (!h || h.hasAttribute('data-partido')) { return; }
    Array.prototype.forEach.call(h.children, function (renglon, r) {
      var texto = renglon.textContent, n = 0;
      renglon.textContent = '';
      renglon.classList.add('cartel__renglon');
      texto.split(/(\s+)/).forEach(function (pal) {
        if (!pal) { return; }
        if (/^\s+$/.test(pal)) { renglon.appendChild(document.createTextNode(' ')); return; }
        var caja = document.createElement('span'); caja.className = 'cartel__pal';
        Array.prototype.forEach.call(pal, function (c) {
          var l = document.createElement('span'); l.className = 'cartel__letra'; l.textContent = c;
          l.style.setProperty('--d', (r * 0.27 + n * 0.029).toFixed(3) + 's');
          caja.appendChild(l); n++;
        });
        renglon.appendChild(caja);
      });
    });
    h.setAttribute('data-partido', '');
  }

  // cada palabra del título queda en una máscara (<span class="pal"><span>palabra</span></span>);
  // se respetan <em>, <br> y demás etiquetas internas
  function partirPalabras(el) {
    if (el.hasAttribute('data-partido')) { return; }
    // títulos importantes (ronda 4, como en Tengile): además de la máscara por palabra, cada letra sube
    // por separado y se desenfoca; el lector de pantalla lee el título entero por su aria-label
    // ronda 15: solo los títulos principales (grandes) entran letra por letra; los secundarios
    // (subtítulos como «Getting here», títulos chicos) entran con un fundido simple y no se parten
    var principal = el.matches('h1.display, h2.display') && !el.classList.contains('subtitulo');
    if (!principal) { el.classList.add('titulo-simple'); el.setAttribute('data-partido', ''); return; }
    var letras = true;
    if (letras && !el.hasAttribute('aria-label')) { el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim()); }
    var andador = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nodos = [];
    while (andador.nextNode()) { nodos.push(andador.currentNode); }
    nodos.forEach(function (nodo) {
      if (!nodo.nodeValue.trim()) { return; }
      var frag = document.createDocumentFragment();
      nodo.nodeValue.split(/(\s+)/).forEach(function (trozo) {
        if (!trozo) { return; }
        if (/^\s+$/.test(trozo)) { frag.appendChild(document.createTextNode(trozo)); return; }
        var caja = document.createElement('span'); caja.className = 'pal' + (nodo.parentNode && nodo.parentNode.closest && nodo.parentNode.closest('em') ? ' pal--em' : '');
        var dentro = document.createElement('span');
        if (letras) {
          caja.className += ' pal--letras'; caja.setAttribute('aria-hidden', 'true');
          Array.prototype.forEach.call(trozo, function (c) {
            var l = document.createElement('span'); l.className = 'let'; l.textContent = c; dentro.appendChild(l);
          });
        } else { dentro.textContent = trozo; }
        caja.appendChild(dentro); frag.appendChild(caja);
      });
      nodo.parentNode.replaceChild(frag, nodo);
    });
    el.setAttribute('data-partido', '');
  }

  // retraso de cada palabra: primero por renglón y, dentro del renglón, de izquierda a derecha
  function retrasosPorRenglon(el) {
    var arriba = null, renglon = -1, enRenglon = 0;
    el.querySelectorAll('.pal').forEach(function (p) {
      var y = Math.round(p.getBoundingClientRect().top);
      if (arriba === null || Math.abs(y - arriba) > 6) { renglon++; enRenglon = 0; arriba = y; }
      if (p.classList.contains('pal--letras')) {
        // letra por letra a lo largo del renglón (35 ms entre letras), cada renglón un poco después
        if (enRenglon === 0) { p._letra = 0; el._letra = 0; }
        p.querySelectorAll('.let').forEach(function (l) {
          l.style.setProperty('--d', (renglon * 0.13 + el._letra * 0.029).toFixed(3) + 's'); el._letra++;
        });
        el._letra++;                                  // el espacio entre palabras también cuenta
      } else {
        p.firstChild.style.setProperty('--d', (renglon * 0.14 + enRenglon * 0.04).toFixed(2) + 's');
      }
      enRenglon++;
    });
  }


  /* ---------- 8. Resumen del formulario de reserva ---------- */
  function iniciarFormulario() {
    var form = document.getElementById('form-reserva');
    if (!form) { return; }

    var llegada = form.llegada, salida = form.salida, suite = form.suite;
    var rL = document.getElementById('r-llegada'), rS = document.getElementById('r-salida');
    var rN = document.getElementById('r-noches'), rSu = document.getElementById('r-suite');
    var hoy = new Date().toISOString().slice(0, 10);
    llegada.min = hoy;
    salida.min = hoy;

    // suite preseleccionada desde ?suite=slug
    var q = new URLSearchParams(location.search).get('suite');
    if (q) {
      Array.prototype.forEach.call(suite.options, function (o) {
        if (o.value === q) { suite.value = q; }
      });
    }

    var fecha = function (v) {
      if (!v) { return texto('Sin elegir', 'Not set'); }
      var d = new Date(v + 'T12:00:00');
      return d.toLocaleDateString(texto('es-MX', 'en-GB'), { day: 'numeric', month: 'short', year: 'numeric' });
    };

    var pintar = function () {
      rL.textContent = fecha(llegada.value);
      rS.textContent = fecha(salida.value);
      rSu.textContent = suite.selectedIndex > 0 ? suite.options[suite.selectedIndex].text.split(' · ')[0]
                                                : texto('Sin preferencia', 'No preference');
      if (llegada.value && salida.value) {
        var n = Math.round((new Date(salida.value) - new Date(llegada.value)) / 86400000);
        rN.textContent = n > 0 ? n + (n === 1 ? texto(' noche', ' night') : texto(' noches', ' nights')) : texto('Sin elegir', 'Not set');
        salida.setCustomValidity(n > 0 ? '' : texto('La salida debe ser posterior a la llegada', 'Check-out must be after check-in'));
      } else {
        rN.textContent = texto('Sin elegir', 'Not set');
      }
    };

    // Filtro de suites por número de adultos: las que no alcanzan se quedan visibles pero desactivadas.
    // 1–2: todas · 3–4: Flores y la casa completa · 5 o más: solo la casa completa (se elige sola).
    // Si la suite elegida deja de alcanzar, se cambia y se explica en #suite-aviso.
    var adultos = form.adultos, aviso = document.getElementById('suite-aviso');
    var filtrar = function () {
      if (!adultos || !aviso) { return; }
      var n = parseInt(adultos.value, 10) || 1, cambio = '';
      Array.prototype.forEach.call(suite.options, function (o) {
        var cupo = o.value ? parseInt(o.dataset.huespedes, 10) : (n >= 5 ? 0 : 99);
        o.disabled = cupo < n;
      });
      var elegida = suite.options[suite.selectedIndex];
      if (elegida.disabled) {
        if (elegida.value) {
          cambio = suite.dataset.avisoCambio.replace('{suite}', elegida.text.split(' · ')[0]).replace('{n}', elegida.dataset.huespedes);
        }
        suite.value = n >= 5 ? 'casa-completa' : '';
      }
      var texto_ = n >= 5 ? suite.dataset.avisoCasa : n >= 3 ? suite.dataset.avisoFlores : '';
      texto_ = [cambio, texto_].filter(Boolean).join(' ');
      aviso.textContent = texto_;
      aviso.hidden = !texto_;
    };
    if (adultos) {
      // al llegar con una suite ya elegida (?suite=), el número de adultos no pasa de su capacidad
      var inicial = suite.options[suite.selectedIndex];
      if (inicial && inicial.value && parseInt(adultos.value, 10) > parseInt(inicial.dataset.huespedes, 10)) {
        adultos.value = inicial.dataset.huespedes;
      }
      adultos.addEventListener('change', function () { filtrar(); pintar(); });
      suite.addEventListener('change', filtrar);   // al elegir otra suite se quita el aviso de cambio
      filtrar();
    }

    llegada.addEventListener('change', function () {
      var d = new Date(llegada.value + 'T12:00:00');
      d.setDate(d.getDate() + 1);
      salida.min = d.toISOString().slice(0, 10);
      if (salida.value && salida.value <= llegada.value) { salida.value = ''; }
      pintar();
    });
    salida.addEventListener('change', pintar);
    suite.addEventListener('change', pintar);
    pintar();

    // Mientras el formulario no tenga destino real (Formspree o motor de reservas), la
    // solicitud se arma como correo a sayulita@miotracasa.mx en vez de enviarse a una URL vacía.
    if (form.action.indexOf('REEMPLAZAR') !== -1) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var campo = function (id) { var el = form.elements[id]; return el ? el.value.trim() : ''; };
        var lineas = [
          texto('Llegada: ', 'Check-in: ') + fecha(campo('llegada')),
          texto('Salida: ', 'Check-out: ') + fecha(campo('salida')),
          texto('Noches: ', 'Nights: ') + rN.textContent,
          texto('Adultos: ', 'Adults: ') + (form.adultos ? form.adultos.options[form.adultos.selectedIndex].text : ''),
          'Suite: ' + rSu.textContent,
          texto('Nombre: ', 'Name: ') + campo('nombre'),
          texto('Correo: ', 'Email: ') + campo('correo'),
          texto('Teléfono: ', 'Phone: ') + (campo('telefono') || texto('Sin teléfono', 'No phone')),
          texto('Cómo nos conoció: ', 'How they heard of us: ') + (form.origen && form.origen.selectedIndex > 0 ? form.origen.options[form.origen.selectedIndex].text : texto('Sin respuesta', 'No answer')),
          texto('Código de promoción: ', 'Promo code: ') + (campo('promo') || texto('Ninguno', 'None')),
          texto('Estimado mostrado: ', 'Estimate shown: ') + (form.dataset.estimado || texto('Sin estimado', 'No estimate')),
          '',
          campo('mensaje')
        ];
        var asunto = texto('Solicitud de reserva: ', 'Booking request: ') + campo('nombre');
        location.href = 'mailto:sayulita@miotracasa.mx?subject=' + encodeURIComponent(asunto) +
                        '&body=' + encodeURIComponent(lineas.join('\n'));
      });
    }
  }



  /* ---------- Fotos de cada suite deslizables en teléfono (puntos) y zoom lento automático sin cursor ---------- */
  function iniciarFotosSuite() {
    document.querySelectorAll('.suite .foto').forEach(function (foto) {
      var fotos = foto.querySelectorAll('picture');
      if (fotos.length < 2) { return; }
      var puntos = document.createElement('div');
      puntos.className = 'foto-puntos';
      puntos.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < fotos.length; i++) { puntos.appendChild(document.createElement('i')); }
      foto.parentNode.appendChild(puntos);
      var marcar = function () {
        var n = Math.round(foto.scrollLeft / Math.max(1, foto.clientWidth));
        Array.prototype.forEach.call(puntos.children, function (p, j) { p.classList.toggle('activo', j === n); });
      };
      var pendiente = false;
      foto.addEventListener('scroll', function () {
        if (pendiente) { return; }
        pendiente = true;
        requestAnimationFrame(function () { pendiente = false; marcar(); });
      }, { passive: true });
      marcar();
    });
  }

  function iniciarZoomVivo() {
    if (menosMovimiento || !window.matchMedia('(hover: none)').matches || !('IntersectionObserver' in window)) { return; }
    var sel = '.suite .foto picture,.suite-fotos > a,.galeria-completa figure,.completa__mosaico .rota,.cierre__foto,' +
              '.carrusel-foto,.servicios-fotos figure,.bloque:not(#suites) > .foto,.tarjeta-exp .foto';
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('vivo', e.isIntersecting); });
    }, { rootMargin: '10% 0px' });
    document.querySelectorAll(sel).forEach(function (el) { el.classList.add('zoom-vivo'); io.observe(el); });
  }


  /* ---------- Película de la casa: pantalla completa (en teléfono gira a horizontal cuando se puede) ---------- */
  function iniciarPantallaCompleta() {
    var boton = document.querySelector('.pelicula__completa');
    var video = document.querySelector('.pelicula__video');
    if (!boton || !video) { return; }
    var puede = video.requestFullscreen || video.webkitRequestFullscreen || video.webkitEnterFullscreen;
    if (!puede) { boton.hidden = true; return; }
    boton.addEventListener('click', function () {
      if (video.paused) { video.play().catch(function () {}); }
      var girar = function () {
        if (screen.orientation && screen.orientation.lock) { screen.orientation.lock('landscape').catch(function () {}); }
      };
      if (video.requestFullscreen) {
        video.requestFullscreen().then(girar).catch(function () { if (video.webkitEnterFullscreen) { video.webkitEnterFullscreen(); } });
      } else if (video.webkitRequestFullscreen) {
        video.webkitRequestFullscreen(); girar();
      } else {
        video.webkitEnterFullscreen();   // iPhone: reproductor nativo; al girar el teléfono se ve horizontal
      }
    });
    document.addEventListener('fullscreenchange', function () {
      if (!document.fullscreenElement && screen.orientation && screen.orientation.unlock) {
        try { screen.orientation.unlock(); } catch (e) {}
      }
    });
  }


  /* ---------- Contacto: formulario de dudas. Mientras no haya destino real (Brevo/Formspree), arma un correo ---------- */
  function iniciarDudas() {
    var form = document.getElementById('form-duda');
    if (!form || form.action.indexOf('REEMPLAZAR') === -1) { return; }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (n) { return (form.elements[n] && form.elements[n].value || '').trim(); };
      var asunto = texto('Pregunta desde el sitio: ', 'Question from the website: ') + v('nombre');
      var cuerpo = [texto('Nombre: ', 'Name: ') + v('nombre'), texto('Correo: ', 'Email: ') + v('correo'), '', v('duda')].join('\n');
      location.href = 'mailto:sayulita@miotracasa.mx?subject=' + encodeURIComponent(asunto) + '&body=' + encodeURIComponent(cuerpo);
    });
  }


  /* ---------- Botón flotante de WhatsApp (teléfono): aparece al bajar, después de la portada ---------- */
  function iniciarWhatsapp() {
    var b = document.querySelector('.whatsapp-flotante');
    if (!b) { return; }
    var pendiente = false;
    var revisar = function () {
      pendiente = false;
      b.classList.toggle('visible', window.scrollY > window.innerHeight * 0.6);
    };
    window.addEventListener('scroll', function () { if (!pendiente) { pendiente = true; requestAnimationFrame(revisar); } }, { passive: true });
    revisar();
  }


  /* ---------- Reservar: estimado en vivo con las tarifas de lista ----------
     Cada noche se cobra según su día (domingo a miércoles o jueves a sábado) y su temporada.
     Tarifas en USD por noche: [regular D-M, regular J-S, alta D-M, alta J-S].
     Temporada alta: noviembre a marzo. Temporada regular (baja): abril a octubre. */
  var TARIFAS = {
    luna: [280, 310, 390, 430], arena: [280, 310, 390, 430],
    sol: [430, 470, 580, 630], agua: [430, 470, 580, 630], palapa: [430, 470, 580, 630],
    flores: [500, 540, 680, 740], sayulita: [500, 540, 680, 740],
    'casa-completa': [2100, 2400, 2600, 2860]
  };
  var MESES_ALTA = [11, 12, 1, 2, 3];
  function iniciarCotizador() {
    var form = document.getElementById('form-reserva'), caja = document.getElementById('cotiza');
    if (!form || !caja) { return; }
    var $ = function (id) { return document.getElementById(id); };
    var aviso = $('r-aviso'), avisoBase = aviso ? aviso.textContent : '';
    var usd = function (n) { return '$' + Math.round(n).toLocaleString('en-US') + ' USD'; };
    var esAlta = function (fecha) { return MESES_ALTA.indexOf(fecha.getMonth() + 1) !== -1; };
    var filas = caja.querySelectorAll('dl > div');
    var calcular = function () {
      var op = form.suite.options[form.suite.selectedIndex];
      var noches = 0;
      if (form.llegada.value && form.salida.value) {
        noches = Math.round((new Date(form.salida.value) - new Date(form.llegada.value)) / 86400000);
      }
      var adultos = parseInt(form.adultos && form.adultos.value, 10) || 0;
      form.dataset.estimado = '';
      if (aviso) { aviso.textContent = avisoBase; aviso.classList.remove('aviso-minimo'); }
      var t = op && TARIFAS[op.value];
      if (!t || noches <= 0) { caja.hidden = true; return; }
      if (noches < 3) {
        caja.hidden = true;
        if (aviso) {
          aviso.textContent = texto('La estancia mínima es de tres noches. Ajusta tus fechas para ver el estimado.',
                                    'The minimum stay is three nights. Adjust your dates to see the estimate.');
          aviso.classList.add('aviso-minimo');
        }
        return;
      }
      // noche por noche
      var precios = [], altas = 0, semana = 0, fin = 0;
      var d = new Date(form.llegada.value + 'T12:00:00');
      for (var k = 0; k < noches; k++) {
        var alta = esAlta(d), finde = d.getDay() >= 4;   // jueves, viernes y sábado
        precios.push(t[(alta ? 2 : 0) + (finde ? 1 : 0)]);
        if (alta) { altas++; }
        if (finde) { fin++; } else { semana++; }
        d.setDate(d.getDate() + 1);
      }
      var casa = op.value === 'casa-completa';
      var extra = casa ? Math.max(0, adultos - 14) : 0;
      var cargoExtra = extra * 150 * noches;
      var total = precios.reduce(function (a, b) { return a + b; }, 0) + cargoExtra;
      var nochesAnticipo = noches <= 4 ? 1 : (noches <= 8 ? 2 : 3);
      var anticipo = precios.slice(0, nochesAnticipo).reduce(function (a, b) { return a + b; }, 0);
      caja.hidden = false;
      filas.forEach(function (f) { f.hidden = false; });
      var desglose = [];
      if (semana) { desglose.push(semana + texto(' dom–mié', ' Sun–Wed')); }
      if (fin) { desglose.push(fin + texto(' jue–sáb', ' Thu–Sat')); }
      $('c-base-l').textContent = noches + texto(' noches', ' nights') + ' (' + desglose.join(' · ') + ')' + (casa && extra ? texto(' + personas adicionales', ' + additional guests') : '');
      $('c-base').textContent = usd(total);
      $('c-total').textContent = usd(total);
      $('c-anticipo').textContent = usd(anticipo) + ' (' + nochesAnticipo + texto(nochesAnticipo === 1 ? ' noche)' : ' noches)', nochesAnticipo === 1 ? ' night)' : ' nights)');
      $('c-tarjeta').textContent = usd(total * 1.25);
      var notaTarifa = altas
        ? (altas === noches ? texto('Tarifa de temporada alta (noviembre a marzo). ', 'High-season rate (November to March). ')
                            : texto('Incluye ' + altas + ' noche(s) en temporada alta (noviembre a marzo). ', 'Includes ' + altas + ' high-season night(s) (November to March). '))
        : texto('Tarifa de temporada regular (abril a octubre). ', 'Regular-season rate (April to October). ');
      var notaExtra = casa
        ? (extra ? texto('Incluye 14 personas y ' + extra + ' adicional(es) a 150 USD por noche. ', 'Includes 14 guests and ' + extra + ' additional at USD 150 per night. ')
                 : texto('Incluye hasta 14 personas. ', 'Includes up to 14 guests. '))
        : '';
      $('c-nota').textContent = notaExtra + notaTarifa + texto('Precio de lista por noche; la casa confirma el precio final para tus fechas.',
                                                                'List price per night; the house confirms the final price for your dates.');
      form.dataset.estimado = usd(total) + ' (' + noches + texto(' noches', ' nights') + (altas ? texto(', ' + altas + ' en temporada alta', ', ' + altas + ' high season') : '') + ')' +
                              texto(', anticipo ', ', deposit ') + usd(anticipo);
    };
    ['llegada', 'salida', 'suite', 'adultos'].forEach(function (n) {
      if (form.elements[n]) { form.elements[n].addEventListener('change', calcular); form.elements[n].addEventListener('input', calcular); }
    });
    calcular();
  }


  /* ---------- 9. El mapa no captura el scroll hasta que se activa ---------- */
  function iniciarMapa() {
    var caja = document.getElementById('mapa-caja');
    if (!caja) { return; }
    caja.querySelector('.mapa-activar').addEventListener('click', function () {
      caja.classList.add('activo');
    });
  }


  /* ---------- explora: la foto del bloque de suites pasa por las siete ----------
     Rota sola (data-intervalo) y se detiene con el cursor o el foco dentro, con la pestaña oculta y con
     movimiento reducido. Flechas, teclado (← →) y deslizar con el dedo. En computadora, la etiqueta con
     el nombre de la suite sigue al cursor. El contador de la columna de texto solo se anuncia cuando la
     persona cambia de foto (no en cada rotación automática). */
  function iniciarExplora() {
    var caja = document.querySelector('.explora');
    if (!caja) { return; }
    var slides = Array.prototype.slice.call(caja.querySelectorAll('.explora__slide'));
    if (slides.length < 2) { return; }
    var etiqueta = caja.querySelector('.explora__rotulo');
    var bloque = caja.closest('section') || document;
    var contador = bloque.querySelector('.explora__contador');
    var num = contador && contador.querySelector('.explora__num');
    var nombre = contador && contador.querySelector('.explora__nombre');
    var actual = 0, encima = false, timer = null;
    var lienzoQuieto = !!window.__mocLienzo && window.innerHeight > 2400;
    var intervalo = parseInt(caja.dataset.intervalo, 10) || 6500;
    var quieto = menosMovimiento || lienzoQuieto;

    // ronda 7: que se entienda que el carrusel recorre todas las suites. Sobre la foto, una barra con
    // un segmento por suite que se llena mientras se muestra (y se puede tocar) y el contador «01 / 08»;
    // junto al texto, la lista con el nombre de cada suite, la actual marcada.
    caja.style.setProperty('--dur', intervalo + 'ms');
    var barra = document.createElement('div'); barra.className = 'explora__barra'; barra.setAttribute('aria-hidden', 'true');
    var segs = slides.map(function (s, j) {
      var b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.className = 'explora__seg';
      b.appendChild(document.createElement('i'));
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); mostrar(j, true); });
      barra.appendChild(b); return b;
    });
    var cuenta = document.createElement('p'); cuenta.className = 'explora__cuenta'; cuenta.setAttribute('aria-hidden', 'true');
    caja.appendChild(barra); caja.appendChild(cuenta);
    var botones = [];
    var columna = bloque.querySelector('.texto');
    if (columna) {
      var guia = document.createElement('p'); guia.className = 'rotulo explora__guia';
      guia.textContent = texto('Recorre las suites', 'Browse the suites');
      var lista = document.createElement('ul'); lista.className = 'explora__lista';
      botones = slides.map(function (s, j) {
        var li = document.createElement('li'), b = document.createElement('button');
        b.type = 'button'; b.textContent = s.dataset.nombre; b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () { mostrar(j, true); });
        li.appendChild(b); lista.appendChild(li); return b;
      });
      var ref = columna.querySelector(':scope > .explora__acciones, :scope > .liga') || columna.querySelector('.explora__contador');
      columna.insertBefore(guia, ref); columna.insertBefore(lista, ref);
    }
    var pintarGuia = function (n) {
      segs.forEach(function (b, j) {
        b.classList.toggle('visto', j < n);
        b.classList.remove('activo');
      });
      void barra.offsetWidth;                         // reinicia el llenado del segmento actual
      segs[n].classList.add(quieto ? 'visto' : 'activo');
      cuenta.textContent = (n < 9 ? '0' : '') + (n + 1) + ' / ' + (slides.length < 10 ? '0' : '') + slides.length;
      botones.forEach(function (b, j) { b.setAttribute('aria-pressed', String(j === n)); });
    };

    var mostrar = function (n, aMano) {
      n = (n + slides.length) % slides.length;
      slides.forEach(function (s, j) {
        var si = j === n;
        s.classList.toggle('es-visible', si);
        if (si) { s.removeAttribute('aria-hidden'); s.removeAttribute('tabindex'); }
        else { s.setAttribute('aria-hidden', 'true'); s.setAttribute('tabindex', '-1'); }
      });
      actual = n;
      var s = slides[n];
      // el nombre sobre la foto cambia con un fundido corto
      etiqueta.classList.add('cambia');
      setTimeout(function () {
        etiqueta.innerHTML = '<b>' + s.dataset.nombre + '</b><span>' + s.dataset.precio + '</span>';
        etiqueta.classList.remove('cambia');
      }, menosMovimiento ? 0 : 260);
      if (contador) {
        contador.setAttribute('aria-live', aMano ? 'polite' : 'off');
        num.textContent = (n < 9 ? '0' : '') + (n + 1);
        nombre.textContent = s.dataset.nombre;
      }
      pintarGuia(n);
      programar();
    };
    var programar = function () {
      clearTimeout(timer);
      // no avanza hasta que el carrusel está a la vista: al llegar siempre empieza en la primera casa
      var pausa = encima || document.hidden || !enVista;
      caja.classList.toggle('en-pausa', !!pausa);
      if (quieto || pausa) { return; }
      // al reanudar, el segmento vuelve a llenarse desde cero junto con el temporizador
      if (!quieto && segs[actual]) { segs[actual].classList.remove('activo'); void barra.offsetWidth; segs[actual].classList.add('activo'); }
      timer = setTimeout(function () { mostrar(actual + 1, false); }, intervalo);
    };

    caja.querySelector('.explora__ant').addEventListener('click', function () { mostrar(actual - 1, true); });
    caja.querySelector('.explora__sig').addEventListener('click', function () { mostrar(actual + 1, true); });
    caja.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); mostrar(actual - 1, true); slides[actual].focus(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); mostrar(actual + 1, true); slides[actual].focus(); }
    });
    caja.addEventListener('mouseenter', function () { encima = true; programar(); });
    caja.addEventListener('mouseleave', function () { encima = false; programar(); caja.classList.remove('con-cursor', 'sobre-flecha'); });
    caja.addEventListener('focusin', function () { encima = true; programar(); });
    caja.addEventListener('focusout', function () { encima = false; programar(); });
    // deslizar con el dedo
    var x0 = null;
    caja.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    caja.addEventListener('touchend', function (e) {
      if (x0 === null) { return; }
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { mostrar(actual + (dx < 0 ? 1 : -1), true); }
    }, { passive: true });
    document.addEventListener('visibilitychange', programar);
    var enVista = !('IntersectionObserver' in window);
    if (!enVista) {
      new IntersectionObserver(function (e) {
        var antes = enVista;
        enVista = e[0].isIntersecting;
        if (enVista !== antes) { programar(); }
      }, { threshold: 0.55 }).observe(caja);
    }
    pintarGuia(0);
    programar();
  }


  /* ---------- rotar: fotos que se turnan solas (acerca y mosaico de casa completa) ----------
     Cada [data-rotar] cambia de foto cada N ms con un fundido; con data-aleatorio elige al azar.
     Solo mientras está en pantalla y la pestaña visible; con movimiento reducido no rota. */
  function iniciarRotar() {
    var cajas = document.querySelectorAll('[data-rotar]');
    if (!cajas.length || menosMovimiento || (!!window.__mocLienzo && window.innerHeight > 2400)) { return; }
    cajas.forEach(function (caja) {
      var items = Array.prototype.slice.call(caja.querySelectorAll(':scope > .rota'));
      if (items.length < 2) { return; }
      var ms = parseInt(caja.dataset.rotar, 10) || 7000, actual = 0, timer = null, visible = false;
      var azar = caja.hasAttribute('data-aleatorio');
      var paso = function () {
        var sig = actual + 1;
        if (azar) { do { sig = Math.floor(Math.random() * items.length); } while (sig === actual); }
        sig %= items.length;
        items[actual].classList.remove('es-visible');
        items[sig].classList.add('es-visible');
        actual = sig;
      };
      var programar = function () {
        clearInterval(timer);
        if (visible && !document.hidden) { timer = setInterval(paso, ms); }
      };
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) { visible = e[0].isIntersecting; programar(); }).observe(caja);
      } else { visible = true; programar(); }
      document.addEventListener('visibilitychange', programar);
    });
  }


  /* ---------- reposo de la portada: primero solo el logo ----------
     Al llegar se ven la foto y el logo. Con el primer scroll, con el teclado dentro de la barra, al
     terminar el video de portada o tras unos segundos entran el menú, el botón y el titular. */
  function iniciarReposo() {
    var portada = document.querySelector('.portada--reposo');
    if (!portada) { return; }
    var cuerpo = document.body;
    var botones = function () { cuerpo.classList.add('botones-listos'); };
    var titulo = function () {
      botones();
      portada.classList.remove('portada--reposo');
      var h = portada.querySelector('.cartel'); if (h) { h.classList.add('cartel--on'); }
      quitar();
    };
    var recorrido = 0, px = null, py = null;
    var alMover = function (e) {          // un movimiento real del mouse, no un temblor
      if (px !== null) { recorrido += Math.abs(e.clientX - px) + Math.abs(e.clientY - py); }
      px = e.clientX; py = e.clientY;
      if (recorrido > 40) { botones(); }
    };
    var alBajar = function () { if (window.scrollY > 10) { titulo(); } };
    var quitar = function () {
      window.removeEventListener('scroll', alBajar);
      window.removeEventListener('pointermove', alMover);
      window.removeEventListener('wheel', titulo);
      window.removeEventListener('touchstart', botones);
    };
    if (window.scrollY > 10 || (!!window.__mocLienzo && window.innerHeight > 2400)) { titulo(); return; }
    window.addEventListener('scroll', alBajar, { passive: true });
    window.addEventListener('wheel', titulo, { passive: true });
    // ronda 16: la barra ya no aparece al mover el mouse; entra sola un segundo después del logo
    document.addEventListener('keydown', function () { titulo(); }, { once: true });
    document.addEventListener('focusin', function (e) { if (e.target.closest('.barra')) { titulo(); } });
    // ronda 11: el titular entra solo a los ~1.5 s de verse la portada (si hay telón del logo, después de que sube)
    // ronda 16: primero solo el logo; al segundo entra el resto de la barra y después el titular
    var conTelon = !document.documentElement.classList.contains('sin-entrada');
    setTimeout(botones, conTelon ? 4000 : 1000);
    setTimeout(titulo, conTelon ? 4900 : 1900);
  }

  /* ---------- «acerca de»: el video con sonido se carga solo al pedirlo ---------- */
  function iniciarAcerca() {
    var boton = document.querySelector('.acerca__play');
    if (!boton) { return; }
    boton.addEventListener('click', function () {
      var marco = boton.parentNode;
      var v = document.createElement('video');
      v.src = boton.dataset.src; v.controls = true; v.playsInline = true; v.autoplay = true;
      marco.replaceChild(v, marco.querySelector('picture') || marco.firstElementChild);
      boton.remove();
      v.play().catch(function () {});
      v.focus();
    });
  }


  /* ---------- entradas dinámicas (ronda 3) ----------
     1) fotos grandes que se revelan como cortina, 2) parallax suave en pocas fotos panorámicas,
     7) números que cuentan una sola vez, 8) carruseles que se asoman una vez como invitación a deslizar.
     Todo con transform/opacity, observadores y un solo rAF por scroll; nada con movimiento reducido. */
  function iniciarEntradas() {
    if (menosMovimiento || !('IntersectionObserver' in window)) { return; }
    var quieto = !!window.__mocLienzo && window.innerHeight > 2400;
    var raizDoc = document.documentElement;

    // 1. cortina en fotos grandes (las cuadrículas entran en cascada con --i)
    // ronda 13: las fotos de la portada de cada suite ya no llevan cortina (se veían tarde, como error)
    var cortinas = document.querySelectorAll('.acerca__video, .completa__mosaico > div, .galeria--mosaico > figure, .cc-espacio, .servicio-foto, .suite--casa .foto');
    cortinas.forEach(function (c) {
      c.classList.add('revela');
      var hermanos = c.parentNode ? Array.prototype.indexOf.call(c.parentNode.children, c) : 0;
      c.style.setProperty('--i', Math.min(hermanos, 6));
    });

    // 7. números que cuentan
    var cuentas = document.querySelectorAll('[data-cuenta]');

    // 8. carruseles
    var pistas = document.querySelectorAll('.carrusel-pista');

    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (!e.isIntersecting) { return; }
        var el = e.target; obs.unobserve(el);
        if (el.classList.contains('revela')) { el.classList.add('revela-on'); }
        else if (el.hasAttribute('data-cuenta')) { contar(el); }
        // los carruseles ya no se mueven solos para «invitar» a deslizar
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    if (!quieto) {
      cortinas.forEach(function (c) { obs.observe(c); });
      cuentas.forEach(function (c) { obs.observe(c); });
      pistas.forEach(function (c) { obs.observe(c); });
      raizDoc.classList.add('entradas-activas');
    }

    function contar(el) {
      var fin = parseFloat(el.dataset.cuenta), dec = (el.dataset.cuenta.split('.')[1] || '').length;
      var t0 = null, dur = 1300;
      var paso = function (t) {
        if (t0 === null) { t0 = t; }
        var p = Math.min(1, (t - t0) / dur), v = fin * (1 - Math.pow(1 - p, 3));
        el.textContent = v.toFixed(dec);
        if (p < 1) { requestAnimationFrame(paso); } else { el.textContent = el.dataset.cuenta; }
      };
      requestAnimationFrame(paso);
    }

    // 2. parallax suave
    if (quieto) { return; }
    var para = Array.prototype.slice.call(document.querySelectorAll('#suites .explora, .cierre--casa, .portada--interior'));
    if (!para.length) { return; }
    para.forEach(function (c) { c.classList.add('paralaje'); });
    var visibles = [];
    var ob2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var j = visibles.indexOf(e.target);
        if (e.isIntersecting && j < 0) { visibles.push(e.target); } else if (!e.isIntersecting && j >= 0) { visibles.splice(j, 1); }
      });
      pedir();
    });
    para.forEach(function (c) { ob2.observe(c); });
    var pendiente = false;
    var pedir = function () { if (!pendiente) { pendiente = true; requestAnimationFrame(mover); } };
    var mover = function () {
      pendiente = false;
      var alto = window.innerHeight;
      visibles.forEach(function (c) {
        var r = c.getBoundingClientRect();
        var p = (r.top + r.height / 2 - alto / 2) / (alto / 2 + r.height / 2);   // -1 … 1
        c.style.setProperty('--py', (p * -6).toFixed(2) + '%');
      });
    };
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
  }


  /* ---------- enlaces a una sección de otra página dentro del lienzo ----------
     En el lienzo cada página es un tablero y el salto a #seccion se pierde al cambiar de tablero:
     se guarda el ancla al hacer clic y la página de destino baja a esa sección al montarse.
     En el sitio publicado el navegador ya lo hace solo. */
  function iniciarAnclas() {
    if (!window.__mocLienzo) { return; }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href*="#"]');
      if (!a) { return; }
      var partes = a.getAttribute('href').split('#');
      if (partes[0] && partes[1]) { try { sessionStorage.setItem('moc-ancla', partes[1]); } catch (err) {} }
    }, true);
    var id = null;
    try { id = sessionStorage.getItem('moc-ancla'); sessionStorage.removeItem('moc-ancla'); } catch (err) {}
    var destino = id && document.getElementById(id);
    if (destino) { setTimeout(function () { destino.scrollIntoView({ behavior: 'auto', block: 'start' }); }, 400); }
  }


  /* ---------- arranque: una pieza que falle no detiene a las demás ---------- */
  /* ---------- tamaño real de cada foto (ronda 4) ----------
     Muchas fotos se recortan (object-fit: cover) en cajas verticales o muy anchas, y el atributo
     sizes escrito a mano subestimaba el espacio: el navegador bajaba una versión chica y la
     estiraba (se veía pixeleada). Aquí se mide la caja de cada foto y, si hace falta más ancho del
     que dice sizes, se le da el ancho exacto que necesita para cubrirla; se repite al cambiar de tamaño. */
  function iniciarSizes() {
    var ajustar = function () {
      document.querySelectorAll('img[srcset], img[data-srcset]').forEach(function (img) {
        var r = img.getBoundingClientRect();
        if (r.width < 40 || r.height < 40) { return; }
        var aw = +img.getAttribute('width'), ah = +img.getAttribute('height');
        var cubre = aw && ah && getComputedStyle(img).objectFit === 'cover';
        var ancho = Math.ceil(cubre ? Math.max(r.width, r.height * aw / ah) : r.width);
        var previo = +(img.dataset.sizesPx || 0);
        if (ancho <= previo) { return; }            // solo crece: nunca baja a una versión menor ya cargada
        img.dataset.sizesPx = ancho;
        var pic = img.parentNode && img.parentNode.tagName === 'PICTURE' ? img.parentNode : null;
        if (pic) { pic.querySelectorAll('source').forEach(function (s) { s.setAttribute('sizes', ancho + 'px'); }); }
        img.setAttribute('sizes', ancho + 'px');
      });
    };
    window.__mocAjustarSizes = ajustar;
    ajustar();
    window.addEventListener('load', ajustar);
    var t = null;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(ajustar, 250); });
  }

  /* ---------- fotos que se extienden hasta el borde al llegar a su bloque (ronda 6, suavizado en ronda 8) ----------
     «A house to come back to»: la foto crece hacia la derecha; «Seven ways to stay»: hacia la izquierda.
     Se mide la distancia de la foto al borde de la pantalla; --x va de 0 a 1 a lo largo de casi una
     pantalla de scroll, con curva suave y con el scroll amortiguado, para que crezca despacio.
     El alto queda fijo para que nada debajo se mueva. Solo en escritorio. */
  function iniciarSangrado() {
    var items = [
      { el: document.querySelector('.acerca__video'), lado: 'der' },
      { el: document.querySelector('#suites .explora'), lado: 'izq' }
    ].filter(function (it) { return it.el; });
    if (!items.length) { return; }
    var mq = window.matchMedia('(min-width: 1001px)');
    var ultimoY = window.scrollY;

    // ronda 18: el crecimiento ya no sigue el avance del scroll (temblaba con cada movimiento).
    // Al llegar al bloque la foto se extiende de una vez con una transición CSS y se queda quieta;
    // solo regresa si el bloque sale claramente de la pantalla por abajo (histéresis).
    var pintar = function (y) {
      ultimoY = y;
      var vh = window.innerHeight;
      items.forEach(function (it) {
        if (!it.el.classList.contains('sangra')) { return; }
        var top = it.arriba - y;
        var abierta = it.el.classList.contains('sangra--on');
        if (!abierta && (menosMovimiento || top < vh * 0.62)) {
          it.el.classList.add('sangra--on');
        } else if (abierta && !menosMovimiento && top > vh * 1.02) {
          it.el.classList.remove('sangra--on');
        }
      });
    };

    var medir = function () {
      items.forEach(function (it) {
        var e = it.el;
        e.classList.remove('sangra', 'sangra--der', 'sangra--izq', 'sangra--on');
        e.style.removeProperty('--alto'); e.style.removeProperty('--sangrado'); e.style.removeProperty('--x');
        it.listo = false;
        if (!mq.matches) { return; }
        var r = e.getBoundingClientRect();
        var vw = document.documentElement.clientWidth;
        var hueco = it.lado === 'der' ? vw - r.right : r.left;
        it.arriba = r.top + window.scrollY;
        e.style.setProperty('--alto', r.height.toFixed(1) + 'px');
        e.style.setProperty('--sangrado', Math.max(0, hueco).toFixed(1) + 'px');
        e.classList.add('sangra', 'sangra--' + it.lado);
      });
      // la foto ya tiene su tamaño final: se pide la resolución correcta desde el inicio (sin salto a mitad del crecimiento)
      if (window.__mocAjustarSizes) { window.__mocAjustarSizes(); }
      pintar(ultimoY);
    };

    var pendiente = false;
    window.addEventListener('scroll', function () { if (!pendiente) { pendiente = true; requestAnimationFrame(function () { pendiente = false; pintar(window.scrollY); }); } }, { passive: true });
    var t = null;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(medir, 200); });
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(medir); }
    window.addEventListener('load', medir);
    medir();
  }

  /* ---------- Sayulita: el video aéreo a pantalla completa da paso a la palabra «Sayulita» ----------
     La sección mide más que la pantalla y su interior queda fijo (sticky). Al bajar, --p va de 0 a 1
     (con el scroll amortiguado): el video se aleja y se desvanece, y la palabra (con la foto dentro,
     como máscara) entra desde grande y desenfocada. Sin JS o con movimiento reducido: uno tras otro. */
  function iniciarSayIntro() {
    var sec = document.querySelector('.say-intro');
    if (!sec || menosMovimiento) { return; }
    sec.classList.add('say-intro--activa');
    var arriba = 0;
    var medir = function () { arriba = sec.getBoundingClientRect().top + window.scrollY; };
    medir();
    window.addEventListener('resize', medir);
    scrollSuave(function (y) {
      var recorrido = Math.max(1, sec.offsetHeight - window.innerHeight);
      var p = Math.min(1, Math.max(0, (y - arriba) / recorrido));
      sec.style.setProperty('--p', p.toFixed(4));
    });
  }

  /* ---------- scroll suavizado (ronda 8) ----------
     Los efectos ligados al scroll no siguen la rueda al instante: siguen un valor que la alcanza poco
     a poco (inercia), así el movimiento es continuo y pausado aunque el scroll sea brusco. */
  function scrollSuave(pintar) {
    var actual = window.scrollY, objetivo = actual, corriendo = false;
    var paso = function () {
      var d = objetivo - actual;
      actual = Math.abs(d) < 0.25 ? objetivo : actual + d * 0.06;
      pintar(actual);
      if (actual !== objetivo) { requestAnimationFrame(paso); } else { corriendo = false; }
    };
    window.addEventListener('scroll', function () {
      objetivo = window.scrollY;
      if (!corriendo) { corriendo = true; requestAnimationFrame(paso); }
    }, { passive: true });
    pintar(actual);
  }

  /* ---------- «Inside the house»: la película completa (ronda 14) ----------
     El video entra dentro de los márgenes; al llegar a él con el scroll se queda fijo y crece hasta
     pantalla completa (--p de 0 a 1, con el scroll amortiguado). Arranca sin sonido y en bucle; se
     pausa fuera de pantalla salvo que quien visita lo haya pausado o reanudado a mano.
     Controles: pausa/reproducir y volver a empezar (al pasar el mouse o al tocar) y sonido (fijo). */
  function iniciarPelicula() {
    var sec = document.querySelector('.pelicula');
    if (!sec) { return; }
    var marco = sec.querySelector('.pelicula__marco');
    var video = sec.querySelector('.pelicula__video');
    var play = sec.querySelector('.pelicula__play');
    var repetir = sec.querySelector('.pelicula__repetir');
    var sonido = sec.querySelector('.pelicula__sonido');
    var pista = sec.querySelector('.pelicula__pista');
    var aMano = false;

    if (menosMovimiento) { video.removeAttribute('autoplay'); video.pause(); }
    else {
      sec.classList.add('pelicula--activa');
      var arriba = 0;
      var medir = function () { arriba = pista.getBoundingClientRect().top + window.scrollY; };
      medir();
      window.addEventListener('resize', medir);
      window.addEventListener('load', medir);
      scrollSuave(function (y) {
        var vh = window.innerHeight;
        // empieza a crecer cuando el video sube a un tercio de la pantalla y termina al quedar fijo arriba
        var movil = window.innerWidth <= 767;          // en teléfono no se queda fija: crece mientras sube
        var p = movil ? Math.min(1, Math.max(0, (y - (arriba - vh * 0.8)) / (vh * 0.45)))
                      : Math.min(1, Math.max(0, (y - (arriba - vh * 0.38)) / (vh * 0.85)));
        p = p * p * (3 - 2 * p);
        marco.style.setProperty('--p', p.toFixed(4));
      });
    }

    var pintar = function () {
      var pausado = video.paused;
      play.setAttribute('aria-pressed', String(pausado));
      play.setAttribute('aria-label', pausado ? play.dataset.play : play.dataset.pausa);
      sonido.setAttribute('aria-pressed', String(!video.muted));
      sonido.setAttribute('aria-label', video.muted ? sonido.dataset.on : sonido.dataset.off);
    };
    play.addEventListener('click', function () {
      aMano = true;
      if (video.paused) { video.play().catch(function () {}); } else { video.pause(); }
    });
    repetir.addEventListener('click', function () {
      video.currentTime = 0; video.play().catch(function () {});
    });
    sonido.addEventListener('click', function () {
      video.muted = !video.muted;
      if (!video.muted && video.paused) { video.play().catch(function () {}); }
      pintar();
    });
    video.addEventListener('play', pintar);
    video.addEventListener('pause', pintar);
    video.addEventListener('volumechange', pintar);

    // en pantallas táctiles no hay hover: al tocar el video se muestran los controles unos segundos
    var t = null;
    marco.addEventListener('touchstart', function () {
      marco.classList.add('con-controles'); clearTimeout(t);
      t = setTimeout(function () { marco.classList.remove('con-controles'); }, 3500);
    }, { passive: true });

    if ('IntersectionObserver' in window && !menosMovimiento) {
      new IntersectionObserver(function (e) {
        if (e[0].isIntersecting) { if (!aMano || !video.paused) { video.play().catch(function () {}); } }
        else if (!video.paused) { video.pause(); aMano = false; }
      }, { threshold: 0.2 }).observe(marco);
    }
    pintar();
  }

  [iniciarSizes, iniciarWhatsapp, iniciarDudas, iniciarPantallaCompleta, iniciarFotosSuite, iniciarZoomVivo, iniciarSayIntro, iniciarPelicula, iniciarSangrado, iniciarMenu, iniciarBarra, iniciarVideo, iniciarFiltros, iniciarFiltrosGaleria, iniciarVisor, iniciarCarruseles, iniciarExplora, iniciarReposo, iniciarRotar, iniciarAcerca, iniciarSlides, iniciarVideoExpandible, iniciarTituloPortada,
   iniciarReservarMovil, iniciarApariciones, iniciarDosis, iniciarFormulario, iniciarCotizador, iniciarMapa, iniciarAnclas, iniciarEntradas].forEach(function (iniciar) {
    try { iniciar(); } catch (err) { if (window.console) { console.error(err); } }
  });
})();
