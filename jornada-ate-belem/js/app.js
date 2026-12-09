/* Jornada até Belém – Brinca Lume */
'use strict';

/* ===== Modo da página =====
   true  = abre direto na página de venda (Tela 5), sem quiz e sem captura de WhatsApp.
   false = fluxo completo: abertura, quiz, resultado com captura e página de venda.
   O código do quiz e da captura continua todo aqui; só não é usado no modo direto. */
const MODO_DIRETO = true;

/* ===== Checkout (NÃO alterar) ===== */
const CHECKOUT_COMPLETA = 'https://pay.cakto.com.br/w3deust_1401474';
const CHECKOUT_OFERTA   = 'https://pay.cakto.com.br/aijzpo2';   // Completa com preço especial, só no popup
const CHECKOUT_BASICO   = 'https://pay.cakto.com.br/ifjp83b_1401490';
const PRECO_OFERTA = 'R$ 20';

/* ===== Outros dados ===== */
const URL_PLANILHA = 'https://script.google.com/macros/s/AKfycbydQvxt-RCkBlNSrO_YsQG49O7VQw9WxsOcMmJUnXVL5wJ_uQ31NxmatbdZ8ySVWD0P/exec';

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'src', 'sck'];
const PARAMS = new URLSearchParams(location.search);
const DEBUG = PARAMS.get('fbdebug') === '1';

/* ===== Utilidades ===== */
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.prototype.slice.call((el || document).querySelectorAll(s));

const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* navegador interno sem storage */ } }
};

/* ===== Pixel ===== */
function px(tipo, evento, params) {
  try {
    if (typeof window.fbq === 'function') {
      params ? window.fbq(tipo, evento, params) : window.fbq(tipo, evento);
    }
  } catch (e) { /* nada */ }
  if (DEBUG) console.log('[fbq] ' + tipo + ' ' + evento, params || '');
}
const disparados = {};
function pxUmaVez(chave, porSessao, tipo, evento, params) {
  if (disparados[chave]) return;
  if (porSessao && store.get('px_' + chave)) return;
  disparados[chave] = true;
  if (porSessao) store.set('px_' + chave, '1');
  px(tipo, evento, params);
}

/* ===== Datas / plano ===== */
const DIA_MS = 864e5;
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const zerar = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const somaDias = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const difDias = (a, b) => Math.round((zerar(b) - zerar(a)) / DIA_MS); // b − a
const ddmm = d => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');

/**
 * Calcula o plano da Jornada.
 * @param {'hoje'|'amanha'|'fds'} inicioEscolhido
 * @param {Date} [hoje] data de referência (padrão: agora, fuso do aparelho)
 */
function calcularPlano(inicioEscolhido, hoje) {
  hoje = zerar(hoje || new Date());
  let inicio = hoje;
  if (inicioEscolhido === 'amanha') inicio = somaDias(hoje, 1);
  else if (inicioEscolhido === 'fds') {
    const dow = hoje.getDay();
    inicio = (dow === 6 || dow === 0) ? hoje : somaDias(hoje, 6 - dow);
  }

  const offset = difDias(hoje, inicio);
  const rotuloDia = offset === 0 ? 'hoje' : offset === 1 ? 'amanhã' : SEMANA[inicio.getDay()];
  const rotuloInicio = rotuloDia + ', ' + ddmm(inicio);

  const mes = inicio.getMonth();
  const natal = new Date(inicio.getFullYear(), 11, 24);
  // Depois do Natal (25/12 em diante) e em jan/fev: versão de férias
  const ferias = (mes === 11 && inicio.getDate() >= 25) || mes <= 1;

  let modo, porDia, fim, ritmo, folga = null, diasDisponiveis = null;
  if (ferias) {
    modo = 'ferias'; porDia = 1; fim = somaDias(inicio, 14);
    ritmo = 'Monte a Jornada nas férias, uma peça por dia';
  } else {
    diasDisponiveis = difDias(inicio, natal) + 1;
    if (diasDisponiveis >= 15) { modo = 'normal'; porDia = 1; fim = somaDias(inicio, 14); ritmo = '1 peça por dia'; }
    else if (diasDisponiveis >= 8) { modo = 'acelerado'; porDia = 2; fim = somaDias(inicio, 7); ritmo = '2 peças por dia'; }
    else if (diasDisponiveis >= 5) { modo = 'acelerado'; porDia = 3; fim = somaDias(inicio, 4); ritmo = '3 peças por dia'; }
    else { modo = 'semana_natal'; porDia = 4; fim = somaDias(inicio, 3); ritmo = 'Jornada da semana do Natal: 4 peças por dia'; }
    folga = Math.max(0, difDias(fim, natal));
  }

  const dataFim = ddmm(fim);
  const passaDoNatal = !ferias && fim > natal;
  const pronto = passaDoNatal ? 'pronto para o Natal em família' : 'pronto dia ' + dataFim;
  const prontoHtml = passaDoNatal ? 'pronto para o Natal em família' : 'pronto dia <b>' + dataFim + '</b>';

  let texto;
  if (modo === 'ferias') {
    texto = 'Monte a Jornada nas férias, uma peça por dia. Começando ' + rotuloInicio + ', o presépio fica pronto dia ' + dataFim + '.';
  } else if (modo === 'normal') {
    texto = 'Começando ' + rotuloInicio + ', 1 peça por dia, ' +
      (folga === 0 ? 'o presépio fica pronto bem na véspera do Natal.'
        : folga === 1 ? 'sobra 1 dia de folga até o Natal.'
        : 'sobram ' + folga + ' dias de folga até o Natal.');
  } else if (modo === 'acelerado') {
    texto = 'Começando ' + rotuloInicio + ', no ritmo de ' + ritmo + ', o presépio fica pronto antes do Natal' +
      (folga > 1 ? ', com ' + folga + ' dias de folga.' : folga === 1 ? ', com 1 dia de folga.' : '.');
  } else {
    texto = 'Começando ' + rotuloInicio + ', na Jornada da semana do Natal: 4 peças por dia. ' +
      (passaDoNatal ? 'O presépio fica pronto para o Natal em família.' : 'O presépio fica pronto dia ' + dataFim + '.');
  }

  return {
    inicio: ddmm(inicio), fim: dataFim, rotuloDia, rotuloInicio,
    diasDisponiveis, modo, porDia, ritmo, folga, passaDoNatal, pronto, prontoHtml, texto
  };
}
window.calcularPlano = calcularPlano; // para teste no console

/* ===== Lead ===== */
function enviarLead(dados) {
  const p = new URLSearchParams(location.search);
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(k => dados[k] = p.get(k) || '');
  fetch(URL_PLANILHA, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(dados) }).catch(() => {});
}

/* ===== Checkout com UTMs ===== */
function linkComUtms(base) {
  if (!base || base === '#') { console.warn('checkout não configurado'); return null; }
  const u = new URL(base, location.href);
  PARAMS.forEach((v, k) => {
    if ((k.indexOf('utm_') === 0 || UTM_KEYS.indexOf(k) !== -1) && v && !u.searchParams.has(k)) u.searchParams.set(k, v);
  });
  return u.toString();
}
function irCheckout(base, pixelParams) {
  px('trackCustom', 'ClickComprar', pixelParams);
  const url = linkComUtms(base);
  if (!url) return;
  if (DEBUG) console.log('[checkout]', url);
  setTimeout(() => { location.href = url; }, 180); // dá tempo do pixel sair
}

/* ===== Estado ===== */
const estado = { idade: '', inicio: '', publico: '', plano: null };
const ROTULOS = {
  inicio: { hoje: 'Hoje', amanha: 'Amanhã', fds: 'No fim de semana' },
  publico: { casa: 'Em casa', turma: 'Com a minha turma (escola/igreja)' }
};

/* ===== Navegação entre telas ===== */
let telaAtual = 0;
function mostrarTela(n, semHistorico) {
  $$('.tela').forEach(t => { t.hidden = Number(t.dataset.tela) !== n; });
  telaAtual = n;
  window.scrollTo(0, 0);
  if (!semHistorico) { try { history.pushState({ tela: n }, ''); } catch (e) { /* nada */ } }
  if (n === 5) entrarOferta();
  atualizarSticky();
}
window.addEventListener('popstate', e => {
  if (MODO_DIRETO) { mostrarTela(5, true); return; }
  let n = e.state && typeof e.state.tela === 'number' ? e.state.tela : 0;
  if (n >= 4 && !estado.plano) n = 0;
  mostrarTela(n, true);
});
try { history.replaceState({ tela: MODO_DIRETO ? 5 : 0 }, ''); } catch (e) { /* nada */ }

/* Tela 0 */
$('#btnStart').addEventListener('click', () => {
  pxUmaVez('QuizStart', true, 'trackCustom', 'QuizStart');
  mostrarTela(1);
});

/* Quiz */
$$('.opcoes').forEach(grupo => {
  grupo.addEventListener('click', e => {
    const btn = e.target.closest('.opcao');
    if (!btn || grupo.dataset.ocupado) return;
    grupo.dataset.ocupado = '1';
    $$('.opcao', grupo).forEach(b => b.classList.toggle('sel', b === btn));
    estado[grupo.dataset.campo] = btn.dataset.valor;
    const tela = Number(grupo.closest('.tela').dataset.tela);
    setTimeout(() => {
      delete grupo.dataset.ocupado;
      if (tela < 3) { mostrarTela(tela + 1); return; }
      px('trackCustom', 'QuizComplete');
      estado.plano = calcularPlano(estado.inicio);
      preencherPlano();
      mostrarTela(4);
    }, 220);
  });
});
$$('[data-voltar]').forEach(b => b.addEventListener('click', () => {
  mostrarTela(Math.max(0, telaAtual - 1));
}));

function preencherPlano() {
  const p = estado.plano;
  $('#resTitulo').innerHTML = 'Plano da Jornada de vocês: presépio ' +
    (p.passaDoNatal ? 'pronto para o Natal em família' : 'pronto dia <strong>' + p.fim + '</strong>') + '! ⭐';
  $('#resTexto').textContent = p.texto;
  $('#faixa').innerHTML = 'Seu presépio fica ' + p.prontoHtml + ' ⭐';
  const quando = p.rotuloDia === 'hoje' ? 'hoje' : p.rotuloDia === 'amanhã' ? 'amanhã' : 'no ' + p.rotuloDia;
  $('#planosIntro').innerHTML = 'Comece ' + quando + ' e o presépio fica ' + p.prontoHtml + '.';
}

/* ===== Tela 4: captura ===== */
const fNome = $('#fNome'), fZap = $('#fZap'), fOk = $('#fOk');

function mascaraZap(v) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (!d) return '';
  if (d.length <= 2) return '(' + d;
  const ddd = d.slice(0, 2), r = d.slice(2);
  if (r.length <= 4) return '(' + ddd + ') ' + r;
  if (d.length <= 10) return '(' + ddd + ') ' + r.slice(0, 4) + '-' + r.slice(4);
  return '(' + ddd + ') ' + r.slice(0, 5) + '-' + r.slice(5);
}
fZap.addEventListener('input', () => { fZap.value = mascaraZap(fZap.value); limparErro(fZap, '#eZap'); });
fNome.addEventListener('input', () => limparErro(fNome, '#eNome'));
fOk.addEventListener('change', () => { $('#eOk').textContent = ''; });

function limparErro(input, sel) { input.classList.remove('inv'); $(sel).textContent = ''; }
function erro(input, sel, msg) { if (input.classList) input.classList.add('inv'); $(sel).textContent = msg; }

// evita o teclado cobrir o campo
[fNome, fZap].forEach(i => i.addEventListener('focus', () => {
  setTimeout(() => { try { i.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { i.scrollIntoView(); } }, 300);
}));

$('#formLead').addEventListener('submit', e => {
  e.preventDefault();
  const nome = fNome.value.trim().replace(/\s+/g, ' ');
  const digitos = fZap.value.replace(/\D/g, '');
  let primeiro = null;

  if (nome.length < 2) { erro(fNome, '#eNome', 'Escreva seu nome.'); primeiro = primeiro || fNome; }
  if (!/^[1-9][0-9]\d{8,9}$/.test(digitos)) { erro(fZap, '#eZap', 'Confira o número com DDD. Ex.: (11) 98765-4321'); primeiro = primeiro || fZap; }
  if (!fOk.checked) { erro(fOk, '#eOk', 'Marque a caixa acima para receber o pacote no WhatsApp.'); primeiro = primeiro || fOk; }
  if (primeiro) { primeiro.focus(); return; }

  enviarLead({
    nome: nome,
    whatsapp: digitos,
    idade: estado.idade,
    inicio: ROTULOS.inicio[estado.inicio] || estado.inicio,
    publico: ROTULOS.publico[estado.publico] || estado.publico,
    data_plano: estado.plano.fim,
    consentimento: true
  });
  px('track', 'Lead');
  store.set('nome', nome);

  const primeiroNome = nome.split(' ')[0];
  const ola = $('#ola');
  ola.textContent = 'Pronto, ' + primeiroNome + '! Seu pacote chega no WhatsApp em instantes.';
  ola.hidden = false;
  if (document.activeElement) document.activeElement.blur();
  mostrarTela(5);
});

$('#btnPular').addEventListener('click', () => {
  $('#ola').hidden = true;
  px('trackCustom', 'PulouCaptura');
  mostrarTela(5);
});

/* ===== Tela 5: oferta ===== */
let ofertaIniciada = false;
function entrarOferta() {
  if (ofertaIniciada) return;
  ofertaIniciada = true;
  montarDots();
  if (MODO_DIRETO) pxUmaVez('ViewContent', false, 'track', 'ViewContent', { content_name: 'Jornada até Belém' });
}

// ViewContent: quando a pessoa chega a 50% da página de oferta
function checarViewContent() {
  if (telaAtual !== 5 || disparados.ViewContent) return;
  const fundo = window.scrollY + window.innerHeight;
  if (fundo >= document.documentElement.scrollHeight * 0.5) {
    pxUmaVez('ViewContent', false, 'track', 'ViewContent', { content_name: 'Jornada até Belém' });
  }
}

// Botões de compra (Completa)
$$('[data-comprar="completa"]').forEach(b => b.addEventListener('click', () => {
  irCheckout(CHECKOUT_COMPLETA, { plano: 'completa', value: 27, currency: 'BRL', posicao: b.dataset.pos });
}));

// Básico -> popup
const popup = $('#popup');
$$('.js-preco-oferta').forEach(s => { s.textContent = PRECO_OFERTA; });
$('#btnBasico').addEventListener('click', () => {
  px('trackCustom', 'ClickBasico');
  abrirModal(popup);
});
$('#btnOferta').addEventListener('click', () => {
  irCheckout(CHECKOUT_OFERTA, { plano: 'completa_oferta', value: 20, currency: 'BRL', posicao: 'popup' });
});
$('#btnSoBasico').addEventListener('click', () => {
  irCheckout(CHECKOUT_BASICO, { plano: 'basico', value: 15, currency: 'BRL', posicao: 'popup' });
});

/* Modais */
let ultimoFoco = null;
function abrirModal(m) {
  ultimoFoco = document.activeElement;
  m.hidden = false;
  document.body.classList.add('travado');
  const x = $('.modal-x', m); if (x) x.focus();
}
function fecharModal(m) {
  m.hidden = true;
  if ($$('.modal').every(x => x.hidden)) document.body.classList.remove('travado');
  if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
}
$$('.modal').forEach(m => {
  m.addEventListener('click', e => {
    if (e.target === m || e.target.closest('[data-fechar]')) fecharModal(m);
  });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') $$('.modal').forEach(m => { if (!m.hidden) fecharModal(m); });
});

/* Carrossel */
const track = $('#carTrack');
const slides = $$('.slide', track);
function montarDots() {
  const dots = $('#carDots');
  dots.innerHTML = slides.map((_, i) => '<span' + (i === 0 ? ' class="on"' : '') + '></span>').join('');
}
/* Carrossel fluido: desliza contínuo, em loop infinito.
   Pausa quando a pessoa toca/arrasta (e volta sozinho), e quando sai da tela. */
function carrosselFluido(trk, dotsSel, pxPorSegundo) {
  const originais = $$('.slide', trk);
  const n = originais.length;
  if (n < 2) return;
  originais.forEach(s => {                       // cópias para o loop sem emenda
    const c = s.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    trk.appendChild(c);
  });
  trk.classList.add('fluido');
  const todos = $$('.slide', trk);
  const ciclo = () => todos[n].offsetLeft - todos[0].offsetLeft;

  let pos = trk.scrollLeft, ultimo = 0, pausaAte = 0, visivel = !('IntersectionObserver' in window);
  const pausar = ms => { pausaAte = Math.max(pausaAte, Date.now() + ms); };
  trk.addEventListener('touchstart', () => pausar(2500), { passive: true });
  trk.addEventListener('pointerdown', () => pausar(2500), { passive: true });
  trk.addEventListener('wheel', () => pausar(2500), { passive: true });
  if (!visivel) new IntersectionObserver(e => { visivel = e[0].isIntersecting; }, { threshold: 0.1 }).observe(trk);

  let dotRaf = 0;
  trk.addEventListener('scroll', () => {
    if (Math.abs(trk.scrollLeft - pos) > 3) { pos = trk.scrollLeft; pausar(1500); } // foi a pessoa
    if (dotRaf) return;
    dotRaf = requestAnimationFrame(() => {
      dotRaf = 0;
      const centro = trk.scrollLeft + trk.clientWidth / 2;
      let idx = 0, menor = Infinity;
      todos.forEach((s, i) => { const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - centro); if (d < menor) { menor = d; idx = i; } });
      $$(dotsSel + ' span').forEach((d, i) => d.classList.toggle('on', i === idx % n));
    });
  }, { passive: true });

  const quadro = t => {
    const dt = ultimo ? Math.min(t - ultimo, 50) : 0;
    ultimo = t;
    if (visivel && !document.hidden && Date.now() > pausaAte) {
      const c = ciclo();
      pos += pxPorSegundo * dt / 1000;
      if (c > 0 && pos >= c) pos -= c;
      trk.scrollLeft = pos;
    }
    requestAnimationFrame(quadro);
  };
  const semMovimento = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!semMovimento) requestAnimationFrame(quadro);
}
carrosselFluido(track, '#carDots', 45);
const provaDots = $('#provaDots');
if (provaDots) {
  provaDots.innerHTML = $$('.slide', $('#provaTrack')).map((_, i) => '<span' + (i === 0 ? ' class="on"' : '') + '></span>').join('');
  carrosselFluido($('#provaTrack'), '#provaDots', 45);
}

/* Botão fixo "Ver os planos" */
const sticky = $('#stickyCta');
const carrossel = $('#carrossel');
const planos = $('#planos');
function atualizarSticky() {
  if (telaAtual !== 5) { sticky.hidden = true; return; }
  const marco = MODO_DIRETO ? $('#btnDiretoPlanos') : carrossel;
  const passouCarrossel = marco.getBoundingClientRect().bottom < 0;
  const r = planos.getBoundingClientRect();
  const meio = window.innerHeight / 2;
  const vendoPlanos = r.top < meio && r.bottom > meio; // cards ocupando o meio da tela
  sticky.hidden = !(passouCarrossel && !vendoPlanos);
}
$('#btnVerPlanos').addEventListener('click', () => {
  planos.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

let scrollRaf = 0;
window.addEventListener('scroll', () => {
  if (scrollRaf) return;
  scrollRaf = requestAnimationFrame(() => { scrollRaf = 0; atualizarSticky(); checarViewContent(); });
}, { passive: true });
window.addEventListener('resize', atualizarSticky);

$('#ano').textContent = new Date().getFullYear();

/* ===== Modo direto: data dinâmica (fuso de São Paulo, prazo 24/12) ===== */
function hojeSaoPaulo() {
  const partes = {};
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date()).forEach(x => { partes[x.type] = x.value; });
  return new Date(Number(partes.year), Number(partes.month) - 1, Number(partes.day));
}
function textoDataDinamica(hoje) {
  const prazo = new Date(hoje.getFullYear(), 11, 24);
  if (hoje > prazo) return '';                      // depois de 24/12: some
  const dias = difDias(hoje, prazo) + 1;            // de hoje até 24/12, contando os dois
  if (dias >= 15) return 'Começando hoje, seu presépio fica pronto em ' + ddmm(somaDias(hoje, 14));
  return 'Para ficar pronto em 24/12, faça ' + Math.ceil(15 / dias) + ' peças por dia';
}
window.textoDataDinamica = textoDataDinamica; // para teste no console

if (MODO_DIRETO) {
  const linha = textoDataDinamica(hojeSaoPaulo());
  const elData = $('#linhaData');
  elData.textContent = linha;
  elData.hidden = !linha;
  $('#diretoTopo').hidden = false;
  $('#faixa').hidden = true;
  $('#btnDiretoPlanos').addEventListener('click', () => {
    planos.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  mostrarTela(5, true);
} else {
  mostrarTela(0, true);
}
