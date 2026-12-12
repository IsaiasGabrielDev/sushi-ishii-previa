// Sushi Ishii — movimento: vídeo do gelo seco no hero, hashi na mesa, reflexo do laminado e a etiqueta do total que vira.
// Escopo próprio: app.js já usa $ no seu IIFE.
(() => {
  "use strict";
  const params = new URLSearchParams(location.search);
  const DEBUG = params.has("debug");
  const log = (...a) => DEBUG && console.info(...a);
  const registra = (nome) => log(`motion-registra ${nome}`);
  const dispara = (nome, extra = "") => log(`motion ${nome} ${extra}`.trim());
  const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hero = document.querySelector(".hero");

  
  // ---------- Vídeo do hero: a fumaça real do gelo seco (Veo), só enquanto o hero está na tela ----------
  function videoDoHero() {
    if (!hero || reduz) return;
    const vs = [...hero.querySelectorAll("video.hero__foto")]; // vertical no celular, paisagem no desktop (CSS esconde o outro)
    if (!vs.length) return;
    if (navigator.connection && navigator.connection.saveData) return; // economia de dados: fica a imagem parada
    registra("video-hero");
    // WCAG 2.2.2: movimento em laço precisa de pausa
    const pausa = hero.querySelector(".hero__pausa");
    let pausadoPeloUsuario = false;
    pausa.hidden = false;
    pausa.addEventListener("click", () => {
      pausadoPeloUsuario = !pausadoPeloUsuario;
      pausa.textContent = pausadoPeloUsuario ? "Tocar" : "Pausar";
      pausa.setAttribute("aria-label", pausadoPeloUsuario ? "Tocar o vídeo" : "Pausar o vídeo");
      for (const v of vs) if (pausadoPeloUsuario) v.pause(); else if (getComputedStyle(v).display !== "none") v.play().catch(() => {});
    });
    new IntersectionObserver(([e]) => {
      for (const v of vs) {
        const visivel = !pausadoPeloUsuario && e.isIntersecting && getComputedStyle(v).display !== "none";
        if (visivel) v.play().then(() => dispara("video-hero", `top ${Math.round(e.boundingClientRect.top)} bottom ${Math.round(e.boundingClientRect.bottom)} innerHeight ${innerHeight}`), () => {});
        else v.pause();
      }
    }).observe(hero);
  }

  // ---------- Etiqueta do total vira quando a escolha muda ----------
  const resumo = document.querySelector("[data-resumo]");
  if (resumo) {
    let antes = resumo.textContent;
    new MutationObserver(() => {
      if (resumo.textContent === antes) return;
      antes = resumo.textContent;
      const etiqueta = resumo.querySelector("strong");
      if (!etiqueta) return;
      etiqueta.classList.remove("vira"); void etiqueta.offsetWidth; etiqueta.classList.add("vira");
    }).observe(resumo, { childList: true, subtree: true, characterData: true });
  }

  // ---------- Hashi na mesa: um par por pessoa; criança ganha hashi menor ----------
  // Física: cada par cai de ~40 px de altura (z), quica com perda e assenta; altura vira escala e sombra.
  function mesaDeHashi() {
    const tampo = document.querySelector("[data-tampo]"), form = document.querySelector("[data-mesa]");
    if (!tampo || !form) return;
    registra("hashi");
    const MAX = 12, LARG = { adulto: 70, c69: 56, c05: 46 };
    const pares = []; // { tipo, el, z, vz, ang, va, parado }
    let visto = false, pendente = null, raf = 0, ultimo = 0;
    const assento = (k, n) => { // k-ésimo lugar de n: fileira de baixo e de cima, frente a frente
      const cols = Math.max(1, Math.ceil(n / 2)), col = Math.floor(k / 2), baixo = k % 2 === 0;
      return { x: (col + .5) / cols * 100, y: baixo ? 70 : 30, frente: !baixo };
    };
    const desenha = (p) => {
      const z = Math.max(0, p.z), sx = 1 + z * .006;
      p.el.style.transform = `translate(-50%, -50%) rotate(${(p.ang + (p.frente ? 180 : 0)).toFixed(2)}deg) scale(${sx.toFixed(3)})`;
      p.el.style.filter = `drop-shadow(${(1 + z * .15).toFixed(1)}px ${(2 + z * .3).toFixed(1)}px ${(1.5 + z * .25).toFixed(1)}px rgb(0 0 0 / ${Math.max(.18, .6 - z * .008).toFixed(2)}))`;
    };
    const passo = (ts) => {
      const dt = Math.min(.033, (ts - (ultimo || ts)) / 1000 || 1 / 60); ultimo = ts;
      let vivo = false;
      for (const p of pares) {
        if (p.parado) continue;
        p.vz -= 1700 * dt; p.z += p.vz * dt; p.ang += p.va * dt;
        if (p.z <= 0) { // bateu na mesa: perde energia, o giro morre no atrito
          p.z = 0; p.vz = -p.vz * .32; p.va *= .35;
          if (p.vz < 60) { p.vz = 0; p.va = 0; p.parado = true; }
        }
        desenha(p); vivo = vivo || !p.parado;
      }
      raf = vivo ? requestAnimationFrame(passo) : 0;
      if (!vivo) ultimo = 0;
      if (DEBUG) for (const p of pares) console.assert(p.z >= 0, "hashi abaixo da mesa");
    };
    const anda = () => { if (!raf) raf = requestAnimationFrame(passo); };
    // poucos lugares: tudo maior e a mesa mais perto (zoom); com mais gente diminui até caber na coluna sem encostar no vizinho
    const ESC_MAX = 2.2, ALTURA_LUGAR = 27; // altura de prato + hashi de adulto na escala 1, em px
    const posiciona = () => {
      const cols = Math.max(1, Math.ceil(pares.length / 2));
      const escala = Math.min(ESC_MAX, tampo.clientWidth / cols * .82 / LARG.adulto, tampo.clientHeight / 2 * .8 / ALTURA_LUGAR);
      tampo.style.setProperty("--zoom", Math.max(1, 1 + (escala - 1) * .35).toFixed(3));
      pares.forEach((p, k) => {
        const s = assento(k, pares.length);
        p.frente = s.frente;
        p.el.style.left = `${s.x}%`; p.el.style.top = `${s.y}%`;
        p.el.style.setProperty("--hashi", `${(LARG[p.tipo] * escala).toFixed(1)}px`);
        p.el.style.setProperty("--prato", `${(LARG.adulto * .45 * escala).toFixed(1)}px`); // prato igual para todos (~12 cm para hashi de ~23 cm)
        desenha(p);
      });
    };
    addEventListener("resize", posiciona);
    const aplica = ({ adultos, c69, c05 }) => {
      const quer = [...Array(adultos).fill("adulto"), ...Array(c69).fill("c69"), ...Array(c05).fill("c05")];
      const vis = quer.slice(0, MAX);
      // tira de trás para frente o que sobra de cada tipo; acrescenta o que falta
      for (const tipo of ["adulto", "c69", "c05"]) {
        const tem = pares.filter((p) => p.tipo === tipo), precisa = vis.filter((t) => t === tipo).length;
        for (const p of tem.slice(precisa)) {
          pares.splice(pares.indexOf(p), 1);
          p.el.animate([{ opacity: 1 }, { opacity: 0, transform: p.el.style.transform + " translateY(-14px) scale(1.12)" }], { duration: reduz ? 0 : 220, easing: "ease-in" }).onfinish = () => p.el.remove();
        }
        for (let i = tem.length; i < precisa; i++) {
          // um lugar por pessoa: prato de shoyu dividido em cima, hashi embaixo
          const el = document.createElement("span"); el.className = "lugar"; el.style.transition = "none"; // nasce no lugar, não desliza do canto
          el.innerHTML = '<img class="lugar__prato" src="assets/img/prato-shoyu-ret2.webp" alt=""><img class="lugar__hashi" src="assets/img/hashi.webp" alt="">';
          tampo.appendChild(el);
          const cai = !reduz;
          pares.push({ tipo, el, z: cai ? 58 + Math.random() * 12 : 0, vz: 0, ang: (Math.random() - .5) * (cai ? 14 : 4), va: (Math.random() - .5) * 30, parado: !cai });
        }
      }
      pares.sort((a, b) => ["adulto", "c69", "c05"].indexOf(a.tipo) - ["adulto", "c69", "c05"].indexOf(b.tipo));
      posiciona();
      requestAnimationFrame(() => pares.forEach((p) => { p.el.style.transition = ""; }));
      let mais = tampo.querySelector(".mesa__mais");
      if (quer.length > MAX) { if (!mais) { mais = document.createElement("span"); mais.className = "mesa__mais"; tampo.appendChild(mais); } mais.textContent = `+${quer.length - MAX}`; }
      else if (mais) mais.remove();
      anda();
    };
    const lerForm = () => ({ adultos: Math.max(1, Number(form.elements.adultos.value) || 0), c69: Math.max(0, Number(form.elements.c69.value) || 0), c05: Math.max(0, Number(form.elements.c05.value) || 0) });
    form.addEventListener("pessoas", (e) => { if (visto) aplica(e.detail); else pendente = e.detail; });
    // os pares da mesa inicial só caem quando o tampo está 90% na tela
    const io = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio < .9) return;
      io.disconnect(); visto = true;
      const r = tampo.getBoundingClientRect();
      dispara("hashi", `top ${Math.round(r.top)} bottom ${Math.round(r.bottom)} innerHeight ${innerHeight}`);
      aplica(pendente || lerForm());
    }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
    io.observe(tampo);
  }

  // ---------- Reflexo do laminado: o card do prato tocado recebe a luz uma vez ----------
  // no computador (mouse), de vez em quando um prato visível reflete sozinho, como a luz do salão batendo no plástico
  function laminado() {
    if (reduz) return;
    const brilha = (card) => {
      card.classList.remove("brilho"); void card.offsetWidth; card.classList.add("brilho");
      card.addEventListener("animationend", () => card.classList.remove("brilho"), { once: true });
    };
    document.addEventListener("pointerdown", (e) => {
      const card = e.target.closest(".card2");
      if (card) brilha(card);
    });
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const visiveis = new Set();
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting ? visiveis.add(e.target) : visiveis.delete(e.target)), { threshold: .6 });
    document.querySelectorAll(".card2").forEach((c) => io.observe(c));
    let anterior = null;
    const agenda = () => setTimeout(() => {
      const lista = [...visiveis].filter((c) => c !== anterior && !c.hidden && c.offsetParent);
      if (!document.hidden && lista.length) {
        anterior = lista[Math.floor(Math.random() * lista.length)];
        brilha(anterior);
        if (DEBUG) console.log("[laminado] reflexo automático", anterior.querySelector("h3,h4,strong")?.textContent);
      }
      agenda();
    }, 4500 + Math.random() * 4000); // 4,5 a 8,5 s entre reflexos
    agenda();
  }

  videoDoHero();
  mesaDeHashi();
  laminado();
})();
