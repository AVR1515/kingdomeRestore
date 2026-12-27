// Ajustes de accesibilidad y rendimiento (guardados en el dispositivo).
const K = 'kingdomrestore.ajustes';
const defecto = { textoGrande: false, sinMovimiento: false, calidad: 'auto', volverACasa: false };
let a = { ...defecto };
try { a = { ...defecto, ...JSON.parse(localStorage.getItem(K) || '{}') }; } catch (e) { /* por defecto */ }
export const Ajustes = {
  get datos() { return a; },
  poner(k, v) { a[k] = v; try { localStorage.setItem(K, JSON.stringify(a)); } catch (e) { /* nada */ } this.aplicar(); },
  aplicar() { document.body.classList.toggle('texto-grande', !!a.textoGrande); document.body.classList.toggle('sin-movimiento', !!a.sinMovimiento); },
};
Ajustes.aplicar();
