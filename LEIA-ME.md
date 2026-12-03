# Brinca Lume – Jornada até Belém (2 sites estáticos)

Dois projetos SEPARADOS no Cloudflare Pages. HTML + CSS + JS puros, sem build.
Para publicar: Cloudflare Pages → Upload de assets (ou conectar repositório GitHub),
**pasta de saída = raiz da pasta do site**, sem comando de build.

## Site A – `jornada-ate-belem/` → jornadabelem.pages.dev
Quiz + captura + página de vendas, TUDO no mesmo `index.html`.
As telas trocam por JavaScript (sem recarregar):

- Tela 0 (`#t0`): abertura. O botão "Descobrir quando o nosso presépio fica pronto →" ABRE O QUIZ.
- Telas 1–3 (`#t1`, `#t2`, `#t3`): o quiz (idade, quando começar, em casa/turma).
- Tela 4 (`#t4`): resultado com a data calculada + captura do WhatsApp (opcional).
- Tela 5 (`#t5`): oferta (lembrete, como funciona, card R$ 27, carrossel, planos, garantia, FAQ) + popup do Básico.

Arquivos: `index.html`, `css/style.css`, `js/app.js`, `img/`.
Constantes no topo de `js/app.js`: links de checkout Cakto, preço da oferta, URL da planilha (Apps Script).
Pixel Meta 1127338279854037 no `<head>`. `?fbdebug=1` na URL mostra cada evento no console.

## Site B – `jornada-ferias-obrigado/` → jornadadeferias.pages.dev
Página de obrigado + upsell da Jornada de Férias com Jesus (R$ 20). Página para onde a Cakto
redireciona depois da compra aprovada (cadastrar essa URL na Cakto como página de obrigado
da Completa e do Básico). Tem `noindex`.

Arquivos: `index.html`, `css/style.css`, `js/app.js`, `img/`.
Constante no topo de `js/app.js`: `CHECKOUT_UPSELL`. Instagram: https://www.instagram.com/brincalume_
Espaço `<!-- DOWNSELL -->` reservado (vazio) depois da recusa.

## Para testar localmente
Abrir `index.html` direto no navegador já funciona (o quiz abre no botão vermelho).

## Pendências
- Prova social removida a pedido (pode voltar depois).
- Conferir na planilha a linha de teste "Teste Claude" (enviada durante os testes) e apagá-la.
