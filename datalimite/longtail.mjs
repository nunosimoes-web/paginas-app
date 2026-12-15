// Cada guia trata uma tarefa distinta. Não cria outra ocorrência no calendário.
const AT = "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/";
const irc = n => AT + "CIRC_2R/Pages/irc" + n + ".aspx";
const dmr = "dmr-at-2027";
const ircDez = "irc-pagamento-por-conta-dezembro-2026";
const irsDez = "irs-pagamento-por-conta-dezembro-2026";
const ti = "trabalhadores-independentes-declaracao-trimestral-2027";
const iva = "iva-trimestral-4t-2026";
const cc = "renovacao-cartao-cidadao-regra";
const carnaval = "interrupcao-carnaval-2027";
const natal = "subsidio-de-natal-2026";
const instrucoes = ["Portaria n.º 69/2026/1, instruções da DMR", "https://files.diariodarepublica.pt/1s/2026/02/03000/0001000021.pdf"];
const entrega = ["Diário da República, DMR, artigo 2.º", "https://diariodarepublica.pt/dr/legislacao-consolidada/portaria/2024-933766749"];
const pagamento = ["Código do IRC, artigo 104.º", irc(104)];
const irs = ["Código do IRS, artigo 102.º", AT + "cirs_rep/Pages/irs102.aspx"];
const diaUtil = ["CPPT, artigo 20.º", AT + "cppt/Pages/cppt20.aspx"];
const levantamento = ["IRN, levantamento do cartão", "https://justica.gov.pt/Servicos/Levantar-o-Cartao-de-Cidadao"];
const subsidio = ["Segurança Social, guia das prestações compensatórias, pp. 4–6 e 9", "https://www.seg-social.pt/ptss/pssd/documento/cmc1zhb2200k4kl2y31fb05ww"];

export const guias = [
  {
    id: "calcular-pagamentos-por-conta-irc",
    prazo: ircDez, sector: "empresas", verificado: "2026-12-14",
    pergunta: "Como se calculam os pagamentos por conta de IRC?",
    resposta: "Para o pagamento de 15 de dezembro de 2026, aplique 80% ou 95% à base de 2025, divida por três e arredonde cada prestação para cima, ao euro.",
    contexto: "Esta é a regra geral para empresas com exercício igual ao ano civil. O cálculo da derrama estadual é separado. Se o imposto do período de referência for inferior a 200 €, há dispensa dos pagamentos por conta.",
    fontes: [
      ["Código do IRC, artigo 105.º", irc(105), "repartido por três montantes iguais, arredondados, por excesso, para euros"],
      pagamento, ["Código do IRC, artigo 90.º, n.º 2, alínea e)", irc(90)],
      ["Código do IRC, artigo 107.º", irc(107)],
    ],
    tarefa: "Calcular a prestação de dezembro",
    passos: [
      "Consulte o IRC liquidado no período anterior. Desconte as retenções na fonte que não possam ser compensadas ou reembolsadas, previstas no artigo 90.º, n.º 2, alínea e).",
      "Veja o volume de negócios desse período. Até 500 000 €, inclusive, multiplique a base por 0,80. Acima desse valor, multiplique por 0,95.",
      "Divida o resultado por três. Se houver cêntimos, passe ao euro seguinte. Com uma base de 10 000 € e um volume de negócios de 400 000 €, cada prestação é de 2 667 € (8 000 € a dividir por três).",
      "Antes de pagar, compare as duas entregas anteriores com o imposto estimado para 2026. Confirme com o contabilista se pode limitar a terceira entrega e guarde o cálculo.",
    ],
    faq: [
      ["O que são pagamentos por conta de IRC?", "São adiantamentos do imposto do exercício. No acerto final, a empresa desconta o que já entregou."],
      ["Posso reduzir o terceiro pagamento?", "Se as entregas anteriores já cobrirem o imposto estimado, pode dispensar a terceira. Se faltar menos do que a prestação calculada, pode limitar o pagamento à diferença."],
      ["E se pagar tarde ou reduzir demasiado?", "O atraso num pagamento devido gera juros compensatórios. Uma redução ou suspensão que deixe por pagar mais de 20% da entrega normal também pode gerar juros."],
    ],
    relacionados: ["irc-pagamentos-por-conta-2027", "irc-modelo-22-2027"],
  },
  {
    id: "corrigir-declaracao-mensal-remuneracoes-at",
    prazo: dmr, sector: "empresas", verificado: "2026-12-14",
    pergunta: "Como corrigir a declaração mensal de remunerações?",
    resposta: "Na DMR dos salários de dezembro, a entregar até 11 de janeiro de 2027, assinale o campo 02 do quadro 6 para substituir uma declaração já entregue à AT.",
    contexto: "O dia 10 de janeiro é domingo, pelo que a entrega passa para segunda-feira. Se a submissão tiver erros, tem 30 dias para os corrigir e manter a data de entrega. Este prazo não prolonga o da primeira entrega.",
    fontes: [
      [...entrega, "sob condição da correção de eventuais erros no prazo de 30 dias"],
      [...instrucoes, "Caso se trate de declaração de substituição deve assinalar o campo 02."],
      ["Código do IRS, artigo 119.º", AT + "cirs_rep/Pages/irs119.aspx"], diaUtil,
    ],
    tarefa: "Substituir uma DMR já entregue à AT",
    passos: [
      "Abra a declaração do mês a corrigir no Portal das Finanças e compare o ano, o mês e o NIF do declarante com o comprovativo anterior.",
      "Confira os valores de cada trabalhador com o processamento de salários. Corrija os rendimentos, retenções ou contribuições e verifique os totais do quadro 4.",
      "No quadro 6, marque o campo 02 para substituir a declaração. Se um facto posterior mudou os rendimentos, veja primeiro a regra do campo 03.",
      "Envie a declaração, guarde o comprovativo e consulte o resultado da validação. Resolva os erros assinalados dentro do prazo.",
    ],
    faq: [
      ["Quando uso o campo 03?", "Se um facto posterior mudar rendimentos já declarados ou criar a obrigação de declarar um período anterior, assinale o campo 03 e indique a data desse facto. Neste caso, os 30 dias contam a partir do acontecimento."],
      ["O que acontece se não corrigir erros de submissão em 30 dias?", "A declaração fica sem efeito. Consulte o estado da entrega e regularize a situação junto da AT."],
      ["Esta correção também altera as remunerações na Segurança Social?", "Este procedimento diz respeito à DMR fiscal. Confira separadamente os valores na Segurança Social."],
    ],
    relacionados: ["retencoes-na-fonte-pagamento-2027", "confirmacao-remuneracoes-seguranca-social-dia-20-2027"],
  },
  {
    id: "pedir-subsidio-natal-seguranca-social",
    prazo: natal, sector: "particulares", verificado: "2026-12-14",
    pergunta: "Como pedir o pagamento do subsídio de Natal à Segurança Social?",
    resposta: "Se o contrato continuar em vigor, pode pedir a compensação do subsídio de Natal de 2026 no Portal da Segurança Social a partir de 1 de janeiro de 2027, durante seis meses.",
    contexto: "O guia da Segurança Social dá 30 de junho de 2027 como exemplo de limite para um pedido relativo a 2026. Se o contrato terminou, os seis meses contam a partir da data de cessação. Não espere por janeiro nesse caso.",
    fontes: [[...subsidio, "de 1 de janeiro do ano seguinte àquele em que os subsídios de Natal e férias deviam ter sido pagos pela entidade empregadora"], ["Portal da Segurança Social", "https://www.seg-social.pt/"]],
    tarefa: "Pedir a prestação compensatória",
    passos: [
      "Compare o recibo do subsídio de Natal com o período de baixa ou licença parental. Confirme com o empregador que não tinha obrigação de pagar a parte em falta.",
      "Entre no Portal da Segurança Social. Em «Doença» ou «Trabalho», abra «Cuidados na doença» e escolha «Prestação Compensatória dos Subsídios de Férias e Natal».",
      "Confira o valor apresentado e envie o pedido. Se discordar do montante, preencha o formulário RP 5003. Também pode entregar o requerimento num serviço de atendimento.",
    ],
    faq: [
      ["Basta ter estado de baixa médica?", "Não. É preciso ter recebido subsídio de doença e a baixa ter dado lugar à suspensão do contrato. Em regra, são pelo menos 30 dias seguidos. Pode haver suspensão antes se for previsível que a baixa dure mais de um mês."],
      ["E se estive de licença parental?", "A licença subsidiada tem de abranger pelo menos 30 dias seguidos nesse ano. Só pode pedir a compensação da parte que o empregador não pagou e não tinha de pagar."],
      ["A empresa atrasou o pagamento. Posso pedir esta prestação?", "O simples atraso do empregador não dá acesso à compensação. Confirme o que lhe é devido com a empresa e consulte o prazo de pagamento do subsídio de Natal."],
      ["E se deixar passar os seis meses?", "O pedido fica fora do prazo previsto no guia. Confirme com a Segurança Social qual a data de início aplicável ao seu contrato."],
    ],
    relacionados: ["feriados-nacionais-2027", "irs-entrega-2027"],
  },
  {
    id: "agendar-renovacao-cartao-cidadao",
    prazo: cc, sector: "particulares", verificado: "2026-12-14",
    pergunta: "Como agendar a renovação do Cartão de Cidadão?",
    resposta: "No portal Siga ou na sigaApp, escolha uma data a partir de seis meses antes do fim da validade do cartão.",
    contexto: "Se o cartão caducar a 15 de julho de 2027, por exemplo, pode pedir a renovação a partir de 15 de janeiro de 2027. A marcação reserva um horário. O pedido de renovação é feito no balcão nesse dia.",
    fontes: [
      ["IRN, agendar Cartão de Cidadão", "https://justica.gov.pt/Servicos/Agendar-Cartao-de-Cidadao", "escolha a entidade “Registo”"],
      ["gov.pt, renovar o cartão", "https://www.gov.pt/servicos/renovar-o-cartao-de-cidadao", "pode renovar a partir de 6 meses antes do fim da validade"], ["Siga, marcar atendimento", "https://siga.marcacaodeatendimento.pt/Marcacao/marcacaoInicio"], levantamento,
    ],
    tarefa: "Marcar o atendimento presencial",
    passos: [
      "No portal Siga ou na sigaApp, escolha «Marcar atendimento» e a entidade «Registo».",
      "Escolha o tema «Cidadão», o subtema «Cartão de Cidadão» e o serviço de renovação.",
      "Selecione o balcão, o dia e a hora. Preencha os seus dados e confirme a marcação.",
      "Guarde o código que receber por SMS ou email. Verifique a morada do balcão antes de se deslocar.",
    ],
    faq: [
      ["Não posso ir no dia escolhido. Como cancelo?", "Na área «Cancelar marcação» do Siga ou da aplicação, introduza o código que recebeu. Escolha depois outro horário disponível."],
      ["Posso tratar da renovação no próprio dia?", "Pode tentar obter uma senha do dia na sigaApp. A disponibilidade depende do balcão."],
      ["E se já recebi a carta PIN?", "Se a carta indicar um balcão, escolha o serviço de levantamento nesse local. Tem um ano desde o pedido para levantar o cartão. Passado esse prazo, terá de pedir outro."],
    ],
    relacionados: ["revalidacao-carta-conducao-regra", "feriados-nacionais-2027"],
  },
];

// Conteúdo integrado no prazo-mãe. A FAQ e os passos alimentam também o JSON-LD.
export const reforcos = {
  [ircDez]: {
    fontes: [pagamento],
    faq: [
      ["Quantos pagamentos por conta de IRC há em 2026?", "São três para as empresas com exercício coincidente com o ano civil. Os prazos de 2026 são 31 de julho, 30 de setembro e 15 de dezembro."],
      ["Há dispensa se o IRC for baixo?", "Há dispensa se o imposto do período de referência for inferior a 200 €. Antes de pagar, verifique a liquidação do período anterior."],
    ],
  },
  "irs-pagamentos-por-conta-2027": { links: [irsDez] },
  [irsDez]: {
    links: ["irs-pagamentos-por-conta-2027"],
    fontes: [irs, ["AT, Início de atividade, p. 7", "https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/folhetos_informativos/documents/inicio_atividade.pdf", "Pode consultar os pagamentos por conta em: Movimentos Financeiros > Informação Financeira."], ["RGIT, artigo 114.º", AT + "rgit/Pages/rgit114.aspx"]],
    tarefa: "Como consultar os pagamentos por conta de IRS?",
    passos: [
      "Entre no Portal das Finanças e abra «Movimentos Financeiros» e depois «Informação Financeira».",
      "Identifique o pagamento por conta de IRS de dezembro de 2026. Compare o valor com a nota de liquidação de 2024, o penúltimo ano.",
      "Confirme se ainda há valor a pagar. Use os dados do documento de pagamento enviado pela AT e guarde o comprovativo.",
    ],
    faq: [
      ["O que são pagamentos por conta de IRS?", "São adiantamentos do IRS que será apurado no final. Em 2026, os prazos foram fixados em 20 de julho, 21 de setembro e 21 de dezembro."],
      ["Quem tem de fazer pagamentos por conta de IRS?", "Em regra, quem recebe rendimentos da categoria B e tem pagamentos calculados pela AT. Uma prestação inferior a 50 € não é exigível."],
      ["Quando deixa de ser obrigatório pagar?", "Se deixar de obter rendimentos da categoria B ou se as retenções dessa categoria e os pagamentos por conta do ano já cobrirem o imposto total devido. Uma redução injustificada pode gerar juros compensatórios."],
    ],
  },
  [dmr]: {
    fontes: [instrucoes, entrega, diaUtil, ["Lei Geral Tributária, artigo 57.º-A", AT + "lgt/Pages/lgt57a.aspx"]],
    tarefa: "Como entregar a declaração mensal de remunerações?",
    passos: [
      "Reúna os recibos dos rendimentos pagos ou postos à disposição no mês. Abra a DMR da AT no Portal das Finanças.",
      "Nos quadros 1 a 3, confira o serviço de Finanças, o NIF do declarante, o ano e o mês. Para salários pagos em dezembro de 2026, indique dezembro de 2026.",
      "Confira os rendimentos e descontos por trabalhador e os totais do quadro 4. Inclua os rendimentos isentos que tenham de ser declarados.",
      "Para a primeira entrega, assinale o campo 01 do quadro 6. Envie, guarde o comprovativo e verifique se a declaração foi aceite.",
    ],
    faq: [
      ["O que é a declaração mensal de remunerações?", "A DMR comunica à AT os rendimentos de trabalho dependente dos residentes em Portugal, as retenções e os descontos. A comunicação à Segurança Social tem regras próprias."],
      ["Entregar a DMR também paga o IRS retido?", "Não. A entrega comunica os valores. Consulte em separado o prazo de pagamento das retenções na fonte."],
    ],
    links: ["retencoes-na-fonte-pagamento-2027", "confirmacao-remuneracoes-seguranca-social-dia-20-2027"],
  },
  [ti]: {
    tarefa: "Como fazer a declaração trimestral dos trabalhadores independentes?",
    passos: [
      "Para a declaração de janeiro de 2027, reúna os valores de outubro, novembro e dezembro de 2026. Separe as vendas de bens das prestações de serviços.",
      "No Portal da Segurança Social, abra «Trabalho», «Relações de trabalho», «Trabalhadores» e «Regime Declaração Trimestral».",
      "Escolha o trimestre e indique os totais de cada mês por tipo de rendimento. Inclua os outros rendimentos relevantes para as contribuições.",
      "Confira os valores com os seus registos, submeta e guarde o comprovativo. Em janeiro, verifique também se tem de confirmar os valores do ano anterior.",
    ],
    faq: [
      ["Quais são os meses a declarar em cada entrega?", "Em janeiro declare outubro a dezembro. Em abril declare janeiro a março. Em julho declare abril a junho. Em outubro declare julho a setembro."],
      ["E se me enganar ou deixar passar janeiro?", "Pode corrigir a declaração nos 15 dias seguintes ao fim do prazo. Se ainda não a entregou, o portal admite a entrega tardia até ao fim de março, com a indicação «Fora de Prazo». Pode haver coima."],
      ["A declaração trimestral entrega-se nas Finanças?", "Esta declaração serve para calcular contribuições e é entregue à Segurança Social. A declaração de IVA, para quem está no regime trimestral, é entregue à AT e tem outro prazo."],
    ],
    links: [iva, "trabalhadores-independentes-pagamento-contribuicoes-2027"],
  },
  [iva]: {
    fontes: [["Código do IVA, artigo 27.º", AT + "civa_rep/Pages/iva27.aspx", "Até ao dia 25 do 2.º mês seguinte ao trimestre do ano civil"], diaUtil, ["RGIT, artigo 116.º", AT + "rgit/Pages/rgit116.aspx"]],
    faq: [
      ["Por que motivo a entrega passa para 22 de fevereiro?", "O dia 20 de fevereiro de 2027 é sábado. Pela regra do primeiro dia útil seguinte, a entrega passa para segunda-feira, dia 22. O pagamento mantém-se na quinta-feira, dia 25."],
      ["Quem trabalha a recibos verdes tem de entregar duas declarações?", "Depende do enquadramento. Se estiver no regime trimestral de IVA e tiver de declarar rendimentos à Segurança Social, a entrega de janeiro à Segurança Social não substitui a de fevereiro à AT."],
    ],
    links: [ti],
  },
  [cc]: {
    fontes: [["IRN, prazos do Cartão de Cidadão por região", "https://justica.gov.pt/Registos/Identificacao/Cartao-de-Cidadao/-digital", "Pedido urgente para maiores de 25 anos (3 dias úteis)"], levantamento],
    faq: [
      ["Quanto tempo demora a renovação urgente do Cartão de Cidadão?", "O IRN indica 3 dias úteis no continente, incluindo Lisboa e Porto. Conte com 4 na Madeira e nas ilhas de São Miguel, Terceira, Faial, Pico e Santa Maria. Na Graciosa, no Corvo, em São Jorge e nas Flores são 5 dias úteis. Estes prazos referem-se ao pedido urgente."],
      ["E se precisar do cartão no próprio dia?", "O serviço extremamente urgente prevê levantamento no próprio dia ou no dia seguinte no Campus de Justiça de Lisboa ou na Loja de Cidadão do Porto. Confirme a hora de levantamento com o balcão antes de viajar."],
      ["Posso renovar o cartão de uma criança de 5 anos pela internet?", "Para menores de 12 anos, o representante legal tem de fazer o pedido presencialmente e levar a criança."],
    ],
  },
  [carnaval]: {
    faq: [
      ["A interrupção é igual em todas as escolas?", "O calendário do despacho abrange as escolas públicas do continente. Se a escola funcionar por semestres, consulte o calendário que publicou antes de marcar férias."],
      ["A terça-feira de Carnaval também é feriado para os pais?", "Não é feriado nacional obrigatório. Verifique se o contrato de trabalho ou a convenção coletiva prevê esse dia."],
    ],
    fontes: [["Código do Trabalho, artigo 235.º", "https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?artigo_id=1047A0234&nid=1047&tabela=leis&pagina=1&ficha=1&so_miolo=&nversao="]],
    links: ["feriados-nacionais-2027", "fim-2-periodo-ferias-pascoa-2027"],
  },
  "feriados-nacionais-2027": {
    faq: [
      ["Quantos feriados nacionais tem Portugal em 2027?", "São 13. Dez têm data fixa. A Sexta-Feira Santa, o Domingo de Páscoa e o Corpo de Deus mudam de data com a Páscoa."],
      ["Quais são os feriados que dão fim de semana prolongado em 2027?", "Para quem descansa ao sábado e ao domingo, 1 de janeiro e 26 de março são sextas-feiras e 1 de novembro é segunda-feira."],
      ["Os feriados nacionais mudam entre Lisboa e o Porto?", "O calendário nacional é o mesmo. O feriado municipal é facultativo e depende da localidade e das regras aplicáveis ao trabalhador."],
    ],
    links: [carnaval],
  },
  [natal]: {
    faq: [
      ["O subsídio de Natal é sempre um mês completo?", "No ano de entrada ou de saída da empresa e em caso de suspensão do contrato por facto relativo ao trabalhador, o montante é proporcional ao tempo de serviço nesse ano."],
    ],
  },
};
