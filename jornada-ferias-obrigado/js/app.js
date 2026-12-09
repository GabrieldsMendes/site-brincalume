/* Jornada de Férias com Jesus – obrigado + upsell */
'use strict';

const CHECKOUT_UPSELL = 'https://pay.cakto.com.br/aiubqtf_1401523'; // Jornada de Férias com Jesus – R$ 20
const INSTAGRAM_URL = 'https://www.instagram.com/brincalume_';

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'src', 'sck'];
const PARAMS = new URLSearchParams(location.search);
const DEBUG = PARAMS.get('fbdebug') === '1';
const $ = s => document.querySelector(s);

function px(tipo, evento, params) {
  try {
    if (typeof window.fbq === 'function') {
      params ? window.fbq(tipo, evento, params) : window.fbq(tipo, evento);
    }
  } catch (e) { /* nada */ }
  if (DEBUG) console.log('[fbq] ' + tipo + ' ' + evento, params || '');
}

function linkComUtms(base) {
  if (!base || base === '#') { console.warn('checkout não configurado'); return null; }
  const u = new URL(base, location.href);
  UTM_KEYS.forEach(k => {
    const v = PARAMS.get(k);
    if (v && !u.searchParams.has(k)) u.searchParams.set(k, v);
  });
  return u.toString();
}

/* 5. Sim */
$('#btnSim').addEventListener('click', () => {
  px('trackCustom', 'ClickUpsell', { produto: 'ferias', value: 20, currency: 'BRL' });
  const url = linkComUtms(CHECKOUT_UPSELL);
  if (!url) return;
  if (DEBUG) console.log('[checkout]', url);
  setTimeout(() => { location.href = url; }, 180);
});

/* 6. Recusa -> #fim */
$('#btnNao').addEventListener('click', e => {
  e.preventDefault();
  px('trackCustom', 'RecusouUpsell');
  $('#fim').scrollIntoView({ behavior: 'smooth', block: 'start' });
  try { history.replaceState(null, '', location.pathname + location.search + '#fim'); } catch (err) { /* nada */ }
});

/* ViewContent ao ver 50% da seção de oferta (1 vez) */
let vcEnviado = false;
const oferta = $('#oferta');
function enviarVC() {
  if (vcEnviado) return;
  vcEnviado = true;
  px('track', 'ViewContent', { content_name: 'Jornada de Férias com Jesus' });
}
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(ents => {
    ents.forEach(en => { if (en.isIntersecting && en.intersectionRatio >= 0.5) { enviarVC(); io.disconnect(); } });
  }, { threshold: [0.5] });
  io.observe(oferta);
} else {
  const checar = () => {
    const r = oferta.getBoundingClientRect();
    const visivel = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    if (visivel >= r.height * 0.5) { enviarVC(); removeEventListener('scroll', checar); }
  };
  addEventListener('scroll', checar, { passive: true });
  checar();
}

/* Carrossel fluido: desliza contínuo, em loop infinito.
   Pausa quando a pessoa toca/arrasta (e volta sozinho), e quando sai da tela. */
(function (trk, pxPorSegundo) {
  const lista = s => Array.prototype.slice.call(trk.querySelectorAll(s));
  const originais = lista('.slide');
  const n = originais.length;
  const dots = Array.prototype.slice.call(document.querySelectorAll('#carDots span'));
  for (let k = 0; k < 2; k++) {                  // 2 cópias: com só 2 imagens o loop precisa de folga
    originais.forEach(s => { const c = s.cloneNode(true); c.setAttribute('aria-hidden', 'true'); trk.appendChild(c); });
  }
  trk.classList.add('fluido');
  const todos = lista('.slide');
  const ciclo = () => todos[n].offsetLeft - todos[0].offsetLeft;

  let pos = trk.scrollLeft, ultimo = 0, pausaAte = 0, visivel = !('IntersectionObserver' in window);
  const pausar = ms => { pausaAte = Math.max(pausaAte, Date.now() + ms); };
  ['touchstart', 'pointerdown', 'wheel'].forEach(ev => trk.addEventListener(ev, () => pausar(2500), { passive: true }));
  if (!visivel) new IntersectionObserver(e => { visivel = e[0].isIntersecting; }, { threshold: 0.1 }).observe(trk);

  trk.addEventListener('scroll', () => {
    if (Math.abs(trk.scrollLeft - pos) > 3) { pos = trk.scrollLeft; pausar(1500); } // foi a pessoa
    const centro = trk.scrollLeft + trk.clientWidth / 2;
    let idx = 0, menor = Infinity;
    todos.forEach((s, i) => { const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - centro); if (d < menor) { menor = d; idx = i; } });
    dots.forEach((d, i) => d.classList.toggle('on', i === idx % n));
  }, { passive: true });

  const quadro = t => {
    const dt = ultimo ? Math.min(t - ultimo, 50) : 0;
    ultimo = t;
    if (visivel && !document.hidden && Date.now() > pausaAte) {
      const c = ciclo();
      pos += pxPorSegundo * dt / 1000;
      if (c > 0) { while (pos >= c) pos -= c; }
      trk.scrollLeft = pos;
    }
    requestAnimationFrame(quadro);
  };
  const semMovimento = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!semMovimento) requestAnimationFrame(quadro);
})($('#carTrack'), 40);

/* Instagram */
const insta = $('#linkInsta');
insta.href = INSTAGRAM_URL;
if (INSTAGRAM_URL !== '#') insta.target = '_blank';

$('#ano').textContent = new Date().getFullYear();
