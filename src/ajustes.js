// Ajustes de accesibilidad y rendimiento (guardados en el dispositivo).
const K = 'kingdomrestore.ajustes';
const defecto = { textoGrande: false, sinMovimiento: false, altoContraste: false, vibracion: true, calidad: 'auto' };
let a = { ...defecto };
try { a = { ...defecto, ...JSON.parse(localStorage.getItem(K) || '{}') }; } catch (e) { /* por defecto */ }
try { if (localStorage.getItem(K) === null && window.matchMedia) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) a.sinMovimiento = true; if (matchMedia('(prefers-contrast: more)').matches) a.altoContraste = true; } } catch (e) { /* nada */ } // respeta las preferencias del sistema la primera vez
export const Ajustes = {
  get datos() { return a; },
  poner(k, v) { a[k] = v; try { localStorage.setItem(K, JSON.stringify(a)); } catch (e) { /* nada */ } this.aplicar(); },
  aplicar() { document.body.classList.toggle('texto-grande', !!a.textoGrande); document.body.classList.toggle('sin-movimiento', !!a.sinMovimiento); document.body.classList.toggle('alto-contraste', !!a.altoContraste); },
};
Ajustes.aplicar();
