/* Mayores en Forma OK · comportamiento de la web (sin dependencias).
   Movimiento según el manual de marca (cap. 13), menú, situaciones, carrusel, formulario de candidaturas y aviso de cookies. */
(function () {
  'use strict';
  var d = document, w = window;
  var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Al entrar en una página se empieza por el encabezado, aunque el visor o el navegador quieran
  // conservar la posición de la página anterior. Se respetan los enlaces a una sección (#…) y el botón «Atrás».
  var nav = w.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (!location.hash && !(nav && nav.type === 'back_forward')) {
    var tocado = false, fin = Date.now() + 2000;
    var arriba = function () { if (!tocado && Date.now() < fin && w.scrollY) w.scrollTo(0, 0); };
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { w.addEventListener(ev, function () { tocado = true; }, { once: true, passive: true }); });
    arriba(); d.addEventListener('DOMContentLoaded', arriba); w.addEventListener('load', arriba);
    w.addEventListener('scroll', arriba, { passive: true });
  }

  // Titular palabra a palabra (13.7): cada palabra sube desde su línea base, medio paso entre palabras
  d.querySelectorAll('.palabras').forEach(function (h) {
    var txt = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    // medio paso entre palabras, pero el titular entero nunca tarda más de 1,5 s en asentarse
    h.style.setProperty('--esc', Math.min(300, Math.round(1500 / Math.max(txt.length, 1))) + 'ms');
    h.innerHTML = txt.map(function (p, i) {
      return '<span class="pal" aria-hidden="true"><span style="--i:' + i + '">' + p.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span></span>';
    }).join(' ');
  });

  // Aparición una sola vez al hacer scroll: solo ilustraciones, iconos y datos (13.10)
  var va = function (el) { el.classList.add('va'); };
  var obs = d.querySelectorAll('[data-va]');
  if (reduce || !('IntersectionObserver' in w)) obs.forEach(va);
  else {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { va(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
    obs.forEach(function (el) { io.observe(el); });
  }
  // La portada entra al cargar: titular palabra a palabra y foto que se descubre de abajo arriba
  d.querySelectorAll('[data-portada]').forEach(va);

  // Cabecera con línea al hacer scroll
  var cab = d.querySelector('.cabecera');
  if (cab) {
    var f = function () { cab.classList.toggle('scroll', w.scrollY > 8); };
    f(); w.addEventListener('scroll', f, { passive: true });
  }

  // Menú móvil: entra desde la derecha, fondo oscurecido, se cierra con Escape o tocando fuera
  var abrir = d.querySelector('[data-menu-abrir]'), menu = d.getElementById('menu-movil');
  if (abrir && menu) {
    var cerrar = function () { menu.hidden = true; abrir.setAttribute('aria-expanded', 'false'); abrir.focus(); };
    abrir.addEventListener('click', function () {
      menu.hidden = false; abrir.setAttribute('aria-expanded', 'true');
      var b = menu.querySelector('[data-menu-cerrar]'); if (b) b.focus();
    });
    menu.addEventListener('click', function (e) { if (e.target === menu || e.target.closest('[data-menu-cerrar]')) cerrar(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) cerrar(); });
  }

  // Situaciones: la foto de la derecha cambia con la situación activa
  d.querySelectorAll('[data-situ]').forEach(function (bloque) {
    var items = bloque.querySelectorAll('.situ-item'), figs = bloque.querySelectorAll('.situ-foto figure');
    var activar = function (i) {
      items.forEach(function (it, k) { it.classList.toggle('activo', k === i); });
      figs.forEach(function (f, k) {
        var on = k === i; if (on === f.classList.contains('activo')) return;
        f.classList.toggle('activo', on);
        var r = f.querySelector('.revela'); if (on && r && !reduce) { r.classList.remove('va'); void r.offsetWidth; r.classList.add('va'); }
      });
    };
    items.forEach(function (it, i) {
      it.addEventListener('mouseenter', function () { activar(i); });
      it.addEventListener('focusin', function () { activar(i); });
      it.addEventListener('click', function () { activar(i); });
    });
  });

  // Barra inferior del móvil: se oculta cuando aparece el pie
  var sticky = d.querySelector('[data-sticky-cta]');
  var footer = d.querySelector('footer');
  if (sticky && footer && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      sticky.classList.toggle('sticky-hidden', entries[0].isIntersecting);
    }, { threshold: 0.01 }).observe(footer);
  }

  // Formulario «Trabaja con nosotros»: marca los campos con error, comprueba el CV y envía sin recargar
  var form = d.querySelector('form[data-form="trabaja"]');
  if (form) {
    var btn = form.querySelector('button[type="submit"]');
    var label = btn ? btn.textContent : '';
    var err = d.createElement('p'); err.setAttribute('role', 'alert'); err.className = 'form-error'; err.hidden = true;
    if (btn) btn.parentNode.insertBefore(err, btn);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      err.hidden = true;
      form.querySelectorAll('input,select,textarea').forEach(function (c) { if (!c.checkValidity()) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid'); });
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var cv = form.querySelector('input[type="file"]');
      if (cv && cv.files[0] && cv.files[0].size > 5 * 1024 * 1024) { err.textContent = 'El currículum no puede superar 5 MB.'; err.hidden = false; return; }
      if (btn) { btn.disabled = true; btn.textContent = 'Enviando…'; }
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json().catch(function () { return { success: false }; }); })
        .then(function (json) {
          if (!json.success) throw new Error(json.error || 'Algo ha salido mal. Por favor, inténtalo de nuevo.');
          var card = form.parentNode;
          card.innerHTML = '<div class="form-ok" role="status"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="m9 12 2 2 4-4"></path></svg><h2 class="h3">¡Candidatura recibida!</h2><p class="p">Gracias por tu interés en formar parte del equipo de Mayores en Forma OK. Revisaremos tu candidatura y nos pondremos en contacto contigo en breve.</p></div>';
          card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        })
        .catch(function (ex) {
          err.textContent = ex && ex.message ? ex.message : 'Algo ha salido mal. Por favor, inténtalo de nuevo.';
          err.hidden = false;
          if (btn) { btn.disabled = false; btn.textContent = label; }
        });
    });
  }

  // Cookies: Google Analytics solo con consentimiento
  var KEY = 'mefok_cookies';
  var banner = d.getElementById('aviso-cookies');
  var gaEl = d.querySelector('[data-ga]');
  var gaId = gaEl && gaEl.getAttribute('data-ga');
  function store(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function loadGA() {
    if (!gaId || window.__gaLoaded) return; window.__gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', gaId, { anonymize_ip: true });
    var s = d.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(gaId); d.head.appendChild(s);
  }
  var choice = stored();
  if (choice === 'granted') loadGA();
  else if (!choice && banner) banner.removeAttribute('hidden');
  if (banner) banner.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cookies]'); if (!b) return;
    var v = b.getAttribute('data-cookies'); store(v); banner.setAttribute('hidden', '');
    if (v === 'granted') loadGA();
  });

  // Eventos clave de contacto (01/11/2026): solo se envían si hay consentimiento (gtag cargado)
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || !window.gtag) return;
    var h = a.getAttribute('href') || '', t = (a.textContent || '').replace(/\s+/g, ' ').trim(), ev = null;
    if (/^tel:/i.test(h)) ev = 'click_telefono';
    else if (/wa\.me|whatsapp/i.test(h)) ev = 'click_whatsapp';
    else if (/^mailto:/i.test(h)) ev = 'click_email';
    else if (/Valoraci[oó]n Funcional gratuita/i.test(t)) ev = 'click_valoracion';
    if (ev) window.gtag('event', ev, { link_text: t.slice(0, 80), page_path: location.pathname });
  });
})();

/* Fichas de situaciones: se pasan con el dedo (desplazamiento horizontal propio del navegador) o con las flechas */
(function () {
  'use strict';
  var d = document;
  d.querySelectorAll('.fichas').forEach(function (t) {
    var cab = t.parentNode.querySelector('.cab'); if (!cab) return;
    var m = d.createElement('div'); m.className = 'flechas';
    var hacer = function (dir, txt, trazo) {
      var b = d.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', txt);
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + trazo + '</svg>';
      b.addEventListener('click', function () { var f = t.children; t.scrollBy({ left: dir * (f[1].offsetLeft - f[0].offsetLeft), behavior: 'smooth' }); });
      m.appendChild(b); return b;
    };
    var a = hacer(-1, 'Situación anterior', '<path d="M19.5 12h-15M10.5 6l-6 6 6 6"/>'), s = hacer(1, 'Situación siguiente', '<path d="M4.5 12h15M13.5 6l6 6-6 6"/>');
    cab.appendChild(m);
    var ver = function () { a.disabled = t.scrollLeft < 8; s.disabled = t.scrollLeft > t.scrollWidth - t.clientWidth - 8; };
    ver(); t.addEventListener('scroll', ver, { passive: true }); window.addEventListener('resize', ver);
  });
})();
/* Movimiento del rediseño: solo donde cuenta algo (iconos de beneficios,
   figuras de las llamadas a la acción y la nota de Google). Una vez, al llegar a la vista.
   Sin JavaScript o con «reducir movimiento» activado, todo se ve quieto y completo. */
(function () {
  'use strict';
  var d = document, w = window;
  if (!('IntersectionObserver' in w) || (w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  d.documentElement.classList.add('mov');
  var cuenta = function (b) {
    var fin = b.textContent, meta = parseFloat(fin.replace(',', '.')), t0 = null;
    b.style.width = b.getBoundingClientRect().width + 'px';
    var paso = function (t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / 1500), v = meta * (1 - Math.pow(1 - k, 3));
      b.textContent = k < 1 ? v.toFixed(1).replace('.', ',') : fin;
      if (k < 1) w.requestAnimationFrame(paso); else b.style.width = '';
    };
    w.requestAnimationFrame(paso);
  };
  var io = new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target); e.target.classList.add('en');
      if (e.target.matches('.nota b')) cuenta(e.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.25 });
d.querySelectorAll('.ic').forEach(function (el) { el.classList.add('dib'); });
  d.querySelectorAll('.ic,.nota b').forEach(function (el) { io.observe(el); });
  // Cinta de colaboradores: se copia la lista (oculta a lectores) para que el paso sea continuo
  d.querySelectorAll('.cinta').forEach(function (c) {
    var ul = c.firstElementChild;
    for (var i = 0; i < 3; i++) { var k = ul.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.querySelectorAll('img').forEach(function (m) { m.alt = ''; m.loading = 'eager'; }); c.appendChild(k); }
    ul.querySelectorAll('img').forEach(function (m) { m.loading = 'eager'; });
    c.classList.add('corre');
    c.addEventListener('click', function () { c.classList.toggle('quieta'); });
  });
})();
