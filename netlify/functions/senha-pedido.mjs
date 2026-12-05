// Senha do pedido da Lara Bolos.
//
// acao "enviar":  calcula a senha do pedido e manda só para o WhatsApp
//                 da Lara (CallMeBot). A senha nunca volta para quem pediu.
// acao "validar": confere a senha digitada na página de confirmação.
//
// Variáveis no Netlify (Site configuration > Environment variables):
//   PEDIDO_SEGREDO    texto longo e aleatório, só o Netlify sabe
//   CALLMEBOT_FONE    WhatsApp da Lara, só números, com 55 (ex.: 5519981409015)
//   CALLMEBOT_APIKEY  a apikey que o CallMeBot mandou para a Lara

import { createHmac, timingSafeEqual } from "node:crypto";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const resposta = (status, corpo) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" },
  });

// Mesmo pedido (mesmo link) = mesma senha. 4 dígitos.
function senhaDoPedido(dados) {
  const h = createHmac("sha256", process.env.PEDIDO_SEGREDO).update(dados).digest();
  return String(h.readUInt32BE(0) % 10000).padStart(4, "0");
}

function lerPedido(dados) {
  const json = Buffer.from(dados.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
  const p = JSON.parse(json);
  if (!p || typeof p.n !== "string" || !Array.isArray(p.b)) throw new Error("pedido inválido");
  return p;
}

export default async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return resposta(405, { erro: "use POST" });
  if (!process.env.PEDIDO_SEGREDO) return resposta(500, { erro: "PEDIDO_SEGREDO não configurado" });

  let corpo;
  try {
    corpo = JSON.parse(await req.text());
  } catch {
    return resposta(400, { erro: "corpo inválido" });
  }
  const dados = typeof corpo.dados === "string" ? corpo.dados : "";
  if (!dados || dados.length > 8000) return resposta(400, { erro: "pedido inválido" });

  let pedido;
  try {
    pedido = lerPedido(dados);
  } catch {
    return resposta(400, { erro: "pedido inválido" });
  }

  const senha = senhaDoPedido(dados);

  if (corpo.acao === "validar") {
    const digitada = String(corpo.senha || "").replace(/\D/g, "").padStart(4, "0").slice(-4);
    const ok = timingSafeEqual(Buffer.from(digitada), Buffer.from(senha));
    return resposta(200, { ok });
  }

  if (corpo.acao === "enviar") {
    const fone = process.env.CALLMEBOT_FONE;
    const apikey = process.env.CALLMEBOT_APIKEY;
    if (!fone || !apikey) return resposta(500, { erro: "CallMeBot não configurado" });

    const nome = String(pedido.c || "cliente").slice(0, 60);
    const texto =
      `Novo pedido nº ${pedido.n} de ${nome}.\n` +
      `Senha para confirmar: *${senha}*\n` +
      `Abra o link que chegou na conversa com ${nome} e digite a senha.`;
    const url =
      "https://api.callmebot.com/whatsapp.php?phone=" + encodeURIComponent(fone) +
      "&text=" + encodeURIComponent(texto) +
      "&apikey=" + encodeURIComponent(apikey);
    try {
      const r = await fetch(url);
      if (!r.ok) return resposta(502, { erro: "CallMeBot respondeu " + r.status });
    } catch {
      return resposta(502, { erro: "não deu para falar com o CallMeBot" });
    }
    return resposta(200, { enviado: true });
  }

  return resposta(400, { erro: "acao inválida" });
};
