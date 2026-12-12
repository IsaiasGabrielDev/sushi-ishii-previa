// Sushi Ishii — preço de hoje, monte a sua mesa e barra fixa.
(() => {
  "use strict";

  // Panfleto da casa (a confirmar se está atual). Valores em centavos.
  const TRAD_ALMOCO_SEMANA = 9990;  // seg. a sex.
  const TRAD_JANTAR_SEMANA = 12790; // seg. a qui.
  const FIM_DE_SEMANA = 14590;      // jantar sex. a dom. e almoço sáb. e dom.
  const ESPECIAL = 14590;           // todos os dias
  const WHATSAPP = "";              // a confirmar com a casa; vazio = botão liga para o fixo
  const TELEFONE = "+551122731760";

  const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

  // dia: 0 = domingo … 6 = sábado (Date.getDay). Feriado não é detectado: o texto avisa.
  function precoPorPessoa(tipo, dia, turno) {
    if (tipo === "especial") return ESPECIAL;
    const fimDeSemana = dia === 0 || dia === 6;
    if (turno === "almoco") return fimDeSemana ? FIM_DE_SEMANA : TRAD_ALMOCO_SEMANA;
    return dia >= 1 && dia <= 4 ? TRAD_JANTAR_SEMANA : FIM_DE_SEMANA;
  }

  // Crianças de 6 a 9 pagam metade; até 5 não pagam.
  function total(tipo, dia, turno, adultos, c69) {
    const p = precoPorPessoa(tipo, dia, turno);
    return adultos * p + Math.round(c69 * p / 2);
  }

  // Turno em destaque na faixa "hoje": o almoço da semana vai até as 15h; depois disso o próximo serviço é o jantar (19h)
  const turnoDestaque = (hora) => (hora < 15 ? "almoco" : "jantar");

  const reais = (c) => (c / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // "R$ 145,<sup>90</sup>" como no panfleto
  const precoHtml = (c) => { const [i, d] = reais(c).split(","); return `R$ ${i},<sup>${d}</sup>`; };

  if (new URLSearchParams(location.search).has("debug")) {
    const casos = [
      [["tradicional", 1, "almoco"], 9990], [["tradicional", 5, "almoco"], 9990], [["tradicional", 6, "almoco"], 14590],
      [["tradicional", 0, "almoco"], 14590], [["tradicional", 4, "jantar"], 12790], [["tradicional", 5, "jantar"], 14590],
      [["tradicional", 0, "jantar"], 14590], [["especial", 2, "almoco"], 14590],
    ];
    for (const [args, esperado] of casos) console.assert(precoPorPessoa(...args) === esperado, "preço", args, esperado);
    console.assert(total("tradicional", 5, "jantar", 2, 1) === 36475, "total sexta jantar 2+1 = 364,75");
    console.assert(total("tradicional", 1, "almoco", 1, 1) === 14985, "meia de 99,90 arredonda para 49,95");
    console.assert(precoHtml(14590) === "R$ 145,<sup>90</sup>", "formato do preço");
    console.assert(turnoDestaque(12) === "almoco" && turnoDestaque(14) === "almoco" && turnoDestaque(15) === "jantar" && turnoDestaque(22) === "jantar", "turno em destaque");
    console.info("[debug] asserts de preço rodaram");
  }

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const agora = new Date();
  const hoje = agora.getDay();

  // Faixa "preço de hoje" + amanhã (valor de agora e o próximo)
  const rotulo = $("[data-hoje-rotulo]");
  if (rotulo) {
    const hj = precoPorPessoa("tradicional", hoje, "jantar"), ha = precoPorPessoa("tradicional", hoje, "almoco");
    const linhaOutro = $("[data-hoje-almoco]");
    if (ha === hj) {
      rotulo.textContent = `Hoje, ${DIAS[hoje]}: almoço e jantar`;
      $("[data-hoje-jantar]").innerHTML = precoHtml(hj);
      linhaOutro.hidden = true;
    } else if (turnoDestaque(agora.getHours()) === "almoco") {
      rotulo.textContent = `Hoje, ${DIAS[hoje]}, almoço`;
      $("[data-hoje-jantar]").innerHTML = precoHtml(ha);
      linhaOutro.innerHTML = `Jantar ${precoHtml(hj)}`;
    } else {
      rotulo.textContent = `Hoje, ${DIAS[hoje]}, jantar`;
      $("[data-hoje-jantar]").innerHTML = precoHtml(hj);
      linhaOutro.innerHTML = `Almoço ${precoHtml(ha)}`;
    }
    // Verso da etiqueta: amanhã, no mesmo turno destacado hoje (compara igual com igual)
    const am = (hoje + 1) % 7;
    const a = precoPorPessoa("tradicional", am, "almoco"), j = precoPorPessoa("tradicional", am, "jantar");
    const turno = turnoDestaque(agora.getHours());
    if (a === j) {
      $("[data-amanha-rotulo]").textContent = `Amanhã, ${DIAS[am]}: almoço e jantar`;
      $("[data-amanha-preco]").innerHTML = precoHtml(a);
      $("[data-amanha-outro]").hidden = true;
    } else {
      $("[data-amanha-rotulo]").textContent = `Amanhã, ${DIAS[am]}, ${turno === "almoco" ? "almoço" : "jantar"}`;
      $("[data-amanha-preco]").innerHTML = precoHtml(turno === "almoco" ? a : j);
      $("[data-amanha-outro]").innerHTML = turno === "almoco" ? `Jantar ${precoHtml(j)}` : `Almoço ${precoHtml(a)}`;
    }
    // A etiqueta vira com o dedo: frente = hoje, verso = amanhã
    const etiqueta = $("[data-etiqueta]"), dica = $("[data-amanha]");
    const faces = [$("[data-face-hoje]"), $("[data-face-amanha]")];
    const vira = (paraAmanha) => {
      etiqueta.setAttribute("aria-pressed", String(paraAmanha));
      faces[0].setAttribute("aria-hidden", String(paraAmanha));
      faces[1].setAttribute("aria-hidden", String(!paraAmanha));
      etiqueta.setAttribute("aria-label", paraAmanha ? "Preço de amanhã; ative para voltar a hoje" : "Preço de hoje; ative para ver o de amanhã");
      const verbo = matchMedia("(hover: hover) and (pointer: fine)").matches ? "Clique" : "Toque";
      dica.textContent = paraAmanha ? `${verbo} na etiqueta para voltar a hoje` : `${verbo} na etiqueta para ver ${DIAS[am]}`;
    };
    etiqueta.addEventListener("click", () => vira(etiqueta.getAttribute("aria-pressed") !== "true"));
    vira(false);
  }

  // Barras das avaliações
  const barras = $$(".barra");
  const soma = barras.reduce((s, b) => s + Number(b.dataset.n), 0);
  barras.forEach((b) => b.style.setProperty("--p", `${(Number(b.dataset.n) / soma * 100).toFixed(1)}%`));

  // Monte a sua mesa
  const form = $("[data-mesa]");
  const barra = $("[data-barra]");
  let mexeu = false;
  if (form) {
    const sel = $("[data-dias]", form);
    for (let i = 0; i < 7; i++) {
      const d = new Date(agora); d.setDate(agora.getDate() + i);
      const nome = i === 0 ? `Hoje (${DIAS[d.getDay()]})` : i === 1 ? `Amanhã (${DIAS[d.getDay()]})` : `${DIAS[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}`;
      sel.add(new Option(nome.charAt(0).toUpperCase() + nome.slice(1), String(d.getDay())));
    }
    // escreve = false enquanto a pessoa digita (reescrever a cada tecla transformava "4" em "14")
    const num = (id, min, escreve) => {
      const el = form.elements[id];
      const v = Math.max(min, Math.min(Number(el.max), Math.round(Number(el.value) || 0)));
      if (escreve) el.value = v;
      $$(`[data-alvo="${id}"]`, form).forEach((b) => b.setAttribute("aria-disabled", String(Number(b.dataset.passo) < 0 ? v <= min : v >= Number(el.max))));
      return v;
    };
    const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
    const resumo = $("[data-resumo]", form);
    const reservar = $("[data-reservar]", form);

    const atualiza = (escreve = true) => {
      const adultos = num("adultos", 1, escreve), c69 = num("c69", 0, escreve), c05 = num("c05", 0, escreve);
      const tipo = form.elements.tipo.value, turno = form.elements.turno.value;
      const dia = Number(sel.value);
      const pessoas = adultos + c69 + c05;
      const t = total(tipo, dia, turno, adultos, c69);
      const nomeDia = sel.selectedIndex === 0 ? "hoje" : sel.selectedIndex === 1 ? "amanhã" : DIAS[dia];
      resumo.innerHTML = `${pessoas} ${pessoas === 1 ? "pessoa" : "pessoas"}, rodízio ${tipo}, ${nomeDia}, ${turno === "almoco" ? "almoço" : "jantar"}: <strong>${precoHtml(t)}</strong>`;
      const msg = `Olá! Quero reservar uma mesa no Sushi Ishii para ${nomeDia}, ${turno === "almoco" ? "almoço" : "jantar"}: ${plural(adultos, "adulto", "adultos")}, ${plural(c69, "criança", "crianças")} de 6 a 9 e ${plural(c05, "criança", "crianças")} até 5 anos, rodízio ${tipo}. Pode ser?`;
      if (WHATSAPP) {
        reservar.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
        reservar.textContent = "Reservar pelo WhatsApp";
      } else {
        reservar.href = `tel:${TELEFONE}`;
      }
      form.dispatchEvent(new CustomEvent("pessoas", { detail: { adultos, c69, c05 } }));
      if (mexeu && barra) { barra.textContent = `Reservar · ${pessoas} ${pessoas === 1 ? "pessoa" : "pessoas"} · R$ ${reais(t)}`; barra.href = reservar.href; }
    };

    form.addEventListener("click", (e) => {
      const b = e.target.closest("[data-passo]");
      if (!b) return;
      const el = form.elements[b.dataset.alvo];
      el.value = Number(el.value) + Number(b.dataset.passo);
      mexeu = true; atualiza();
    });
    form.addEventListener("input", () => { mexeu = true; atualiza(false); });
    form.addEventListener("change", () => { mexeu = true; atualiza(); });
    form.addEventListener("submit", (e) => e.preventDefault());
    atualiza();
  }

  // Barra fixa: aparece depois que o hero sai da tela, some sobre a própria seção da mesa
  if (barra && "IntersectionObserver" in window) {
    let heroFora = false, mesaVisivel = false;
    const aplica = () => barra.classList.toggle("is-visivel", heroFora && !mesaVisivel);
    new IntersectionObserver(([e]) => { heroFora = !e.isIntersecting; aplica(); }).observe($(".hero"));
    new IntersectionObserver(([e]) => { mesaVisivel = e.isIntersecting; aplica(); }, { threshold: 0.25 }).observe($("#mesa"));
  }
})();
