// =========================================================
// Lara Bolos — página de confirmação do pedido
// O pedido vem no próprio link (depois do "#").
// Sem a senha: mostra "Aguarde a confirmação da Lara".
// Com a senha certa: a Lara digita o valor e manda a confirmação
// pelo WhatsApp do cliente.
// =========================================================

const $ = (id) => document.getElementById(id);
const FUNCAO = "/.netlify/functions/senha-pedido";

const dados = location.hash.replace("#", "");
let pedido = null;
let senhaCerta = "";

function lerLink(texto) {
  const b64 = texto.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const p = JSON.parse(new TextDecoder().decode(bytes));
  if (!p || !p.n || !Array.isArray(p.b) || !p.t) throw new Error("pedido inválido");
  return p;
}

function criar(tag, attrs = {}, filhos = []) {
  const el = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else el.setAttribute(k, v);
  });
  filhos.forEach((f) => el.append(f));
  return el;
}

function mostrarPedido() {
  $("comPedido").hidden = false;
  $("numeroPedido").textContent = `Pedido nº ${pedido.n}`;
  $("nomeCliente").textContent = `De ${pedido.c || "cliente"}`;
  $("listaBolos").replaceChildren(...pedido.b.map((bolo) =>
    criar("article", { class: "item-pedido" }, [
      criar("div", { class: "item-topo" }, [
        criar("div", { class: "item-info" }, [
          criar("h2", { text: bolo.nome }),
          criar("span", { class: "item-serve", text: bolo.serve || "" }),
          criar("span", { class: "item-data", text: "Entrega: " + bolo.data })
        ])
      ]),
      criar("dl", { class: "resumo" }, (bolo.linhas || []).map(([r, v]) =>
        criar("div", {}, [criar("dt", { text: r }), criar("dd", { text: v })])))
    ])));
}

function aviso(id, texto) {
  $(id).textContent = texto;
  $(id).hidden = !texto;
}

async function entrar() {
  const senha = $("senha").value.replace(/\D/g, "");
  if (senha.length !== 4) {
    aviso("avisoSenha", "A senha tem 4 números.");
    return;
  }
  aviso("avisoSenha", "");
  $("btnEntrar").disabled = true;
  $("btnEntrar").textContent = "Conferindo...";
  try {
    const r = await fetch(FUNCAO, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ acao: "validar", dados, senha })
    });
    const j = await r.json();
    if (j.ok) {
      senhaCerta = senha;
      $("passoSenha").hidden = true;
      $("passoValor").hidden = false;
      $("caixaEspera").hidden = true;
      $("valor").focus();
    } else {
      aviso("avisoSenha", "Senha errada. Confira no seu WhatsApp e tente de novo.");
    }
  } catch (e) {
    aviso("avisoSenha", "Sem conexão agora. Tente de novo daqui a pouco.");
  }
  $("btnEntrar").disabled = false;
  $("btnEntrar").textContent = "Entrar";
}

function mensagemConfirmacao(valor, recado) {
  const nome = (pedido.c || "").split(" ")[0];
  let msg = `Olá${nome ? ", " + nome : ""}! Aqui é a Lara.\n\n`;
  msg += `*Seu pedido nº ${pedido.n} está confirmado!*\n\n`;
  pedido.b.forEach((bolo, i) => {
    msg += `Bolo ${i + 1}: ${bolo.nome} (entrega ${bolo.data})\n`;
  });
  msg += `\n*Valor: R$ ${valor}*\n`;
  if (recado) msg += `\n${recado}\n`;
  msg += "\nObrigada pela preferência!";
  return msg;
}

function confirmar() {
  if (!senhaCerta) return;
  const valor = $("valor").value.trim().replace(/^R\$\s*/i, "");
  if (!/\d/.test(valor)) {
    aviso("avisoValor", "Escreva o valor do pedido.");
    $("valor").focus();
    return;
  }
  aviso("avisoValor", "");
  const texto = mensagemConfirmacao(valor, $("recado").value.trim());
  window.open(`https://wa.me/${pedido.t.replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`, "_blank");
}

try {
  pedido = lerLink(dados);
  mostrarPedido();
} catch (e) {
  $("semPedido").hidden = false;
}

$("btnEntrar").addEventListener("click", entrar);
$("senha").addEventListener("keydown", (e) => { if (e.key === "Enter") entrar(); });
$("btnConfirmar").addEventListener("click", confirmar);
window.addEventListener("hashchange", () => location.reload());
