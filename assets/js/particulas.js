(() => {
  const seccion = document.querySelector('.videoIntro');
  const titulo = seccion && seccion.querySelector('h1');
  const canvas = document.getElementById('titulo-particulas');
  if (!titulo || !canvas) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ctx = canvas.getContext('2d');
  const estilo = getComputedStyle(titulo);
  const color = estilo.color;               // se lee antes de volver el texto transparente
  const texto = titulo.textContent.trim();
  const raton = { x: -9999, y: -9999 };

  let particulas = [];
  let ancho = 0, alto = 0, radio = 100, tamano = 3;
  let visible = true, corriendo = false, ultimo = 0, primera = true;

  function partirEnLineas(c, txt, maxAncho) {
    const lineas = [];
    let actual = '';
    for (const palabra of txt.split(/\s+/)) {
      const prueba = actual ? actual + ' ' + palabra : palabra;
      if (c.measureText(prueba).width > maxAncho && actual) {
        lineas.push(actual);
        actual = palabra;
      } else {
        actual = prueba;
      }
    }
    if (actual) lineas.push(actual);
    return lineas;
  }

  function construir() {
    const r = canvas.getBoundingClientRect();
    ancho = r.width;
    alto = r.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(ancho * dpr);
    canvas.height = Math.round(alto * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Dibujamos el texto en un canvas oculto y leemos qué píxeles están pintados
    const fs = parseFloat(estilo.fontSize);
    const pad = parseFloat(estilo.paddingLeft) || 0;
    const off = document.createElement('canvas');
    off.width = Math.ceil(ancho);
    off.height = Math.ceil(alto);
    const o = off.getContext('2d', { willReadFrequently: true });
    o.font = `${estilo.fontWeight} ${fs}px ${estilo.fontFamily}`;
    o.textAlign = 'center';
    o.textBaseline = 'middle';
    o.fillStyle = '#000';

    const lh = fs * 1.15;
    const lineas = partirEnLineas(o, texto, ancho - pad * 2);
    const y0 = alto / 2 - ((lineas.length - 1) * lh) / 2;
    lineas.forEach((l, i) => o.fillText(l, ancho / 2, y0 + i * lh));

    const datos = o.getImageData(0, 0, off.width, off.height).data;
    const paso = Math.max(2, Math.round(fs / 24));   // más grande = menos puntos
    tamano = paso + 0.6;
    radio = Math.max(70, fs * 1.4);

    const nuevas = [];
    for (let y = 0; y < off.height; y += paso) {
      for (let x = 0; x < off.width; x += paso) {
        if (datos[(y * off.width + x) * 4 + 3] > 128) {
          nuevas.push({
            ox: x, oy: y,
            x: primera ? Math.random() * ancho : x,
            y: primera ? Math.random() * alto : y,
            vx: 0, vy: 0
          });
        }
      }
    }
    particulas = nuevas;
    primera = false;
  }

  function cuadro(t) {
    if (!visible) { corriendo = false; return; }
    const dt = Math.min((t - ultimo) / 16.67, 2) || 1;
    ultimo = t;

    ctx.clearRect(0, 0, ancho, alto);
    ctx.fillStyle = color;

    const r2 = radio * radio;
    const roce = Math.pow(0.5, dt);

    for (const p of particulas) {
      // Repulsión del cursor
      const dx = p.x - raton.x, dy = p.y - raton.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < r2 && d2 > 0.01) {
        const d = Math.sqrt(d2);
        const f = Math.pow(1 - d / radio, 2) * 8 * dt;
        p.vx += (dx / d) * f;
        p.vy += (dy / d) * f;
      }
      // Muelle hacia su sitio
      p.vx += (p.ox - p.x) * 0.09 * dt;
      p.vy += (p.oy - p.y) * 0.09 * dt;
      p.vx *= roce;
      p.vy *= roce;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      ctx.fillRect(p.x, p.y, tamano, tamano);
    }
    requestAnimationFrame(cuadro);
  }

  function iniciar() {
    if (corriendo || !visible) return;
    corriendo = true;
    ultimo = performance.now();
    requestAnimationFrame(cuadro);
  }

  // Cursor y táctil
  addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    raton.x = e.clientX - r.left;
    raton.y = e.clientY - r.top;
  }, { passive: true });

  const soltar = () => { raton.x = raton.y = -9999; };
  addEventListener('pointerup', soltar);
  addEventListener('pointercancel', soltar);
  document.documentElement.addEventListener('mouseleave', soltar);

  // Solo se anima mientras la intro está a la vista
  new IntersectionObserver((entradas) => {
    visible = entradas[0].isIntersecting;
    if (visible) iniciar();
  }).observe(seccion);

  // Recalcular al cambiar el tamaño de la ventana
  let temporizador;
  addEventListener('resize', () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      const r = canvas.getBoundingClientRect();
      if (Math.abs(r.width - ancho) > 1 || Math.abs(r.height - alto) > 1) construir();
    }, 150);
  });

  // Esperamos a que carguen las fuentes para medir bien el texto
  document.fonts.ready.then(() => {
    construir();
    document.documentElement.classList.add('particulas-activas');
    iniciar();
  });
})();