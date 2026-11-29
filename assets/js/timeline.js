const lineas = document.querySelectorAll('.timelineV');
const reducirMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;


if (!reducirMovimiento) {
  document.documentElement.classList.add('anim');

  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const margen = 4 * rem;     // píxeles visibles de línea para empezar a dibujarla

  function actualizar() {
    lineas.forEach((linea) => {
      const r = linea.getBoundingClientRect();
      const bajada = window.innerHeight - margen - r.top;     // lo que ha subido pasado ese punto
      const progreso = Math.max(0, Math.min(bajada, r.height));

      linea.style.setProperty('--progreso', progreso + 'px');

      linea.querySelectorAll('.hitoV').forEach((hito) => {
        hito.classList.toggle('visible', hito.offsetTop + 0.2 * rem <= progreso);
      });
    });
  }

  addEventListener('scroll', actualizar, { passive: true });
  addEventListener('resize', actualizar);
  actualizar();
}