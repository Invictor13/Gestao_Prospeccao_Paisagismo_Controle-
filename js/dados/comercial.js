Paisagismo.comercial = (() => {
  const situacoes = ["Planejada", "Enviada", "Aprovada", "Recusada"];
  const prazoContato = ["ultimo", "proximo"];
  const etapasFluxo = [
    ["entregue", "Orçamento entregue"],
    ["reuniao", "Reunião"],
    ["fechamento", "Fechamento"],
    ["inicio", "Início do trabalho"],
  ];
  const categoriasCusto = ["Escritório", "Trabalho", "Pessoas", "Crescimento"];
  const camposCliente = [
    "nome", "contato", "telefone", "email", "notas",
    "endereco", "areaTerreno", "tipoImovel",
    "situacaoObra", "familia", "pets", "insolacao", "materiais", "briefingNotas",
  ];
  const fasesPadraoModelo = [
    { nome: "Levantamento", cor: "#1e4a38" },
    { nome: "Pré-projeto", cor: "#4d7852" },
    { nome: "Executivo & 3D", cor: "#5a7566" },
    { nome: "Finalização", cor: "#a8833e" },
  ];
  const corOutrasFases = "#6c796e";
  const coresFasesDisponiveis = ["#1e4a38", "#4d7852", "#5a7566", "#a8833e", "#7a5c3e", "#3c6e71", "#6c796e"];
  const docsCampoPadrao = [
    ["planta_baixa", "Planta baixa", "Compreensão espacial"],
    ["topografico", "Levantamento topográfico", "Análise de níveis"],
    ["fotos_gerais", "Fotografias gerais", "Registro da situação existente"],
    ["fotos_detalhes", "Fotografias de detalhes", "Identificação de problemas"],
    ["videos_espaco", "Vídeos do espaço", "Compreensão das relações espaciais"],
    ["imagens_aereas", "Imagens aéreas", "Leitura da configuração do imóvel"],
    ["analise_solo", "Análise de solo", "Caracterização edáfica"],
    ["registro_insolacao", "Registro de insolação", "Mapeamento de luminosidade"],
    ["projetos_complementares", "Projetos complementares", "Compatibilização técnica"],
  ];
  const camposProjeto = ["cliente", "tipo", "local", "area", "escopo", "exclusoes",
    "prazo", "validade", "pagamento", "notas", "tituloProposta", "idProjeto"];
  const texto = (valor) => typeof valor === "string";
  const numero = (valor) => Number.isFinite(valor) && valor >= 0;
  const dataValida = (valor) => valor === "" || (/^\d{4}-\d{2}-\d{2}$/.test(valor)
    && Number.isFinite(Date.parse(valor)) && new Date(valor).toISOString().slice(0, 10) === valor);
  const mesValido = (valor) => typeof valor === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(valor);

  function completar(objeto, campos) {
    for (const campo of campos) {
      if (!(campo in objeto)) objeto[campo] = "";
      if (!texto(objeto[campo])) throw new Error("Dado comercial inválido.");
    }
  }

  function prepararDeslocamento(deslocamento) {
    const padrao = {
      km: 0,
      idaVolta: true,
      visitas: 1,
      consumo: 10,
      combustivel: 6.5,
      pedagio: 0,
    };
    if (!deslocamento || typeof deslocamento !== "object" || Array.isArray(deslocamento)) return padrao;
    const resultado = { ...padrao, ...deslocamento };
    if (!numero(resultado.km) || !numero(resultado.visitas) || !numero(resultado.pedagio)
      || !Number.isFinite(resultado.consumo) || resultado.consumo <= 0
      || !numero(resultado.combustivel) || typeof resultado.idaVolta !== "boolean") {
      throw new Error("Parâmetros de deslocamento inválidos.");
    }
    return resultado;
  }

  function prepararProjeto(projeto) {
    completar(projeto, camposProjeto);
    projeto.desconto ??= 0;
    projeto.modoLucro ??= "acrescimo";
    projeto.traslado = prepararDeslocamento(projeto.traslado);
    if (Array.isArray(projeto.fasesEtapas) && Array.isArray(projeto.etapa)) {
      projeto.fasesEtapas = projeto.etapa.map((_, idx) => (texto(projeto.fasesEtapas[idx]) ? projeto.fasesEtapas[idx] : ""));
    } else if ("fasesEtapas" in projeto && !Array.isArray(projeto.fasesEtapas)) {
      delete projeto.fasesEtapas;
    }
    if (!Number.isFinite(projeto.desconto) || projeto.desconto < 0 || projeto.desconto > 100
      || !["acrescimo", "margem"].includes(projeto.modoLucro)
      || (projeto.modoLucro === "margem" && projeto.lucro >= 100)
      || !dataValida(projeto.validade)) throw new Error("Condições comerciais inválidas.");
  }

  function prepararHistoricoCustos(lista) {
    if (!Array.isArray(lista)) throw new Error("Histórico de custos inválido.");
    for (const item of lista) {
      if (!item || typeof item !== "object" || Array.isArray(item)
        || !mesValido(item.mes) || !numero(item.mensal) || !numero(item.hora)
        || !Number.isFinite(item.horas) || item.horas <= 0
        || !Array.isArray(item.itens)) {
        throw new Error("Registro mensal de custos inválido.");
      }
    }
    return lista;
  }

  function faseAtividadePadrao(nome) {
    const t = String(nome || "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
    if (/fechamento|briefing|referencia|campo|levantamento|visita/.test(t)) return "Levantamento";
    if (/pre-projeto|pre-executivo|conceito|estudo/.test(t)) return "Pré-projeto";
    if (/polimento|detalhamento|entrega|revisao|orientac|final/.test(t)) return "Finalização";
    if (/modelagem|3d|executivo|render/.test(t)) return "Executivo & 3D";
    return "Outras atividades";
  }

  function corFasePadrao(nome) {
    const achada = fasesPadraoModelo.find((f) => f.nome === nome);
    return achada ? achada.cor : corOutrasFases;
  }

  function prepararModelo(modelo) {
    if (!modelo || typeof modelo !== "object" || Array.isArray(modelo) || !texto(modelo.nome)) {
      throw new Error("Modelo de serviço inválido.");
    }
    const etapaValida = (etapa) => Array.isArray(etapa) && etapa.length === 2 && texto(etapa[0])
      && Number.isFinite(etapa[1]) && etapa[1] >= 0;

    if (Array.isArray(modelo.grupos)) {
      const grupos = [];
      for (const grupo of modelo.grupos) {
        if (!grupo || typeof grupo !== "object" || Array.isArray(grupo)
          || !texto(grupo.nome) || !Array.isArray(grupo.etapas) || !grupo.etapas.every(etapaValida)) {
          throw new Error("Modelo de serviço inválido.");
        }
        grupos.push({
          nome: grupo.nome.trim() || "Nova fase",
          cor: texto(grupo.cor) && grupo.cor.trim() ? grupo.cor.trim() : corFasePadrao(grupo.nome),
          etapas: grupo.etapas.map(([n, h]) => [n, Number(h)]),
        });
      }
      modelo.grupos = grupos;
      modelo.etapas = grupos.flatMap((g) => g.etapas.map(([n, h]) => [n, h]));
      return;
    }

    if (!Array.isArray(modelo.etapas) || !modelo.etapas.every(etapaValida)) {
      throw new Error("Modelo de serviço inválido.");
    }
    const mapa = new Map([
      ...fasesPadraoModelo.map((f) => [f.nome, { nome: f.nome, cor: f.cor, etapas: [] }]),
      ["Outras atividades", { nome: "Outras atividades", cor: corOutrasFases, etapas: [] }],
    ]);
    for (const [nome, horas] of modelo.etapas) {
      mapa.get(faseAtividadePadrao(nome)).etapas.push([nome, Number(horas)]);
    }
    modelo.grupos = [...mapa.values()].filter((g) => g.etapas.length > 0);
  }

  const esquemaFichaTexto = {
    geral: ["cidadeUf", "posse", "habitado", "qtdMoradores", "usuariosExternos"],
    objetivos: ["principal", "motivacao", "problemasAtuais", "gostaAtual", "modificar", "prioridades", "expectativa", "jardimIdeal", "referencias"],
    uso: ["comoUsa", "frequencia", "visitas", "criancas", "idososAcessibilidade", "espacoPets", "perfilAmbiente", "privacidade"],
    programa: ["ambientes", "detalhes"],
    estetica: ["estilos", "densidade", "geometria", "focoVegetal", "nativas", "arvoresGrandePorte", "cores", "naoAgrada"],
    vegetal: ["interesses", "favoritas", "evitar", "afetivas"],
    manutencao: ["responsavel", "frequencia", "tempoDisponivel", "nivel", "aceitaPodas", "aceitaReposicao", "irrigacaoAuto"],
    orcamento: ["implantacao", "projetoSeparado", "execucao", "prioritarios", "limiteManutencao", "aceitaAlternativas"],
    terreno: ["areaTotal", "areaConstruida", "dimensoes", "documentosDisponiveis", "restricoesFlags", "restricoesNotas", "topografiaPerfil", "declividade", "diferencasNivel", "elementosTopografia", "movimentacaoTerra"],
    clima: ["orientacaoGeral", "temperaturas", "estiagemChuvas", "umidade", "ventos", "ilhasCalorUmidade"],
    solo: ["tipoPredominante", "textura", "profundidade", "compactacao", "entulhoAterro", "materiaOrganica", "infiltracao", "correcaoAnalise", "labPh", "labMo", "labP", "labK", "labCaMg", "labAl", "labCtc"],
    drenagem: ["escoamento", "problemas", "infraDrenagem", "destinoPluvial", "solucoesRetencao"],
    hidrica: ["fonte", "pontoAgua", "pressao", "reservatorio", "sistemaInstalado", "captacaoChuva", "setorizacao", "automacao", "areasDiferenciadas"],
    vegetacaoExistente: ["especiesPorte", "fitossanitario", "conflitosInvasoras", "destino"],
    infraestrutura: ["elementos", "detalhes"],
    iluminacao: ["setoresAlvo", "finalidade", "elementos", "temperaturaCor", "energiaAutomacao"],
    acessibilidade: ["acessos", "circulacaoLargura", "pisosDesniveis", "acessivelManobra", "conflitoVegetacao"],
  };

  function criarFichaPadrao() {
    const ficha = {};
    for (const [secao, chaves] of Object.entries(esquemaFichaTexto)) {
      ficha[secao] = Object.fromEntries(chaves.map((k) => [k, ""]));
    }
    ficha.solo.incluirLab = false;
    ficha.setores = [];
    ficha.documentacao = {
      pastaNuvem: "",
      itens: docsCampoPadrao.map(([chave, titulo, finalidade]) => ({
        chave, titulo, finalidade, status: "pendente", observacao: "",
      })),
    };
    return ficha;
  }

  function prepararFichaCliente(entrada) {
    const base = criarFichaPadrao();
    if (!entrada || typeof entrada !== "object" || Array.isArray(entrada)) return base;

    for (const [secao, chaves] of Object.entries(esquemaFichaTexto)) {
      const origem = entrada[secao];
      if (!origem || typeof origem !== "object" || Array.isArray(origem)) continue;
      for (const k of chaves) {
        if (texto(origem[k])) base[secao][k] = origem[k];
      }
    }
    base.solo.incluirLab = Boolean(entrada.solo?.incluirLab);

    if (Array.isArray(entrada.setores)) {
      base.setores = entrada.setores
        .filter((s) => s && typeof s === "object" && !Array.isArray(s))
        .map((s) => ({
          id: texto(s.id) && s.id ? s.id : id(),
          nome: texto(s.nome) ? s.nome : "",
          condicao: texto(s.condicao) ? s.condicao : "",
          orientacao: texto(s.orientacao) ? s.orientacao : "",
          periodoSol: texto(s.periodoSol) ? s.periodoSol : "",
          sombraProjetada: texto(s.sombraProjetada) ? s.sombraProjetada : "",
          notas: texto(s.notas) ? s.notas : "",
        }));
    }

    if (entrada.documentacao && typeof entrada.documentacao === "object" && !Array.isArray(entrada.documentacao)) {
      if (texto(entrada.documentacao.pastaNuvem)) base.documentacao.pastaNuvem = entrada.documentacao.pastaNuvem;
      if (Array.isArray(entrada.documentacao.itens)) {
        const porChave = new Map(
          entrada.documentacao.itens
            .filter((it) => it && typeof it === "object" && texto(it.chave))
            .map((it) => [it.chave, it]),
        );
        for (const padrao of base.documentacao.itens) {
          const salvo = porChave.get(padrao.chave);
          if (!salvo) continue;
          if (["pendente", "coletado", "na"].includes(salvo.status)) padrao.status = salvo.status;
          if (texto(salvo.observacao)) padrao.observacao = salvo.observacao;
        }
      }
    }
    return base;
  }

  function preparar(dados) {
    dados.clientes ??= [];
    dados.modelos ??= [
      { nome: "Consultoria", etapas: [["Briefing", 1], ["Visita técnica", 2], ["Orientações e entrega", 2]] },
      { nome: "Projeto executivo", etapas: [["Briefing", 2], ["Levantamento", 6], ["Projeto executivo", 12], ["Revisão e entrega", 4]] },
      { nome: "Projeto com modelagem 3D", etapas: Paisagismo.modelo().projeto.etapa },
    ];
    dados.deslocamentoPadrao = prepararDeslocamento(dados.deslocamentoPadrao);
    dados.historicoCustos = prepararHistoricoCustos(dados.historicoCustos ?? []);
    if (!Array.isArray(dados.clientes) || !Array.isArray(dados.modelos)) throw new Error("Cadastros inválidos.");
    for (const cliente of dados.clientes) {
      if (!cliente || typeof cliente !== "object" || Array.isArray(cliente)) throw new Error("Cliente inválido.");
      completar(cliente, ["id", ...camposCliente]);
      cliente.ficha = prepararFichaCliente(cliente.ficha);
    }
    const ids = new Set(dados.clientes.map(({ id }) => id));
    if (ids.has("") || ids.size !== dados.clientes.length) throw new Error("Identificação de cliente inválida.");
    for (const modelo of dados.modelos) prepararModelo(modelo);
    prepararProjeto(dados.projeto);
    for (const item of dados.salvos) {
      prepararProjeto(item.projeto);
      item.clienteNome ??= dados.clientes.find(({ id }) => id === item.projeto.cliente)?.nome ?? "";
      item.acompanhamento ??= { situacao: situacoes[0] };
      const acompanhamento = item.acompanhamento;
      if (!texto(item.clienteNome) || !situacoes.includes(acompanhamento.situacao)
        || typeof acompanhamento !== "object") throw new Error("Acompanhamento inválido.");
      completar(acompanhamento, [...prazoContato, "acao", "motivo", "emitida"]);
      if (![...prazoContato, "emitida"].every((campo) => dataValida(acompanhamento[campo]))) {
        throw new Error("Data comercial inválida.");
      }
      acompanhamento.marcos ??= {};
      if (!acompanhamento.marcos || typeof acompanhamento.marcos !== "object" || Array.isArray(acompanhamento.marcos)) {
        throw new Error("Marcos comerciais inválidos.");
      }
      for (const [chave] of etapasFluxo) {
        if (!(chave in acompanhamento.marcos)) acompanhamento.marcos[chave] = "";
        if (!dataValida(acompanhamento.marcos[chave])) throw new Error("Data de marco comercial inválida.");
      }
      item.realizadas ??= item.projeto.etapa.map(() => 0);
      if (!Array.isArray(item.realizadas) || item.realizadas.length !== item.projeto.etapa.length
        || item.realizadas.some((valor) => !Number.isFinite(valor) || valor < 0)
        || !Number.isFinite(item.realizadas.reduce((total, valor) => total + valor, 0))) {
        throw new Error("Horas realizadas inválidas.");
      }
    }
    return dados;
  }

  function calcularTraslado(params) {
    const km = Number(params?.km) || 0;
    const visitas = Number(params?.visitas) || 0;
    const fator = params?.idaVolta === false ? 1 : 2;
    const consumo = Math.max(0.1, Number(params?.consumo) || 10);
    const combustivel = Number(params?.combustivel) || 0;
    const pedagio = Number(params?.pedagio) || 0;
    const distanciaTotal = km * fator * visitas;
    const litros = distanciaTotal / consumo;
    const valor = Math.round(((litros * combustivel) + pedagio) * 100) / 100;
    return { distanciaTotal, litros, valor };
  }

  function categoriaCusto(item) {
    const explicita = typeof item?.[3] === "string" ? item[3].trim() : "";
    if (explicita) return explicita;
    const nome = String(item?.[0] || "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
    if (/agua|luz|energia|telefone|internet|iptu|condominio|aluguel|gas|alvara|limpeza/.test(nome)) return "Escritório";
    if (/papelaria|software|computador|equipamento|licenca|ferramenta/.test(nome)) return "Trabalho";
    if (/pro-labore|prolabore|estagiario|faxina|contabilidade|terceirizado|funcionario|salario/.test(nome)) return "Pessoas";
    if (/marketing|curso|associac|conselho|evento|anuncio/.test(nome)) return "Crescimento";
    return "Outros";
  }

  const hoje = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const formatarData = (data) => data ? data.split("-").reverse().join("/") : "";
  const formatarMes = (mes) => {
    if (!mes) return "";
    const [ano, num] = mes.split("-");
    const nomes = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    return (nomes[Number(num) - 1] || num) + "/" + ano;
  };
  function sugerirPropostaPorFicha(cliente) {
    if (!cliente) return { escopo: "", exclusoes: "", alertas: [] };
    const f = prepararFichaCliente(cliente.ficha);
    const norm = (t) => String(t || "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
    const partesEscopo = [];
    if (f.objetivos.principal.trim()) partesEscopo.push("Objetivo: " + f.objetivos.principal.trim() + ".");
    if (f.programa.ambientes.trim()) partesEscopo.push("Ambientes contemplados: " + f.programa.ambientes.trim() + ".");
    if (f.setores.length) {
      const descSetores = f.setores
        .map((s) => {
          const detalhes = [s.orientacao && ("Face " + s.orientacao), s.condicao].filter(Boolean).join(", ");
          if (!s.nome) return detalhes;
          return detalhes ? s.nome + " (" + detalhes + ")" : s.nome;
        })
        .filter(Boolean);
      if (descSetores.length) partesEscopo.push("Setores paisagísticos: " + descSetores.join("; ") + ".");
    }
    if (f.iluminacao.setoresAlvo.trim() || f.iluminacao.finalidade.trim()) {
      partesEscopo.push("Diretrizes de iluminação paisagística" + (f.iluminacao.setoresAlvo.trim() ? " (" + f.iluminacao.setoresAlvo.trim() + ")" : "") + ".");
    }
    if (f.manutencao.irrigacaoAuto === "Sim" || f.hidrica.setorizacao.trim()) {
      partesEscopo.push("Compatibilização e setorização preliminar de irrigação.");
    }
    if (!partesEscopo.length) {
      partesEscopo.push("Estudo preliminar, concepção paisagística, especificação botânica e detalhamento executivo.");
    }

    const docs = norm(f.terreno.documentosDisponiveis);
    const restricoes = norm(f.terreno.restricoesFlags);
    const partesExclusoes = [];
    if (!docs.includes("planta baixa")) {
      partesExclusoes.push("Levantamento arquitetônico / planta baixa cadastral do imóvel");
    }
    if (!docs.includes("topografico")) {
      partesExclusoes.push("Levantamento topográfico planialtimétrico e sondagem de solo");
    }
    if (!f.solo.incluirLab) {
      partesExclusoes.push("Análise laboratorial e correção química do solo");
    }
    if (/prefeitura|orgao|condomini|ambiental|protegida/.test(restricoes)) {
      partesExclusoes.push("Taxas, laudos ambientais e aprovações junto à prefeitura, órgãos públicos ou condomínio");
    }
    partesExclusoes.push("Execução de obra civil, fornecimento de mudas, insumos e implantação (salvo contratação específica)");

    const alertas = [];
    if (f.terreno.restricoesFlags.trim()) alertas.push("Restrições: " + f.terreno.restricoesFlags.trim());
    const docsPendentes = f.documentacao.itens
      .filter((it) => ["planta_baixa", "topografico"].includes(it.chave) && it.status === "pendente")
      .map((it) => it.titulo);
    if (docsPendentes.length) alertas.push("Pendente em campo: " + docsPendentes.join(", "));

    return {
      escopo: partesEscopo.join(" "),
      exclusoes: partesExclusoes.join("; ") + ".",
      alertas,
    };
  }

  const id = () => crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
  const chaveProjeto = (projeto) => projeto.idProjeto || JSON.stringify([projeto.cliente, projeto.nome.trim()]);
  return {
    preparar, prepararProjeto, prepararModelo, prepararFichaCliente, criarFichaPadrao, sugerirPropostaPorFicha,
    faseAtividadePadrao, fasesPadraoModelo, coresFasesDisponiveis, docsCampoPadrao,
    calcularTraslado, categoriaCusto, camposCliente, situacoes, etapasFluxo, categoriasCusto,
    hoje, formatarData, formatarMes, id, chaveProjeto,
  };
})();
