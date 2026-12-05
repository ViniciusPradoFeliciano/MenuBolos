// =========================================================
// Lara Bolos — partes usadas só no celular da Lara
// (página do valor e página "Meus pedidos").
// =========================================================

const $ = (id) => document.getElementById(id);
const CHAVE_CELULAR = "laraBolosCelular";
const CHAVE_PEDIDOS_LARA = "laraBolosPedidosRecebidos";

// Hash SHA-256 da chave do link de ativação. A chave em si não fica
// no código: só quem tem o link de ativação consegue ativar um celular.
// Para trocar a chave (e desativar os celulares), gere outra e troque este hash.
const HASH_CHAVE = "30754b366f33e55c3808864346b738f8d9869246ab5b80e9c06729ed988c5605";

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

function chaveGuardada() {
  try { return localStorage.getItem(CHAVE_CELULAR) || ""; } catch (e) { return ""; }
}

// Confere a chave comparando o hash dela com o guardado no código.
async function chaveCerta(chave) {
  if (!chave || !(window.crypto && crypto.subtle)) return false;
  try {
    const dig = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(chave));
    const hex = Array.from(new Uint8Array(dig), (b) => b.toString(16).padStart(2, "0")).join("");
    return hex === HASH_CHAVE;
  } catch (e) {
    return false;
  }
}

function celularAtivado() {
  return chaveCerta(chaveGuardada());
}

// "0812" (dia e mês) → "2026-12-08". Escolhe o ano que deixa a data
// mais perto de hoje (pedido de janeiro feito em dezembro = ano que vem).
function entregaISO(ddmm) {
  const m = /^(\d{2})(\d{2})$/.exec(ddmm || "");
  if (!m) return "";
  const hoje = new Date();
  let ano = hoje.getFullYear();
  const data = new Date(ano, Number(m[2]) - 1, Number(m[1]));
  if (data - hoje < -60 * 864e5) ano += 1;
  return `${ano}-${m[2]}-${m[1]}`;
}

function textoEntrega(iso) {
  if (!iso) return "";
  const [ano, mes, dia] = iso.split("-");
  const d = new Date(Number(ano), Number(mes) - 1, Number(dia));
  const semana = d.toLocaleDateString("pt-BR", { weekday: "long" });
  return `${semana}, ${dia}/${mes}`;
}

// ---------- PEDIDOS GUARDADOS NO CELULAR DA LARA ----------
function pedidosGuardados() {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE_PEDIDOS_LARA) || "[]");
    return Array.isArray(lista) ? lista : [];
  } catch (e) {
    return [];
  }
}

function salvarPedidos(lista) {
  try { localStorage.setItem(CHAVE_PEDIDOS_LARA, JSON.stringify(lista)); } catch (e) { /* sem armazenamento */ }
}

// Junta os dados novos com o que já estava guardado para o mesmo número.
function guardarPedidoLara(dados) {
  const lista = pedidosGuardados();
  const i = lista.findIndex((p) => p.n === dados.n);
  const atual = i >= 0 ? lista[i] : { status: "aguardando", valor: "", abertoEm: new Date().toISOString() };
  const novo = Object.assign({}, atual, dados);
  if (i >= 0) lista[i] = novo; else lista.push(novo);
  salvarPedidos(lista);
  return novo;
}

function tirarPedidoLara(n) {
  salvarPedidos(pedidosGuardados().filter((p) => p.n !== n));
}

function linkWhatsCliente(t, texto) {
  return `https://wa.me/${String(t).replace(/\D/g, "")}${texto ? "?text=" + encodeURIComponent(texto) : ""}`;
}
