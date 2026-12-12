// Analytics sem cookies (GoatCounter). GC = código do site em goatcounter.com (o "MEUCODIGO" de MEUCODIGO.goatcounter.com).
// Vazio: nada é contado e o painel mostra números de exemplo. O painel (painel/) lê GC daqui.
// Adaptado de yakisoba-lucky/assets/analytics.js.
const GC = "";

// Cliques que viram evento no GoatCounter; o painel consulta exatamente estes nomes.
const RESERVA = /^(tel:|https:\/\/wa\.me\/)/; // a barra fixa só reserva depois que a pessoa mexe na mesa (antes ela leva até #mesa)
const EVENTOS = [
  [(a) => a.matches("[data-reservar]"), "reserva-mesa"],
  [(a) => a.matches("[data-barra]") && RESERVA.test(a.href), "reserva-barra"],
  [(a) => /^tel:/.test(a.href), "ligar"],
  [(a) => /ifood\.com\.br/.test(a.href), "app-ifood"],
  [(a) => /google\.com\/maps\/dir/.test(a.href), "rota"],
  [(a) => /google\.com\/maps/.test(a.href), "avaliacoes-google"],
  [(a) => /sushiishii360/.test(a.href), "tour-360"],
  [(a) => /instagram\.com/.test(a.href), "instagram"],
  [(a) => /facebook\.com/.test(a.href), "facebook"],
];

// Mesa montada no momento da reserva: rodízio + turno e o tamanho da mesa (faixas), para o painel
function mesa() {
  const f = document.querySelector("#mesa form") || document;
  const v = (n) => f.querySelector(`[name="${n}"]:checked`)?.value;
  const num = (n) => Number(f.querySelector(`[name="${n}"]`)?.value) || 0;
  const p = num("adultos") + num("c69") + num("c05");
  const faixa = p <= 2 ? "1a2" : p <= 4 ? "3a4" : p <= 6 ? "5a6" : "7mais";
  return [`mesa-${v("tipo")}-${v("turno")}`, `pessoas-${faixa}`];
}

if (GC && !/\/painel\//.test(location.pathname)) {
  const s = document.createElement("script");
  s.async = true; s.src = "https://gc.zgo.at/count.js"; s.dataset.goatcounter = `https://${GC}.goatcounter.com/count`;
  document.head.append(s);
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]"); if (!a) return;
    const hit = EVENTOS.find(([teste]) => teste(a)); if (!hit) return;
    const nome = hit[1];
    const extras = nome.startsWith("reserva-") ? ["reserva", ...mesa()] : []; // total por semana e a mesa montada
    for (const n of [nome, ...extras]) window.goatcounter?.count?.({ path: n, title: n, event: true }); // count.js ainda não carregou: o clique se perde (raro)
  }, { capture: true });
}
