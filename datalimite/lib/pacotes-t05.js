// T05 (mapa de resíduos, MIRR): os dois pacotes do teste. Fonte única do nome, do preço e da página de cada pacote,
// usada pela build (o que a página mostra) e por /api/pedido (o que fica gravado como «preço mostrado»).
// Pacotes e preços decididos pela direção a 27/12/2026 (testes-pequenos/precos-1859); não mudar aqui sem essa decisão.
export const TESTE_T05 = "T05";
export const KIND_T05 = "servico_t05";
export const PACOTES_T05 = Object.freeze({
  A: Object.freeze({ nome: "MIRR preparado", preco: "190 € + IVA por estabelecimento", pagina: "mirr-preparado", utm: "a" }),
  B: Object.freeze({ nome: "Prazos ambientais do ano", preco: "290 €/ano + IVA por estabelecimento", pagina: "prazos-ambientais-do-ano", utm: "b" }),
});
