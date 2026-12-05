// =========================================================
// Lara Bolos — "Meus pedidos" (só no celular ativado da Lara)
// Lista os pedidos que a Lara abriu neste celular, guardados nele.
// =========================================================

let confirmandoTirar = null;

function linkValor(p) {
  const u = new URL("confirmar", location.href);
  const params = { p: p.n, t: p.t, n: p.c || "" };
  if (p.entrega) params.d = p.entrega.slice(8, 10) + p.entrega.slice(5, 7);
  u.search = new URLSearchParams(params).toString();
  return u.href;
}

function cartao(p) {
  const enviado = p.status === "enviado";
  const filhos = [
    criar("div", { class: "lara-topo" }, [
      criar("h3", { text: p.c ? `${p.c}` : "Cliente" }),
      criar("span", { class: enviado ? "selo selo-ok" : "selo", text: enviado ? "Valor enviado" : "Aguardando valor" })
    ]),
    criar("p", { class: "lara-linha", text: `Pedido nº ${p.n}` }),
    criar("p", { class: "lara-linha lara-forte", text: p.entrega ? `Entrega: ${textoEntrega(p.entrega)}` : "Entrega: veja na mensagem" })
  ];
  if (enviado && p.valor) filhos.push(criar("p", { class: "lara-linha", text: `Valor: R$ ${p.valor}` }));

  filhos.push(criar("a", {
    class: "btn btn-principal", href: linkWhatsCliente(p.t), target: "_blank", rel: "noopener",
    text: "Abrir WhatsApp do cliente"
  }));
  filhos.push(criar("a", {
    class: "btn btn-contorno", href: linkValor(p),
    text: enviado ? "Mudar o valor" : "Mandar o valor"
  }));

  if (confirmandoTirar === p.n) {
    filhos.push(criar("div", { class: "confirmar-remocao" }, [
      criar("p", { text: "Tirar este pedido da lista?" }),
      criar("div", { class: "barra-botoes" }, [
        criar("button", { class: "btn btn-contorno-escuro", text: "Não", onclick: () => { confirmandoTirar = null; desenhar(); } }),
        criar("button", { class: "btn btn-claro", text: "Sim, tirar", onclick: () => { tirarPedidoLara(p.n); confirmandoTirar = null; desenhar(); } })
      ])
    ]));
  } else {
    filhos.push(criar("button", {
      class: "btn-texto", text: "Tirar da lista",
      onclick: () => { confirmandoTirar = p.n; desenhar(); }
    }));
  }
  return criar("article", { class: "cartao-lara" }, filhos);
}

// Entrega mais próxima primeiro; sem data vai para o fim.
function ordenar(lista) {
  return lista.slice().sort((a, b) => (a.entrega || "9999") < (b.entrega || "9999") ? -1 : (a.entrega || "9999") > (b.entrega || "9999") ? 1 : 0);
}

function desenhar() {
  const todos = pedidosGuardados();
  const aguardando = ordenar(todos.filter((p) => p.status !== "enviado"));
  const enviados = ordenar(todos.filter((p) => p.status === "enviado"));

  $("resumoPedidos").textContent = todos.length === 0
    ? "Nenhum pedido ainda. Quando chegar um pedido no WhatsApp, toque no link do fim da mensagem."
    : aguardando.length === 1 ? "1 pedido esperando o valor." : `${aguardando.length} pedidos esperando o valor.`;

  $("blocoAguardando").hidden = aguardando.length === 0;
  $("blocoEnviados").hidden = enviados.length === 0;
  $("listaAguardando").replaceChildren(...aguardando.map(cartao));
  $("listaEnviados").replaceChildren(...enviados.map(cartao));
}

celularAtivado().then((ok) => {
  if (!ok) { $("naoAtivado").hidden = false; return; }
  $("paginaLara").hidden = false;
  desenhar();
});

// volta para a página depois de mandar um valor: atualiza a lista
window.addEventListener("pageshow", () => { if (!$("paginaLara").hidden) desenhar(); });
