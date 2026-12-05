// =========================================================
// Lara Bolos — página para a Lara passar o valor do pedido
// O pedido vem no próprio link: confirmar?p=<número>&t=<WhatsApp>&n=<nome>.
// Só o celular da Lara, ativado uma vez pelo link de ativação,
// pode enviar o valor. Nos outros aparece "Aguarde a Lara enviar o valor".
// =========================================================

// Funções comuns (chave, lista de pedidos) ficam em lara.js.

let pedido = null;

// Link: confirmar?p=<número>&t=<WhatsApp>&n=<nome>
function lerLink() {
  const q = new URLSearchParams(location.search);
  const n = (q.get("p") || "").replace(/\D/g, "");
  const t = (q.get("t") || "").replace(/\D/g, "");
  if (!n || t.length < 10) throw new Error("pedido inválido");
  return { n, t, c: (q.get("n") || "").trim(), entrega: entregaISO(q.get("d")) };
}

// ---------- ATIVAÇÃO ----------
async function ativar(chave) {
  $("ativacao").hidden = false;
  // tira a chave do endereço para não ficar no histórico
  history.replaceState(null, "", location.pathname);
  if (await chaveCerta(chave)) {
    try { localStorage.setItem(CHAVE_CELULAR, chave); } catch (e) { /* sem armazenamento */ }
    $("ativacao").classList.add("ok");
    $("ativacaoTitulo").textContent = "Pronto! Celular ativado.";
    $("ativacaoTexto").textContent = "Agora, quando abrir o link de um pedido neste celular, você pode mandar o valor para o cliente. Os pedidos que você abrir ficam em Meus pedidos.";
    $("btnMeusPedidosAtivacao").hidden = false;
  } else {
    $("ativacaoTitulo").textContent = "Este link de ativação não funcionou";
    $("ativacaoTexto").textContent = "Peça um link novo para quem cuida do site.";
  }
}

// ---------- PEDIDO ----------
function mostrarPedido() {
  $("comPedido").hidden = false;
  $("numeroPedido").textContent = `Pedido nº ${pedido.n}`;
  $("nomeCliente").textContent = `${pedido.c ? "Cliente: " + pedido.c + ". " : ""}Os bolos estão na mensagem do WhatsApp.`;
  $("tituloConfirmar").textContent = `Valor do pedido nº ${pedido.n}`;
}

async function liberarParaLara() {
  if (await celularAtivado()) {
    $("caixaEspera").hidden = true;
    $("passoValor").hidden = false;
    $("linkMeusPedidos").hidden = false;
    const salvo = guardarPedidoLara({ n: pedido.n, t: pedido.t, c: pedido.c, entrega: pedido.entrega || undefined });
    if (salvo.valor) $("valor").value = salvo.valor;
    if (salvo.status === "enviado") $("jaEnviado").hidden = false;
  }
}

function aviso(id, texto) {
  $(id).textContent = texto;
  $(id).hidden = !texto;
}

function mensagemConfirmacao(valor, recado) {
  let msg = `Olá${pedido.c ? ", " + pedido.c : ""}! 🎂\nAqui é a Lara, da Lara Bolos.\n\n`;
  msg += `Conferi sua encomenda com carinho e já tenho o valor:\n\n`;
  msg += `🧾 *Pedido nº ${pedido.n}*\n`;
  msg += `💰 Valor: *R$ ${valor}*\n`;
  if (recado) msg += `\n📝 ${recado}\n`;
  msg += "\nQualquer dúvida, é só me chamar aqui. Obrigada pela preferência! 💛";
  return msg;
}

function confirmar() {
  const valor = $("valor").value.trim().replace(/^R\$\s*/i, "");
  if (!/\d/.test(valor)) {
    aviso("avisoValor", "Escreva o valor do pedido.");
    $("valor").focus();
    return;
  }
  aviso("avisoValor", "");
  const texto = mensagemConfirmacao(valor, $("recado").value.trim());
  guardarPedidoLara({ n: pedido.n, status: "enviado", valor, enviadoEm: new Date().toISOString() });
  $("jaEnviado").hidden = false;
  window.open(linkWhatsCliente(pedido.t, texto), "_blank");
}

// ---------- COMEÇAR ----------
// A chave pode vir depois de "#ativar=" ou de "?ativar=".
// Só letras e números contam: espaços ou pontuação colados ao copiar são ignorados.
const ativarNoLink = (location.hash + "&" + location.search).match(/ativar=([^&]*)/);
if (ativarNoLink) {
  let chave = ativarNoLink[1];
  try { chave = decodeURIComponent(chave); } catch (e) { /* mantém como veio */ }
  ativar(chave.replace(/[^A-Za-z0-9]/g, ""));
} else {
  try {
    pedido = lerLink();
    mostrarPedido();
    liberarParaLara();
  } catch (e) {
    $("semPedido").hidden = false;
  }
}

$("btnConfirmar").addEventListener("click", confirmar);
window.addEventListener("hashchange", () => location.reload());
