/* VIVA Viagens — interações
   1. troca de destino (muda o mundo inteiro)   2. palavra gigante do tamanho da tela
   3. rota do aviãozinho na rolagem              4. revelar ao rolar, menu, carrossel
   5. Monte sua viagem → WhatsApp */
(() => {
  "use strict";

  // [TROQUE] número de WhatsApp da VIVA, só dígitos com DDI e DDD (ex.: 5511999999999)
  const WHATSAPP = "";

  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- 1. destinos ---------- */
  const DESTINOS = {
    viva:     { palavra: "VIVA",     cor: "#10285a", frase: "Atendimento personalizado do primeiro \"oi\" até a volta pra casa." },
    nordeste: { palavra: "Nordeste", cor: "#067f84", frase: "Mar morno, piscinas naturais e jangadas no horizonte." },
    serra:    { palavra: "Serra",    cor: "#3b4f20", frase: "Friozinho, fondue e paisagem de cartão-postal em Gramado e Canela." },
    europa:   { palavra: "Europa",   cor: "#cfe5f2", frase: "Paris, cafés e museus: a Europa montada no seu ritmo." },
    caribe:   { palavra: "Caribe",   cor: "#006aa6", frase: "Areia branca, água de piscina e nada pra fazer além de relaxar." },
    orlando:  { palavra: "Orlando",  cor: "#34195f", frase: "Parques, montanha-russa e fogos: diversão pra família inteira." },
  };
  const ORDEM = ["nordeste", "serra", "europa", "caribe", "orlando"];

  const topo = $("#topo");
  const palavra = $("#palavra");
  const frase = $("#topo-frase");
  const metaCor = $('meta[name="theme-color"]');
  let atual = "viva";

  function montarPalavra(txt) {
    palavra.style.setProperty("--n", txt.length);
    palavra.innerHTML = [...txt].map((c, i) => `<span style="--i:${i}">${c}</span>`).join("");
    palavra.setAttribute("aria-label", txt);
  }

  function trocar(d) {
    if (d === atual || !DESTINOS[d]) return;
    const antes = atual;
    atual = d;
    document.body.dataset.destino = d;
    metaCor.setAttribute("content", DESTINOS[d].cor);

    $$(".recorte").forEach((img) => {
      img.classList.toggle("saindo", img.dataset.d === antes);
      img.classList.toggle("ativo", img.dataset.d === d);
      if (img.dataset.d === d) img.loading = "eager";
    });
    setTimeout(() => $$(".recorte.saindo").forEach((i) => i.classList.remove("saindo")), 900);

    montarPalavra(DESTINOS[d].palavra);
    ajustarPalavra();
    palavra.classList.remove("entrando");
    void palavra.offsetWidth;
    palavra.classList.add("entrando");

    frase.classList.add("trocando");
    setTimeout(() => { frase.textContent = DESTINOS[d].frase; frase.classList.remove("trocando"); }, 250);

    $$(".seletor button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.d === d)));
  }

  // troca sozinha enquanto a pessoa está no topo; para de vez quando ela escolhe
  let escolheu = false, relogio = null, noTopo = true, passo = -1;
  function proximo() {
    if (escolheu || !noTopo || document.hidden) return;
    passo = (passo + 1) % ORDEM.length;
    trocar(ORDEM[passo]);
  }
  if (!calmo) {
    setTimeout(() => { proximo(); relogio = setInterval(proximo, 4200); }, 2600);
    new IntersectionObserver(([e]) => { noTopo = e.isIntersecting; }, { threshold: 0.35 }).observe(topo);
  }
  $$(".seletor button").forEach((b) => b.addEventListener("click", () => {
    escolheu = true; clearInterval(relogio);
    trocar(b.dataset.d);
  }));
  // pré-carrega os recortes depois que a página abriu, pra troca não piscar
  addEventListener("load", () => setTimeout(() => $$(".recorte").forEach((i) => { i.loading = "eager"; }), 600));

  /* ---------- 2. palavra do tamanho da tela ---------- */
  function ajustarPalavra() {
    const larguraAlvo = document.documentElement.clientWidth * 0.94;
    const celular = innerWidth <= 760;
    palavra.style.setProperty("--fs", "100px");
    palavra.style.width = "max-content";
    palavra.style.right = "auto";
    const w = palavra.getBoundingClientRect().width || 1;
    palavra.style.width = ""; palavra.style.right = "";
    let fs = (larguraAlvo / w) * 100;
    if (!celular) fs = Math.min(fs, innerHeight * 0.42);
    else fs = Math.min(fs, innerHeight * 0.3);
    palavra.style.removeProperty("--fs");
    topo.style.setProperty("--fs", fs.toFixed(1) + "px");
  }
  ajustarPalavra();
  document.fonts?.ready.then(() => { ajustarPalavra(); medirRota(); });
  addEventListener("resize", () => { ajustarPalavra(); medirRota(); });

  /* ---------- 3. a rota do aviãozinho ---------- */
  const rota = $("#rota");
  const svg = $("#rota-svg");
  const base = $("#rota-base"), cor = $("#rota-cor"), feito = $("#rota-feito");
  const aviao = $("#aviaozinho");
  const cartoes = $$(".cartao", rota);
  const medidor = document.createElementNS("http://www.w3.org/2000/svg", "path");
  medidor.setAttribute("fill", "none"); medidor.setAttribute("visibility", "hidden");
  svg.appendChild(medidor);
  let paradas = [], total = 0, topoRota = 0, pronto = false;

  function noDocumento(el, ate) {
    let x = 0, y = 0;
    while (el && el !== ate) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x, y };
  }

  function medirRota() {
    const W = rota.offsetWidth, H = rota.offsetHeight;
    svg.setAttribute("width", W); svg.setAttribute("height", H);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const pontos = cartoes.map((c) => {
      const p = $(".pino", c), o = noDocumento(p, rota);
      return { x: o.x + p.offsetWidth / 2, y: o.y + p.offsetHeight / 2 };
    });
    const inicio = innerWidth <= 760 ? { x: pontos[0].x, y: 16 } : { x: W / 2, y: 24 };
    const todos = [inicio, ...pontos];
    let d = `M${inicio.x},${inicio.y}`;
    const parciais = [d];
    for (let i = 1; i < todos.length; i++) {
      const a = todos[i - 1], b = todos[i], dy = (b.y - a.y) * 0.55;
      d += ` C${a.x},${a.y + dy} ${b.x},${b.y - dy} ${b.x},${b.y}`;
      parciais.push(d);
    }
    [base, cor, feito].forEach((p) => p.setAttribute("d", d));
    paradas = todos.map((pt, i) => {
      medidor.setAttribute("d", parciais[i]);
      return { y: pt.y, L: i ? medidor.getTotalLength() : 0 };
    });
    total = base.getTotalLength();
    topoRota = noDocumento(rota, document.body).y;
    pronto = true;
    if (!calmo) desenhar();
  }

  const PAUSA = 70; // px de rolagem em que o avião fica pousado em cada cartão
  let agendado = false;

  function desenhar() {
    agendado = false;
    if (!pronto) return;
    const alvo = scrollY + innerHeight * 0.42 - topoRota;
    let L = 0, pousado = false;
    const n = paradas.length;
    if (alvo <= paradas[0].y) { L = 0; }
    else if (alvo >= paradas[n - 1].y - PAUSA) { L = total; pousado = alvo <= paradas[n - 1].y + PAUSA * 3; }
    else {
      for (let i = 1; i < n; i++) {
        const a = paradas[i - 1], b = paradas[i];
        const ini = a.y + (i > 1 ? PAUSA : 0), fim = b.y - PAUSA;
        if (alvo < ini) { L = a.L; pousado = true; break; }
        if (alvo <= fim) {
          let t = (alvo - ini) / Math.max(1, fim - ini);
          t = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // acelera e freia
          L = a.L + (b.L - a.L) * t; break;
        }
        L = b.L; pousado = true;
      }
    }
    const p = base.getPointAtLength(L);
    const q = base.getPointAtLength(Math.min(total, L + 2));
    const r = base.getPointAtLength(Math.max(0, L - 2));
    const ang = Math.atan2(q.y - r.y, q.x - r.x) * 180 / Math.PI;
    aviao.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${ang}deg)`;
    aviao.classList.toggle("pousado", pousado && L > 0);
    feito.style.strokeDasharray = `${L} ${total + 20}`;

    // um cartão "pousou" quando o avião chega nele (parada i+1 = cartão i)
    cartoes.forEach((c, i) => { const chegou = L >= paradas[i + 1].L - 1; if (c.classList.contains("pousou") !== chegou) c.classList.toggle("pousou", chegou); });
  }

  if (!calmo) {
    rota.classList.add("com-rota");
    addEventListener("scroll", () => { if (!agendado) { agendado = true; requestAnimationFrame(desenhar); } }, { passive: true });
  }
  medirRota();
  addEventListener("load", medirRota);
  $$("img", rota).forEach((i) => i.complete || i.addEventListener("load", medirRota, { once: true }));

  /* ---------- 4. revelar, menu, carrossel ---------- */
  const revelar = $$("[data-revela]");
  if (calmo || !("IntersectionObserver" in window)) revelar.forEach((el) => el.classList.add("visto"));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
    }), { threshold: 0.2 });
    revelar.forEach((el) => io.observe(el));
  }

  const menu = $(".menu");
  const marcarMenu = () => menu.classList.toggle("rolou", scrollY > 30);
  addEventListener("scroll", marcarMenu, { passive: true });
  marcarMenu();

  const carrossel = $("#carrossel");
  $$("[data-seta]").forEach((b) => b.addEventListener("click", () => {
    carrossel.scrollBy({ left: Number(b.dataset.seta) * carrossel.clientWidth * 0.8, behavior: calmo ? "auto" : "smooth" });
  }));

  /* ---------- 5. Monte sua viagem ---------- */
  const form = $("#monte-form");
  const saida = $("#pessoas");
  const bilhete = $("#bilhete-texto");
  const botaoZap = $("#botao-whatsapp");
  let pessoas = 2;

  function mensagem() {
    const destino = form.destino.value;
    const quando = form.quando.value;
    const q = quando === "Ainda não sei" ? "ainda não sei a data" : `em ${quando.toLowerCase()}`;
    const txt = `Olá, VIVA! Quero montar minha viagem: ${destino}, ${q}, ${pessoas} ${pessoas === 1 ? "pessoa" : "pessoas"}.`;
    bilhete.textContent = txt;
    bilhete.classList.remove("mudou"); void bilhete.offsetWidth; bilhete.classList.add("mudou");
    botaoZap.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(txt)}`;
  }
  form.addEventListener("change", mensagem);
  $$("[data-conta]", form).forEach((b) => b.addEventListener("click", () => {
    pessoas = Math.min(20, Math.max(1, pessoas + Number(b.dataset.conta)));
    saida.value = pessoas; saida.textContent = pessoas;
    mensagem();
  }));
  form.addEventListener("submit", (e) => e.preventDefault());

  // "Quero esse" no cartão já marca o destino no Monte sua viagem
  $$("[data-escolhe]").forEach((a) => a.addEventListener("click", () => {
    const r = $$('input[name="destino"]', form).find((i) => i.value === a.dataset.escolhe);
    if (r) { r.checked = true; mensagem(); }
  }));
  mensagem();

  // botão flutuante some quando o Monte sua viagem está na tela
  const flutuante = $(".zap-flutuante");
  new IntersectionObserver(([e]) => flutuante.classList.toggle("some", e.isIntersecting), { threshold: 0.15 }).observe($("#monte"));
})();
