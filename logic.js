// =========================================================
// Lara Bolos — lógica do cardápio
// Telas: início, bolo pronto (data), monte o seu (4 etapas), pedido.
// A navegação usa o "#" do endereço, assim o botão Voltar do
// celular funciona como a pessoa espera.
// =========================================================

const TELEFONE = "5519981409015";
const CHAVE_PEDIDO = "laraBolosPedido";
const CHAVE_CLIENTE = "laraBolosCliente";

// Site no Netlify: é lá que roda a função que manda a senha para a Lara
// e a página de confirmação. Assim funciona mesmo se o cardápio for
// aberto pelo GitHub Pages.
const SITE_NETLIFY = "https://menudebolos.netlify.app";

// Horário limite para pedir entrega no mesmo dia.
// Depois desta hora (horário de Brasília), o dia de hoje fica
// bloqueado e só dá para escolher a partir de amanhã.
const HORA_LIMITE = 19; // 19 = 19h00
const FUSO = "America/Sao_Paulo";

// ------------------------
// DADOS DO CARDÁPIO
// ------------------------
const PRONTOS = {
  frutas: {
    nome: "Bolo de Frutas",
    serve: "Serve 25 pessoas",
    foto: "imgs/frutas.webp",
    desc: "Morango, uva e pêssego com maçã do amor, frutas caramelizadas e arabesco de caramelo."
  },
  bento: {
    nome: "Bento Cake",
    serve: "Bolinho individual",
    foto: "imgs/bento.webp",
    desc: "Bolinho surpresa com 2 recheios, chantilly e papel de arroz personalizado."
  },
  pacoca: {
    nome: "Bolo Paçoca",
    serve: "Serve 20 pessoas",
    foto: "imgs/pacoca.webp",
    desc: "Creme de paçoca e mousse de doce de leite, com farofa e amendoim crocante."
  }
};

const FORMATOS = {
  Redondo: {
    foto: "imgs/bolo-redondo.webp",
    tamanhos: [
      ["10", "20 cm"], ["20", "24 cm"], ["25", "27 cm"], ["40", "30 cm"], ["50", "34 cm"]
    ]
  },
  Retangular: {
    foto: "imgs/bolo-retangular.webp",
    tamanhos: [
      ["25", "27 x 18 cm"], ["30", "30 x 20 cm"], ["40", "34 x 22 cm"],
      ["50", "37 x 25 cm"], ["70", "37 x 31 cm"], ["110", "37 x 50 cm"]
    ]
  }
};

const MASSAS = ["Baunilha", "Cacau", "Red Velvet", "Naked Cake"];

const RECHEIOS = [
  "Beijinho", "Brigadeiro Gourmet", "Chocolate Branco", "Creme Belga",
  "Creme de Abacaxi", "Brigadeiro Meio Amargo", "Creme de Frutas", "Ganache",
  "La Creme de Baunilha", "La Creme de Chocolate", "Moça Cremosa", "Morangurte",
  "Mousse de Chocolate", "Mousse de Doce de Leite", "Mousse de Limão",
  "Mousse de Maracujá", "Ninho", "Nutella", "Paçoca", "Pistache", "Prestígio",
  "Quatro Leites", "Sensação", "Trufado"
];

const COBERTURAS = ["Chantilly", "Brigadeiro tradicional", "Ganache"];

const ADICIONAIS = [
  "Nozes", "Ameixa", "Morango", "Coco", "Pistache", "Cereja",
  "Raspas de chocolate branco", "Raspas de chocolate ao leite"
];

const DECORACOES = [
  { nome: "Sem decoração", desc: "Só a cobertura" },
  { nome: "Papel de arroz", desc: "Com a foto que você mandar" },
  { nome: "Topper simples", desc: "Plaquinha com nome ou idade" },
  { nome: "Topper elaborado", desc: "Tema completo da festa" },
  { nome: "Inspiração", desc: "Você manda uma foto de referência" }
];

const TITULOS_ETAPA = {
  1: "Formato e tamanho",
  2: "Sabor do bolo",
  3: "Cobertura e enfeite",
  4: "Data e envio"
};

// ------------------------
// ESTADO
// ------------------------
let pedido = carregarPedido();
let montagem = novaMontagem("Redondo");
let editando = null;       // índice do item do pedido que está sendo mudado
let prontoAtual = null;    // chave do bolo pronto escolhido
let confirmandoRemocao = null;

function novaMontagem(formato) {
  return {
    etapa: 1,
    formato,
    tamanho: null,       // { fatias, medida }
    massa: "",
    recheios: [],
    cobertura: "",
    adicionais: [],
    decoracao: "",
    data: ""
  };
}

// ------------------------
// GUARDAR O PEDIDO NO CELULAR
// (se a pessoa fechar a página, o pedido continua lá)
// ------------------------
function carregarPedido() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_PEDIDO) || "[]");
    return Array.isArray(salvo) ? salvo : [];
  } catch (e) {
    return [];
  }
}

function salvarPedido() {
  try {
    localStorage.setItem(CHAVE_PEDIDO, JSON.stringify(pedido));
  } catch (e) {
    // sem armazenamento: o pedido fica só nesta visita
  }
}

// ------------------------
// AJUDANTES
// ------------------------
const $ = (id) => document.getElementById(id);

function criar(tag, attrs = {}, filhos = []) {
  const el = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v);
  });
  filhos.forEach((f) => el.append(f));
  return el;
}

// Data e hora de agora no horário de Brasília,
// não importa o fuso que está no celular da pessoa.
function agoraBrasilia() {
  const partes = {};
  new Intl.DateTimeFormat("en-US", {
    timeZone: FUSO, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit"
  }).formatToParts(new Date()).forEach((p) => { partes[p.type] = p.value; });
  return { ano: Number(partes.year), mes: Number(partes.month), dia: Number(partes.day), hora: Number(partes.hour) % 24 };
}

function paraISO(ano, mes, dia) {
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  return d.toISOString().slice(0, 10);
}

function hojeEncerrado() {
  return agoraBrasilia().hora >= HORA_LIMITE;
}

// Primeiro dia que ainda aceita pedido.
function primeiroDiaISO() {
  const a = agoraBrasilia();
  return paraISO(a.ano, a.mes, a.dia + (a.hora >= HORA_LIMITE ? 1 : 0));
}

// Texto que aparece embaixo do campo de data.
function textoHorarioLimite() {
  return hojeEncerrado()
    ? `Pedidos para hoje encerrados às ${HORA_LIMITE}h. Escolha a partir de amanhã.`
    : `Para entregar hoje, faça o pedido até as ${HORA_LIMITE}h.`;
}

// Diz o que está errado com a data, ou "" se está tudo certo.
function problemaData(iso) {
  if (!iso) return "Escolha o dia da entrega";
  if (iso >= primeiroDiaISO()) return "";
  const a = agoraBrasilia();
  const hoje = paraISO(a.ano, a.mes, a.dia);
  if (iso === hoje) return `Pedidos para hoje encerrados às ${HORA_LIMITE}h. Escolha a partir de amanhã`;
  return "Esse dia já passou. Escolha outro dia";
}

function prepararCampoData(idCampo, idDica) {
  $(idCampo).min = primeiroDiaISO();
  $(idDica).textContent = textoHorarioLimite();
}

function formatarData(iso) {
  if (!iso) return "";
  const [ano, mes, dia] = iso.split("-");
  const d = new Date(Number(ano), Number(mes) - 1, Number(dia));
  const semana = d.toLocaleDateString("pt-BR", { weekday: "short" });
  return `${semana} ${dia}/${mes}/${ano}`;
}

let toastTimer = null;
function avisar(texto) {
  const t = $("toast");
  t.textContent = texto;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
}

function linkWhatsApp(texto) {
  return `https://wa.me/${TELEFONE}?text=${encodeURIComponent(texto)}`;
}

// ------------------------
// NAVEGAÇÃO ENTRE TELAS
// ------------------------
function irPara(tela) {
  if (location.hash === "#" + tela) mostrarTela();
  else location.hash = tela;
}

function mostrarTela() {
  let tela = location.hash.replace("#", "") || "inicio";
  if (tela === "pronto" && !prontoAtual) tela = "inicio";
  if (!["inicio", "pronto", "montar", "pedido"].includes(tela)) tela = "inicio";

  document.querySelectorAll(".tela").forEach((s) => {
    s.hidden = s.dataset.tela !== tela;
  });

  if (tela === "montar") desenharMontagem();
  if (tela === "pedido") desenharPedido();
  if (tela === "pronto") desenharPronto();

  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", mostrarTela);

// ------------------------
// INÍCIO
// ------------------------
document.querySelectorAll("[data-pronto]").forEach((btn) => {
  btn.addEventListener("click", () => {
    prontoAtual = btn.dataset.pronto;
    editando = null;
    $("prontoData").value = "";
    irPara("pronto");
  });
});

document.querySelectorAll("[data-montar]").forEach((btn) => {
  btn.addEventListener("click", () => {
    montagem = novaMontagem(btn.dataset.montar);
    editando = null;
    irPara("montar");
  });
});

$("linkConversar").href = linkWhatsApp("Olá, Lara! Quero tirar uma dúvida sobre um bolo.");

// ------------------------
// BOLO PRONTO
// ------------------------
function desenharPronto() {
  const bolo = PRONTOS[prontoAtual];
  $("prontoFoto").src = bolo.foto;
  $("prontoFoto").alt = bolo.nome;
  $("prontoNome").textContent = bolo.nome;
  $("prontoDesc").textContent = `${bolo.serve}. ${bolo.desc}`;
  prepararCampoData("prontoData", "prontoDica");
  $("prontoAviso").hidden = true;
  $("prontoConfirmar").textContent = editando !== null ? "Salvar mudança" : "Colocar no pedido";
}

$("prontoConfirmar").addEventListener("click", () => {
  const data = $("prontoData").value;
  const problema = problemaData(data);
  if (problema) {
    $("prontoAviso").textContent = problema + ".";
    $("prontoAviso").hidden = false;
    $("prontoData").focus();
    return;
  }
  const item = { tipo: "pronto", chave: prontoAtual, data };
  guardarItem(item);
});

function guardarItem(item) {
  if (editando !== null && pedido[editando]) {
    pedido[editando] = item;
    avisar("Mudança salva no pedido.");
  } else {
    pedido.push(item);
    avisar("Bolo colocado no pedido.");
  }
  editando = null;
  salvarPedido();
  atualizarContador();
  irPara("pedido");
}

// ------------------------
// MONTE O SEU
// ------------------------
function opcaoUnica(texto, marcado, aoEscolher, extra = {}) {
  const filhos = [criar("span", { class: "bolinha", "aria-hidden": "true" })];
  if (extra.desc) {
    filhos.push(criar("span", { class: "opcao-texto" }, [
      criar("span", { text: texto }),
      criar("span", { class: "opcao-desc", text: extra.desc })
    ]));
  } else {
    filhos.push(criar("span", { class: "opcao-texto", text: texto }));
  }
  if (extra.lado) filhos.push(criar("span", { class: "opcao-lado", text: extra.lado }));

  return criar("button", {
    type: "button",
    class: "opcao",
    role: "radio",
    "aria-checked": String(marcado),
    onclick: aoEscolher
  }, filhos);
}

function chip(texto, marcado, aoTocar) {
  return criar("button", {
    type: "button",
    class: "chip",
    "aria-pressed": String(marcado),
    text: texto,
    onclick: aoTocar
  });
}

function preencher(id, elementos) {
  const caixa = $(id);
  caixa.replaceChildren(...elementos);
}

function oQueFalta() {
  const m = montagem;
  if (m.etapa === 1 && !m.tamanho) return "Escolha para quantas pessoas";
  if (m.etapa === 2 && !m.massa) return "Escolha a massa";
  if (m.etapa === 2 && m.recheios.length === 0) return "Escolha pelo menos 1 recheio";
  if (m.etapa === 3 && !m.cobertura) return "Escolha a cobertura";
  if (m.etapa === 3 && !m.decoracao) return "Escolha a decoração";
  if (m.etapa === 4) return problemaData(m.data);
  return "";
}

function textoTamanho(m) {
  return m.tamanho ? `${m.formato}, serve ${m.tamanho.fatias} pessoas (${m.tamanho.medida})` : "";
}

function desenharMontagem() {
  const m = montagem;

  // progresso
  $("etapaTexto").textContent = `Etapa ${m.etapa} de 4`;
  $("etapaTitulo").textContent = TITULOS_ETAPA[m.etapa];
  document.querySelectorAll(".barras span").forEach((b, i) => {
    b.classList.toggle("feita", i < m.etapa);
  });
  document.querySelectorAll(".etapa").forEach((e) => {
    e.hidden = Number(e.dataset.etapa) !== m.etapa;
  });

  // etapa 1
  preencher("opcoesFormato", Object.keys(FORMATOS).map((f) =>
    criar("button", {
      type: "button",
      class: "opcao-foto",
      role: "radio",
      "aria-checked": String(m.formato === f),
      onclick: () => {
        if (m.formato !== f) { m.formato = f; m.tamanho = null; }
        desenharMontagem();
      }
    }, [
      criar("img", { src: FORMATOS[f].foto, alt: "" }),
      criar("span", { text: f })
    ])
  ));

  preencher("opcoesTamanho", FORMATOS[m.formato].tamanhos.map(([fatias, medida]) =>
    opcaoUnica(`Serve ${fatias} pessoas`,
      !!m.tamanho && m.tamanho.fatias === fatias && m.tamanho.medida === medida,
      () => { m.tamanho = { fatias, medida }; desenharMontagem(); },
      { lado: medida })
  ));

  // etapa 2
  preencher("opcoesMassa", MASSAS.map((nome) =>
    opcaoUnica(nome, m.massa === nome, () => { m.massa = nome; desenharMontagem(); })
  ));

  preencher("opcoesRecheio", RECHEIOS.map((nome) => {
    const marcado = m.recheios.includes(nome);
    return chip(nome, marcado, () => {
      if (marcado) {
        m.recheios = m.recheios.filter((r) => r !== nome);
      } else if (m.recheios.length < 2) {
        m.recheios.push(nome);
      } else {
        avisar("Você já escolheu 2 recheios. Toque em um deles para tirar.");
        return;
      }
      desenharMontagem();
    });
  }));
  $("contadorRecheio").textContent = `${m.recheios.length} de 2`;
  $("avisoRecheio").hidden = m.recheios.length < 2;

  // etapa 3
  preencher("opcoesCobertura", COBERTURAS.map((nome) =>
    opcaoUnica(nome, m.cobertura === nome, () => { m.cobertura = nome; desenharMontagem(); })
  ));

  preencher("opcoesAdicional", ADICIONAIS.map((nome) => {
    const marcado = m.adicionais.includes(nome);
    return chip(nome, marcado, () => {
      m.adicionais = marcado ? m.adicionais.filter((a) => a !== nome) : m.adicionais.concat(nome);
      desenharMontagem();
    });
  }));

  preencher("opcoesDecoracao", DECORACOES.map((d) =>
    opcaoUnica(d.nome, m.decoracao === d.nome, () => { m.decoracao = d.nome; desenharMontagem(); }, { desc: d.desc })
  ));

  // etapa 4
  prepararCampoData("montarData", "montarDica");
  $("montarData").value = m.data;
  preencher("resumoMontar", linhasResumo(m).map(linhaResumo));

  // barra de baixo
  const falta = oQueFalta();
  $("faltaTexto").textContent = falta;
  $("btnVoltarEtapa").hidden = m.etapa === 1;
  const avancar = $("btnAvancar");
  avancar.classList.toggle("bloqueado", !!falta);
  avancar.setAttribute("aria-disabled", String(!!falta));
  avancar.textContent = m.etapa === 4
    ? (editando !== null ? "Salvar mudança" : "Colocar no pedido")
    : "Continuar";
}

function linhasResumo(m) {
  return [
    ["Tamanho", textoTamanho(m)],
    ["Massa", m.massa],
    ["Recheio", m.recheios.join(" e ")],
    ["Cobertura", m.cobertura],
    ["A mais", m.adicionais.length ? m.adicionais.join(", ") : "Nada"],
    ["Decoração", m.decoracao]
  ];
}

function linhaResumo([rotulo, valor]) {
  return criar("div", {}, [
    criar("dt", { text: rotulo }),
    criar("dd", { text: valor || "-" })
  ]);
}

$("montarData").addEventListener("change", (e) => {
  montagem.data = e.target.value;
  const falta = oQueFalta();
  $("faltaTexto").textContent = falta;
  $("btnAvancar").classList.toggle("bloqueado", !!falta);
  $("btnAvancar").setAttribute("aria-disabled", String(!!falta));
});

$("btnVoltarEtapa").addEventListener("click", () => {
  if (montagem.etapa > 1) montagem.etapa -= 1;
  desenharMontagem();
  window.scrollTo(0, 0);
});

$("btnAvancar").addEventListener("click", () => {
  const falta = oQueFalta();
  if (falta) {
    avisar(falta + ".");
    return;
  }
  if (montagem.etapa < 4) {
    montagem.etapa += 1;
    desenharMontagem();
    window.scrollTo(0, 0);
    return;
  }
  const m = montagem;
  guardarItem({
    tipo: "montado",
    formato: m.formato,
    tamanho: m.tamanho,
    massa: m.massa,
    recheios: m.recheios.slice(),
    cobertura: m.cobertura,
    adicionais: m.adicionais.slice(),
    decoracao: m.decoracao,
    data: m.data
  });
  montagem = novaMontagem("Redondo");
});

// ------------------------
// SEU PEDIDO
// ------------------------
function atualizarContador() {
  $("contadorPedido").textContent = `(${pedido.length})`;
  $("btnPedido").classList.toggle("tem-itens", pedido.length > 0);
  $("btnPedido").setAttribute("aria-label",
    pedido.length === 1 ? "Ver meu pedido, 1 bolo" : `Ver meu pedido, ${pedido.length} bolos`);
}

function infoItem(item) {
  if (item.tipo === "pronto") {
    const b = PRONTOS[item.chave] || { nome: "Bolo", serve: "", foto: "", desc: "" };
    return { nome: b.nome, serve: b.serve, foto: b.foto, desc: b.desc, linhas: [] };
  }
  return {
    nome: `Bolo ${item.formato.toLowerCase()} montado`,
    serve: `Serve ${item.tamanho.fatias} pessoas (${item.tamanho.medida})`,
    foto: FORMATOS[item.formato].foto,
    linhas: linhasResumo(item).slice(1)
  };
}

function desenharPedido() {
  const vazio = pedido.length === 0;
  $("pedidoVazio").hidden = !vazio;
  $("pedidoCheio").hidden = vazio;
  if (vazio) return;

  $("pedidoQtd").textContent = pedido.length === 1 ? "1 bolo no seu pedido" : `${pedido.length} bolos no seu pedido`;

  preencher("listaPedido", pedido.map((item, i) => {
    const info = infoItem(item);
    const card = criar("article", { class: "item-pedido" }, [
      criar("div", { class: "item-topo" }, [
        criar("img", { src: info.foto, alt: "" }),
        criar("div", { class: "item-info" }, [
          criar("h2", { text: info.nome }),
          criar("span", { class: "item-serve", text: info.serve }),
          criar("span", { class: "item-data", text: "Entrega: " + formatarData(item.data) })
        ])
      ]),
      problemaData(item.data)
        ? criar("p", { class: "aviso aviso-item", text: problemaData(item.data) + ". Toque em Mudar para trocar o dia." })
        : criar("span"),
      info.desc
        ? criar("p", { class: "item-desc", text: info.desc })
        : criar("dl", { class: "resumo" }, info.linhas.map(linhaResumo))
    ]);

    if (confirmandoRemocao === i) {
      card.append(criar("div", { class: "confirmar-remocao" }, [
        criar("strong", { text: "Tirar este bolo do pedido?" }),
        criar("div", { class: "grade-2" }, [
          criar("button", {
            type: "button", class: "btn btn-contorno-escuro", text: "Não, manter",
            onclick: () => { confirmandoRemocao = null; desenharPedido(); }
          }),
          criar("button", {
            type: "button", class: "btn btn-claro", text: "Sim, tirar",
            onclick: () => {
              pedido.splice(i, 1);
              confirmandoRemocao = null;
              salvarPedido();
              atualizarContador();
              desenharPedido();
              avisar("Bolo tirado do pedido.");
            }
          })
        ])
      ]));
    } else {
      card.append(criar("div", { class: "item-acoes" }, [
        criar("button", {
          type: "button", class: "btn btn-contorno", text: "Mudar",
          onclick: () => mudarItem(i)
        }),
        criar("button", {
          type: "button", class: "btn btn-contorno-escuro", text: "Tirar",
          onclick: () => { confirmandoRemocao = i; desenharPedido(); }
        })
      ]));
    }
    return card;
  }));
}

function mudarItem(i) {
  const item = pedido[i];
  editando = i;
  confirmandoRemocao = null;
  if (item.tipo === "pronto") {
    prontoAtual = item.chave;
    $("prontoData").value = item.data;
    irPara("pronto");
    return;
  }
  montagem = Object.assign(novaMontagem(item.formato), {
    tamanho: item.tamanho,
    massa: item.massa,
    recheios: item.recheios.slice(),
    cobertura: item.cobertura,
    adicionais: item.adicionais.slice(),
    decoracao: item.decoracao,
    data: item.data
  });
  irPara("montar");
}

// Endereço base para a confirmação: o próprio site se já estiver no
// Netlify (inclusive nas prévias), senão o endereço principal do Netlify.
function baseNetlify() {
  return location.hostname.endsWith("netlify.app") ? location.origin : SITE_NETLIFY;
}

// Texto → base64 que pode ir num link (aceita acentos).
function paraLink(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function soDigitos(t) {
  return (t || "").replace(/\D/g, "");
}

// Número do pedido: 5 dígitos, fácil de falar.
function novoNumeroPedido() {
  return String(Math.floor(10000 + Math.random() * 90000));
}

function dadosConfirmacao(numero, nome, fone) {
  return paraLink({
    v: 1,
    n: numero,
    c: nome,
    t: fone,
    b: pedido.map((item) => {
      const info = infoItem(item);
      return { nome: info.nome, serve: info.serve, linhas: info.linhas, data: formatarData(item.data) };
    })
  });
}

function mensagemPedido(numero, nome, linkConfirmar) {
  let msg = `Olá, Lara! Aqui é ${nome}. Quero fazer este pedido:\n\n`;
  msg += `*Pedido nº ${numero}*\n\n`;
  pedido.forEach((item, i) => {
    const info = infoItem(item);
    msg += `*Bolo ${i + 1}: ${info.nome}*\n`;
    if (info.serve) msg += `${info.serve}\n`;
    info.linhas.forEach(([rotulo, valor]) => {
      msg += `${rotulo}: ${valor}\n`;
    });
    msg += `Entrega: ${formatarData(item.data)}\n\n`;
  });
  msg += "Pode me passar o valor?\n\n";
  msg += `Para confirmar o pedido: ${linkConfirmar}`;
  return msg;
}

// Pede para a função do Netlify mandar a senha do pedido para a Lara.
// Se falhar, o pedido sai do mesmo jeito.
function pedirSenhaParaLara(dados) {
  try {
    fetch(baseNetlify() + "/.netlify/functions/senha-pedido", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ acao: "enviar", dados }),
      keepalive: true
    }).catch(() => {});
  } catch (e) {
    // sem internet ou sem função: segue o envio normal
  }
}

function carregarCliente() {
  try {
    const c = JSON.parse(localStorage.getItem(CHAVE_CLIENTE) || "{}");
    $("clienteNome").value = c.nome || "";
    $("clienteFone").value = c.fone || "";
  } catch (e) { /* nada salvo */ }
}

function salvarCliente(nome, fone) {
  try {
    localStorage.setItem(CHAVE_CLIENTE, JSON.stringify({ nome, fone }));
  } catch (e) { /* sem armazenamento */ }
}

$("btnEnviar").addEventListener("click", () => {
  if (!pedido.length) return;
  // a hora pode ter passado das 19h com a página aberta
  desenharPedido();
  if (pedido.some((item) => problemaData(item.data))) {
    avisar("Tem bolo com um dia que não dá mais. Toque em Mudar e escolha outro dia.");
    return;
  }
  const nome = $("clienteNome").value.trim();
  let fone = soDigitos($("clienteFone").value);
  if (!nome) {
    avisar("Escreva seu nome.");
    $("clienteNome").focus();
    return;
  }
  if (fone.length < 10 || fone.length > 13) {
    avisar("Escreva seu WhatsApp com DDD. Exemplo: 19 98888-7777");
    $("clienteFone").focus();
    return;
  }
  salvarCliente(nome, $("clienteFone").value.trim());
  if (fone.length <= 11) fone = "55" + fone;

  const numero = novoNumeroPedido();
  const dados = dadosConfirmacao(numero, nome, fone);
  const link = `${baseNetlify()}/confirmar.html#${dados}`;
  window.open(linkWhatsApp(mensagemPedido(numero, nome, link)), "_blank");
  pedirSenhaParaLara(dados);
});

// ------------------------
// COMEÇAR
// ------------------------
carregarCliente();
atualizarContador();
mostrarTela();
