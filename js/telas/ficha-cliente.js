Paisagismo.fichaCliente = (() => {
  const ui = Paisagismo.ui;
  const regras = Paisagismo.comercial;

  const tiposImovel = [
    ["", "Selecione o tipo"],
    ["Casa térrea", "Casa térrea"],
    ["Sobrado", "Sobrado"],
    ["Casa de campo", "Casa de campo / Chácara / Sítio"],
    ["Residencial unifamiliar", "Residencial unifamiliar"],
    ["Residencial multifamiliar", "Residencial multifamiliar (condomínio/prédio)"],
    ["Comercial", "Comercial"],
    ["Corporativo / Institucional", "Corporativo / Institucional"],
  ];

  const situacoesObra = [
    ["", "Selecione o estágio"],
    ["Na planta / Planejamento", "Na planta / Planejamento"],
    ["Em obra", "Em obra"],
    ["Já construído / Reforma", "Já construído / Reforma"],
  ];

  const opcoesInsolacao = ["Sol pleno", "Meia-sombra", "Sombra", "Luz difusa"];
  const opcoesOrientacao = ["", "Norte", "Sul", "Leste", "Oeste", "Indefinida"];
  const opcoesPeriodoSol = ["", "Manhã", "Tarde", "Manhã e tarde", "Sombreado"];

  const opcoesMateriais = [
    "Madeira", "Pedra natural", "Concreto", "Metal", "Cerâmica / Terracota",
    "Seixos / Pedrisco", "Iluminação", "Irrigação", "Vasos autorais",
  ];

  const opcoesPrograma = [
    "Área gourmet / Churrasqueira", "Piscina / Spa", "Deck / Pergolado",
    "Estar externo / Fogo de chão", "Horta / Pomar", "Espaço kids",
    "Espaço pet", "Redário / Contemplação", "Espelho d'água / Fonte", "Jardineiras / Vasos",
  ];

  const opcoesEstilos = [
    "Tropical", "Contemporâneo", "Minimalista", "Clássico / Formal",
    "Rústico / Campo", "Sensorial", "Oriental", "Seco / Desértico",
  ];

  const opcoesInteressesVegetais = [
    "Árvores frutíferas", "Temperos e hortaliças", "Plantas com floração",
    "Plantas aromáticas", "Atrair pássaros e polinizadores",
    "Aceita caducifólias (perdem folhas)", "Baixa manutenção",
  ];

  const opcoesDocsDisponiveis = [
    "Planta baixa arquitetônica", "Levantamento topográfico",
    "Projeto hidrossanitário", "Projeto elétrico", "Projetos anteriores de paisagismo",
  ];

  const opcoesRestricoes = [
    "Aprovação em prefeitura", "Obra pública / área comercial", "Restrições condominiais",
    "Recuos obrigatórios / servidões", "Árvores protegidas / ambiental",
    "Tubulações / redes subterrâneas", "Fundações próximas", "Carga sobre laje",
    "Áreas impermeabilizadas", "Acesso restrito p/ máquinas", "Conflitos com vizinhos",
  ];

  const opcoesTopoElementos = [
    "Taludes", "Muros de arrimo", "Escadas", "Rampas", "Áreas sujeitas à erosão", "Acúmulo de água",
  ];

  const opcoesInfraestrutura = [
    "Muros e cercamentos", "Pisos e pavimentações", "Caminhos e passagens",
    "Escadas e rampas", "Pergolados e coberturas", "Piscinas",
    "Fontes e espelhos d'água", "Decks", "Bancos e mobiliário",
    "Churrasqueiras", "Edificações auxiliares", "Iluminação existente",
    "Pontos elétricos", "Pontos hidráulicos", "Redes subterrâneas", "Sistemas de esgoto",
  ];

  const opcoesIlumFinalidade = ["Circulação", "Segurança", "Destaque", "Ambientação"];
  const opcoesIlumElementos = ["Iluminação de árvores", "Balizadores", "Caminhos e canteiros"];

  const lerLista = (texto) => String(texto || "").split(",").map((s) => s.trim()).filter(Boolean);

  function campoTexto(rotulo, objeto, chave, tipo = "text", placeholder = "", aoAlterar = null) {
    const entrada = ui.elemento(tipo === "longo" ? "textarea" : "input");
    if (tipo === "longo") entrada.rows = 3;
    else entrada.type = tipo;
    entrada.value = objeto[chave] ?? "";
    if (placeholder) entrada.placeholder = placeholder;
    entrada.setAttribute("aria-label", rotulo);
    entrada.addEventListener("input", () => {
      objeto[chave] = entrada.value;
      aoAlterar?.(entrada.value);
    });
    const label = ui.elemento("label", undefined, "campo");
    label.append(ui.elemento("span", rotulo), entrada);
    return label;
  }

  function campoCompleto(rotulo, objeto, chave, tipo = "text", placeholder = "", aoAlterar = null) {
    const el = campoTexto(rotulo, objeto, chave, tipo, placeholder, aoAlterar);
    el.classList.add("campo-completo");
    return el;
  }

  function campoSelect(rotulo, opcoes, objeto, chave, aoAlterar = null) {
    const select = ui.elemento("select");
    select.setAttribute("aria-label", rotulo);
    for (const item of opcoes) {
      const [val, nome] = Array.isArray(item) ? item : [item, item || "Selecione..."];
      const opt = ui.elemento("option", nome);
      opt.value = val;
      select.append(opt);
    }
    select.value = objeto[chave] ?? "";
    select.addEventListener("change", () => {
      objeto[chave] = select.value;
      aoAlterar?.(select.value);
    });
    const label = ui.elemento("label", undefined, "campo");
    label.append(ui.elemento("span", rotulo), select);
    return label;
  }

  function chipsSelecao(rotulo, opcoesPadrao, objeto, chave, opcoesExtras = {}) {
    const { permitirOutro = false, placeholderOutro = "Outro item...", aoAlterar = null } = opcoesExtras;
    const bloco = ui.elemento("div", undefined, "campo campo-completo");
    bloco.append(ui.elemento("span", rotulo));
    const grade = ui.elemento("div", undefined, "chips-selecao");
    const ativos = new Set(lerLista(objeto[chave]));

    const sincronizar = () => {
      objeto[chave] = [...ativos].join(", ");
      aoAlterar?.(objeto[chave]);
    };

    const criarChip = (textoOpcao) => {
      const btn = ui.elemento("button", textoOpcao, "chip-opcao");
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(ativos.has(textoOpcao)));
      btn.addEventListener("click", () => {
        if (ativos.has(textoOpcao)) ativos.delete(textoOpcao);
        else ativos.add(textoOpcao);
        sincronizar();
        btn.setAttribute("aria-pressed", String(ativos.has(textoOpcao)));
      });
      return btn;
    };

    const todasOpcoes = [...opcoesPadrao];
    for (const item of ativos) {
      if (!todasOpcoes.includes(item)) todasOpcoes.push(item);
    }
    for (const op of todasOpcoes) grade.append(criarChip(op));
    bloco.append(grade);

    if (permitirOutro) {
      const outroWrap = ui.elemento("div", undefined, "ficha-chip-outro");
      const inp = ui.elemento("input", undefined, "ficha-chip-outro-input");
      inp.type = "text";
      inp.placeholder = placeholderOutro;
      inp.setAttribute("aria-label", "Adicionar outro em " + rotulo);
      const adicionar = () => {
        const novo = inp.value.replace(/,/g, "").trim();
        if (!novo) return;
        if (!ativos.has(novo)) {
          ativos.add(novo);
          sincronizar();
          if (!todasOpcoes.includes(novo)) {
            todasOpcoes.push(novo);
            grade.append(criarChip(novo));
          } else {
            const btnExistente = [...grade.children].find((b) => b.textContent === novo);
            btnExistente?.setAttribute("aria-pressed", "true");
          }
        }
        inp.value = "";
      };
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault?.();
          adicionar();
        }
      });
      const btnAdd = ui.botao("+ Adicionar", adicionar, true);
      btnAdd.classList.add("ficha-chip-outro-btn");
      outroWrap.append(inp, btnAdd);
      bloco.append(outroWrap);
    }

    return bloco;
  }

  function blocoRecolhivel(titulo, subtitulo, filhos, aberto = false) {
    const details = ui.elemento("details", undefined, "ficha-detalhes campo-completo");
    if (aberto) details.open = true;
    const summary = ui.elemento("summary", undefined, "ficha-detalhes-resumo");
    summary.append(ui.elemento("strong", titulo));
    if (subtitulo) summary.append(ui.elemento("small", subtitulo));
    const corpo = ui.elemento("div", undefined, "formulario-comercial ficha-detalhes-corpo");
    corpo.append(...filhos);
    details.append(summary, corpo);
    return details;
  }

  function criarNavegadorSubAbas(definicoes, chaveInicial) {
    let ativa = chaveInicial || definicoes[0].id;
    const wrap = ui.elemento("div", undefined, "ficha-subtabs-wrap");
    const barra = ui.elemento("div", undefined, "flora-subtabs");
    barra.setAttribute("role", "tablist");
    const painel = ui.elemento("div", undefined, "ficha-subaba-painel");

    const botoes = definicoes.map((def) => {
      const btn = ui.elemento("button", def.rotulo, "flora-subtab-btn");
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.addEventListener("click", () => {
        ativa = def.id;
        atualizar();
      });
      return btn;
    });
    barra.append(...botoes);

    function atualizar() {
      definicoes.forEach((def, idx) => {
        const selecionado = def.id === ativa;
        botoes[idx].setAttribute("aria-selected", String(selecionado));
        if (selecionado) painel.replaceChildren(def.render());
      });
    }

    atualizar();
    wrap.append(barra, painel);
    return { wrap, irPara: (id) => { ativa = id; atualizar(); } };
  }

  function sincronizarInsolacaoLegada(rascunho) {
    const unicas = [...new Set((rascunho.ficha.setores || []).map((s) => s.condicao).filter(Boolean))];
    if (unicas.length) rascunho.insolacao = unicas.join(", ");
  }

  function renderizarBriefing(rascunho, { atualizarTitulo }) {
    const f = rascunho.ficha;
    const subAbas = [
      {
        id: "imovel-objetivos",
        rotulo: "1–2. Imóvel & Objetivos",
        render: () => {
          const grade = ui.elemento("div", undefined, "formulario-comercial");
          grade.append(
            campoCompleto("Endereço do projeto", rascunho, "endereco", "text", "Rua, número, bairro"),
            campoTexto("Cidade e estado", f.geral, "cidadeUf", "text", "Ex.: Salvador - BA"),
            campoSelect("Tipo de imóvel", tiposImovel, rascunho, "tipoImovel", (v) => {
              atualizarTitulo(rascunho.nome.trim() || "Editar cliente", v || "Carteira de clientes");
            }),
            campoSelect("Imóvel próprio ou alugado?", ["", "Próprio", "Alugado"], f.geral, "posse"),
            campoSelect("Imóvel habitado atualmente?", ["", "Sim", "Não", "Em obra"], f.geral, "habitado"),
            campoSelect("Situação do local", situacoesObra, rascunho, "situacaoObra"),
            campoTexto("Quantas pessoas residem?", f.geral, "qtdMoradores", "text", "Ex.: 4 pessoas"),
            campoTexto("Frequência de uso das áreas externas", f.geral, "usuariosExternos", "text", "Ex.: 3 pessoas diariamente"),
            blocoRecolhivel("2. Objetivos e expectativas do projeto", "Motivações, prioridades e referências", [
              campoCompleto("Qual o principal objetivo da contratação?", f.objetivos, "principal", "longo"),
              campoTexto("O que motivou a realização do projeto?", f.objetivos, "motivacao", "longo"),
              campoTexto("Problemas do jardim atual a resolver", f.objetivos, "problemasAtuais", "longo"),
              campoTexto("O que mais gosta no espaço existente?", f.objetivos, "gostaAtual"),
              campoTexto("O que gostaria de modificar?", f.objetivos, "modificar"),
              campoTexto("Prioridades do projeto", f.objetivos, "prioridades"),
              campoTexto("Expectativas e como imagina o jardim ideal", f.objetivos, "jardimIdeal", "longo"),
              campoCompleto("Referências visuais / inspirações (links ou descrição)", f.objetivos, "referencias", "text", "Ex.: Pinterest, projetos de referência..."),
            ], true),
          );
          return grade;
        },
      },
      {
        id: "uso-programa",
        rotulo: "3–4. Usuários & Programa",
        render: () => {
          const grade = ui.elemento("div", undefined, "formulario-comercial");
          grade.append(
            campoTexto("Perfil dos moradores / família", rascunho, "familia", "text", "Ex.: Casal com 2 crianças"),
            campoTexto("Como utilizam atualmente as áreas externas?", f.uso, "comoUsa"),
            campoTexto("Frequência de uso do jardim", f.uso, "frequencia"),
            campoTexto("Recebem visitas / desejam receber?", f.uso, "visitas"),
            campoTexto("Crianças que utilizam o espaço?", f.uso, "criancas"),
            campoTexto("Idosos ou pessoas com mobilidade reduzida?", f.uso, "idososAcessibilidade"),
            campoTexto("Animais domésticos (pets)", rascunho, "pets", "text", "Ex.: 1 cachorro porte médio"),
            campoTexto("Necessidade de espaço específico para pets?", f.uso, "espacoPets"),
            chipsSelecao("Perfil predominante do espaço", ["Convivência", "Contemplação", "Lazer"], f.uso, "perfilAmbiente"),
            campoCompleto("Necessidade de privacidade em relação aos vizinhos?", f.uso, "privacidade"),
            blocoRecolhivel("4. Programa de necessidades e ambientes desejados", "Usos e espaços para compor o projeto", [
              chipsSelecao("Ambientes / equipamentos desejados", opcoesPrograma, f.programa, "ambientes", {
                permitirOutro: true,
                placeholderOutro: "Outro ambiente (ex.: Orquidário)...",
              }),
              campoCompleto("Detalhes e observações do programa", f.programa, "detalhes", "longo"),
            ], true),
          );
          return grade;
        },
      },
      {
        id: "estetica-vegetal",
        rotulo: "5–6. Estética & Plantas",
        render: () => {
          const grade = ui.elemento("div", undefined, "formulario-comercial");
          grade.append(
            chipsSelecao("5. Estilo de jardim preferido", opcoesEstilos, f.estetica, "estilos", {
              permitirOutro: true,
              placeholderOutro: "Outro estilo...",
            }),
            campoSelect("Densidade de vegetação", ["", "Vegetação exuberante", "Equilibrada", "Composições mais limpas"], f.estetica, "densidade"),
            campoSelect("Traçado / geometria", ["", "Simétrico / formal", "Misto", "Orgânico"], f.estetica, "geometria"),
            campoTexto("Foco (flores, folhagens, comestíveis/frutíferas)", f.estetica, "focoVegetal"),
            campoTexto("Preferência por espécies nativas?", f.estetica, "nativas"),
            campoTexto("Gosta de árvores de grande porte?", f.estetica, "arvoresGrandePorte"),
            campoTexto("Preferência por cores", f.estetica, "cores"),
            chipsSelecao("Materiais que agradam mais", opcoesMateriais, rascunho, "materiais", {
              permitirOutro: true,
              placeholderOutro: "Outro material (ex.: Aço Corten)...",
            }),
            campoCompleto("Estilos ou elementos que NÃO agradam", f.estetica, "naoAgrada", "longo"),
            blocoRecolhivel("6. Preferências vegetais", "Espécies desejadas, restrições e preservação", [
              chipsSelecao("Interesses vegetais e comportamento", opcoesInteressesVegetais, f.vegetal, "interesses"),
              campoTexto("Plantas favoritas", f.vegetal, "favoritas"),
              campoTexto("Plantas que NÃO gostaria de utilizar", f.vegetal, "evitar"),
              campoCompleto("Plantas com valor afetivo a preservar", f.vegetal, "afetivas"),
            ], true),
          );
          return grade;
        },
      },
      {
        id: "manutencao-orcamento",
        rotulo: "7–8. Manutenção & Orçamento",
        render: () => {
          const grade = ui.elemento("div", undefined, "formulario-comercial");
          grade.append(
            campoSelect("Quem fará a manutenção?", ["", "Próprio cliente", "Jardineiro / equipe fixa", "A contratar / eventual"], f.manutencao, "responsavel"),
            campoSelect("Nível de manutenção aceitável", ["", "Baixa manutenção", "Moderada", "Intensiva"], f.manutencao, "nivel"),
            campoTexto("Frequência de manutenção desejada", f.manutencao, "frequencia"),
            campoTexto("Tempo disponível do cliente para cuidados", f.manutencao, "tempoDisponivel"),
            campoSelect("Aceita podas frequentes?", ["", "Sim", "Parcialmente", "Não"], f.manutencao, "aceitaPodas"),
            campoSelect("Aceita reposição periódica de plantas?", ["", "Sim", "Parcialmente", "Não"], f.manutencao, "aceitaReposicao"),
            campoSelect("Interesse em automatizar irrigação?", ["", "Sim", "Talvez", "Não"], f.manutencao, "irrigacaoAuto"),
            blocoRecolhivel("8. Orçamento e investimento", "Limites, etapas e prioridades", [
              campoTexto("Orçamento definido para implantação", f.orcamento, "implantacao", "text", "Ex.: Até R$ 35.000"),
              campoTexto("Orçamento separado para elaboração do projeto?", f.orcamento, "projetoSeparado"),
              campoSelect("Execução integral ou por etapas?", ["", "Integral", "Por etapas / gradual", "A definir"], f.orcamento, "execucao"),
              campoTexto("Limite para manutenção mensal", f.orcamento, "limiteManutencao"),
              campoCompleto("Elementos prioritários no investimento", f.orcamento, "prioritarios"),
              campoSelect("Aceita alternativas de materiais/espécies p/ adequação?", ["", "Sim", "Com aprovação prévia", "Não"], f.orcamento, "aceitaAlternativas"),
            ], true),
            campoCompleto("Observações gerais do briefing", rascunho, "briefingNotas", "longo"),
          );
          return grade;
        },
      },
    ];

    return criarNavegadorSubAbas(subAbas).wrap;
  }

  function renderizarTecnico(rascunho) {
    const f = rascunho.ficha;
    let nav;

    const subAbas = [
      {
        id: "terreno-legal",
        rotulo: "9–10, 20. Terreno, Legal & Topografia",
        render: () => {
          const grade = ui.elemento("div", undefined, "formulario-comercial");
          grade.append(
            campoTexto("Área total do terreno (m²)", f.terreno, "areaTotal"),
            campoTexto("Área construída (m²)", f.terreno, "areaConstruida"),
            campoTexto("Área disponível para paisagismo (m²)", rascunho, "areaTerreno"),
            campoTexto("Dimensões dos espaços externos", f.terreno, "dimensoes", "text", "Ex.: Frente 12x5m, Fundos 12x8m"),
            chipsSelecao("9. Documentação e projetos disponíveis", opcoesDocsDisponiveis, f.terreno, "documentosDisponiveis"),
            chipsSelecao("9 & 20. Restrições legais, condomínio e condicionantes", opcoesRestricoes, f.terreno, "restricoesFlags", {
              permitirOutro: true,
              placeholderOutro: "Outra exigência ou restrição...",
            }),
            campoCompleto("Detalhes das restrições (prefeitura, condomínio, redes, laje)", f.terreno, "restricoesNotas", "longo"),
            blocoRecolhivel("10. Condições topográficas", "Declividade, arrimos e movimentação de terra", [
              campoSelect("Perfil do terreno", ["", "Plano", "Inclinado", "Irregular"], f.terreno, "topografiaPerfil"),
              campoTexto("Declividade aproximada", f.terreno, "declividade"),
              campoTexto("Diferenças de nível", f.terreno, "diferencasNivel"),
              campoTexto("Necessidade de movimentação de terra", f.terreno, "movimentacaoTerra"),
              chipsSelecao("Elementos e ocorrências topográficas", opcoesTopoElementos, f.terreno, "elementosTopografia"),
            ], true),
          );
          return grade;
        },
      },
      {
        id: "setores-insolacao",
        rotulo: "11–12. Setores, Insolação & Clima",
        render: () => {
          const wrap = ui.elemento("div", undefined, "pilha");

          const legenda = ui.elemento("div", undefined, "ficha-legenda-solar");
          legenda.append(
            ui.elemento("strong", "Referência rápida de insolação:"),
            ui.elemento("span", "Sol pleno: ≥ 6h diretas · Meia-sombra: parcial · Sombra: pouca/nenhuma · Luz difusa: sem sol direto."),
          );

          const setoresCab = ui.elemento("div", undefined, "ficha-setores-topo");
          const titWrap = ui.elemento("div");
          titWrap.append(
            ui.elemento("h3", "Setores / Áreas do imóvel", "ficha-secao-titulo"),
            ui.elemento("p", "Cadastre cada área (ex.: Frente, Fundos) com sua face solar. Esses setores aparecem automaticamente na aba de Iluminação.", "ficha-secao-desc"),
          );

          const listaSetores = ui.elemento("div", undefined, "ficha-setores-lista");

          const adicionarSetor = (nomePadrao = "") => {
            f.setores.push({
              id: regras.id(),
              nome: nomePadrao || ("Setor " + (f.setores.length + 1)),
              condicao: "",
              orientacao: "",
              periodoSol: "",
              sombraProjetada: "",
              notas: "",
            });
            sincronizarInsolacaoLegada(rascunho);
            renderizarSetores();
          };

          const botoesAdd = ui.elemento("div", undefined, "acoes");
          for (const sugestao of ["Jardim da frente", "Jardim dos fundos", "Lateral"]) {
            const atalho = ui.botao("+ " + sugestao, () => adicionarSetor(sugestao), true);
            atalho.classList.add("ficha-atalho-btn");
            botoesAdd.append(atalho);
          }
          botoesAdd.append(ui.botao("+ Novo setor", () => adicionarSetor("")));
          setoresCab.append(titWrap, botoesAdd);

          function renderizarSetores() {
            if (!f.setores.length) {
              listaSetores.replaceChildren(ui.elemento("p",
                "Nenhum setor cadastrado ainda. Adicione áreas como \"Jardim da frente\" (Face Sul) e \"Fundos\" (Face Norte) para mapear microclimas distintos.",
                "ficha-vazio-inline"));
              return;
            }
            listaSetores.replaceChildren(...f.setores.map((setor, idx) => {
              const card = ui.elemento("div", undefined, "ficha-setor-card");
              const topo = ui.elemento("div", undefined, "ficha-setor-topo");
              const inpNome = ui.elemento("input", undefined, "ficha-setor-nome");
              inpNome.type = "text";
              inpNome.value = setor.nome;
              inpNome.placeholder = "Nome do setor (ex.: Jardim da frente)";
              inpNome.setAttribute("aria-label", "Nome do setor " + (idx + 1));
              inpNome.addEventListener("input", () => { setor.nome = inpNome.value; });

              const btnRem = ui.elemento("button", "×", "despesa-remover-btn");
              btnRem.type = "button";
              btnRem.title = "Remover setor";
              btnRem.setAttribute("aria-label", "Remover setor " + (setor.nome || ""));
              btnRem.addEventListener("click", () => {
                f.setores.splice(idx, 1);
                sincronizarInsolacaoLegada(rascunho);
                renderizarSetores();
              });
              topo.append(inpNome, btnRem);

              const grade = ui.elemento("div", undefined, "formulario-comercial");
              grade.append(
                campoSelect("Condição de insolação", ["", ...opcoesInsolacao], setor, "condicao", () => sincronizarInsolacaoLegada(rascunho)),
                campoSelect("Face / orientação solar", opcoesOrientacao, setor, "orientacao"),
                campoSelect("Período de incidência solar", opcoesPeriodoSol, setor, "periodoSol"),
                campoTexto("Sombras projetadas (construções/árvores)", setor, "sombraProjetada"),
                campoCompleto("Notas do setor", setor, "notas", "text", "Ex.: Sol forte à tarde, parede reflete calor..."),
              );
              card.append(topo, grade);
              return card;
            }));
          }

          renderizarSetores();

          const resumoLegado = chipsSelecao("Resumo geral de insolação (opcional / compatibilidade)", opcoesInsolacao, rascunho, "insolacao");
          const blocoClima = blocoRecolhivel("12. Condições climáticas e microclima", "Opcional · ventos, ilhas de calor, chuvas", [
            campoTexto("Orientação geográfica / posição do Norte", f.clima, "orientacaoGeral"),
            campoTexto("Temperaturas médias e sazonais", f.clima, "temperaturas"),
            campoTexto("Períodos de estiagem e chuvas", f.clima, "estiagemChuvas"),
            campoTexto("Umidade relativa do ar", f.clima, "umidade"),
            campoTexto("Ventos predominantes / corredores de vento", f.clima, "ventos"),
            campoCompleto("Áreas com retenção de calor (ilhas) ou mais úmidas", f.clima, "ilhasCalorUmidade"),
          ], false);

          wrap.append(legenda, setoresCab, listaSetores, resumoLegado, blocoClima);
          return wrap;
        },
      },
      {
        id: "solo-agua-flora",
        rotulo: "13–16. Solo, Água & Vegetação",
        render: () => {
          const grade = ui.elemento("div", undefined, "formulario-comercial");

          const labCamposWrap = ui.elemento("div", undefined, "formulario-comercial campo-completo");
          const renderLab = () => {
            labCamposWrap.hidden = !f.solo.incluirLab;
          };
          const chkLab = ui.elemento("input");
          chkLab.type = "checkbox";
          chkLab.checked = Boolean(f.solo.incluirLab);
          chkLab.addEventListener("change", () => {
            f.solo.incluirLab = chkLab.checked;
            renderLab();
          });
          const lblLab = ui.elemento("label", undefined, "campo campo-completo ficha-toggle-inline");
          lblLab.append(chkLab, ui.elemento("span", "Incluir análise laboratorial do solo (opcional: pH, nutrientes, CTC)"));
          labCamposWrap.append(
            campoTexto("pH do solo", f.solo, "labPh", "text", "Ex.: 5,8"),
            campoTexto("Matéria orgânica", f.solo, "labMo"),
            campoTexto("Fósforo (P)", f.solo, "labP"),
            campoTexto("Potássio (K)", f.solo, "labK"),
            campoTexto("Cálcio e Magnésio (Ca/Mg)", f.solo, "labCaMg"),
            campoTexto("Alumínio e acidez potencial", f.solo, "labAl"),
            campoTexto("Capacidade de troca catiônica (CTC)", f.solo, "labCtc"),
          );
          renderLab();

          grade.append(
            blocoRecolhivel("13. Caracterização e análise do solo", "Textura, compactação, permeabilidade", [
              campoTexto("Tipo de solo predominante", f.solo, "tipoPredominante"),
              campoSelect("Textura aparente", ["", "Arenosa", "Argilosa", "Intermediária"], f.solo, "textura"),
              campoTexto("Profundidade da camada útil", f.solo, "profundidade"),
              campoTexto("Grau de compactação", f.solo, "compactacao"),
              campoTexto("Presença de entulho ou aterro", f.solo, "entulhoAterro"),
              campoTexto("Matéria orgânica aparente", f.solo, "materiaOrganica"),
              campoTexto("Capacidade de infiltração / permeabilidade", f.solo, "infiltracao"),
              campoTexto("Necessidade de correção física/química?", f.solo, "correcaoAnalise"),
              lblLab,
              labCamposWrap,
            ], true),
            blocoRecolhivel("14. Drenagem e manejo das águas pluviais", "Escoamento, alagamentos e jardins de chuva", [
              campoCompleto("Como ocorre o escoamento da água da chuva?", f.drenagem, "escoamento"),
              chipsSelecao("Ocorrências observadas", ["Pontos de alagamento", "Áreas com encharcamento", "Infiltração junto às edificações"], f.drenagem, "problemas"),
              chipsSelecao("Infraestrutura de drenagem existente", ["Ralos e caixas", "Canaletas", "Drenagem subterrânea"], f.drenagem, "infraDrenagem"),
              campoTexto("Destino da água pluvial", f.drenagem, "destinoPluvial"),
              campoTexto("Possibilidade de jardim de chuva / retenção?", f.drenagem, "solucoesRetencao"),
            ], false),
            blocoRecolhivel("15. Recursos hídricos e irrigação", "Pontos de água, pressão, setorização", [
              campoTexto("Fonte de abastecimento", f.hidrica, "fonte"),
              campoTexto("Ponto de água no jardim", f.hidrica, "pontoAgua"),
              campoTexto("Pressão disponível", f.hidrica, "pressao"),
              campoTexto("Reservatório existente", f.hidrica, "reservatorio"),
              campoTexto("Sistema de irrigação instalado?", f.hidrica, "sistemaInstalado"),
              campoTexto("Possibilidade de captação de água da chuva?", f.hidrica, "captacaoChuva"),
              campoTexto("Necessidade de setorização da irrigação", f.hidrica, "setorizacao"),
              campoTexto("Áreas com irrigação diferenciada", f.hidrica, "areasDiferenciadas"),
            ], false),
            blocoRecolhivel("16. Vegetação existente e diagnóstico fitossanitário", "Espécies presentes, manejo e preservação", [
              campoCompleto("Espécies presentes, quantidade aproximada e porte", f.vegetacaoExistente, "especiesPorte", "longo"),
              campoTexto("Estado fitossanitário (pragas / doenças)", f.vegetacaoExistente, "fitossanitario"),
              campoTexto("Raízes expostas, conflitos ou plantas invasoras", f.vegetacaoExistente, "conflitosInvasoras"),
              campoCompleto("Manejo: preservar, transplantar ou avaliação especializada?", f.vegetacaoExistente, "destino", "longo"),
            ], false),
          );
          return grade;
        },
      },
      {
        id: "infra-ilum-acess",
        rotulo: "17–19. Infra, Iluminação & Acessos",
        render: () => {
          const grade = ui.elemento("div", undefined, "formulario-comercial");

          /* Seção 18 vinculada dinamicamente aos setores cadastrados em 11-12 */
          const blocoSetoresIlum = ui.elemento("div", undefined, "campo campo-completo ficha-ilum-setores");
          blocoSetoresIlum.append(ui.elemento("span", "Quais áreas precisam de iluminação? (vinculado aos Setores)"));
          const setoresNomes = (f.setores || []).map((s) => s.nome.trim()).filter(Boolean);
          if (setoresNomes.length) {
            blocoSetoresIlum.append(chipsSelecao("Selecione os setores cadastrados ou adicione outros", setoresNomes, f.iluminacao, "setoresAlvo", {
              permitirOutro: true,
              placeholderOutro: "Outra área iluminada...",
            }));
          } else {
            const aviso = ui.elemento("div", undefined, "ficha-aviso-setores");
            aviso.append(
              ui.elemento("span", "Nenhum setor cadastrado na aba \"11–12. Setores, Insolação & Clima\". Você pode cadastrá-los lá ou listar áreas abaixo."),
              ui.botao("Ir para Setores", () => nav?.irPara("setores-insolacao"), true),
            );
            blocoSetoresIlum.append(
              aviso,
              chipsSelecao("Áreas que precisam de iluminação", [], f.iluminacao, "setoresAlvo", {
                permitirOutro: true,
                placeholderOutro: "Ex.: Jardim da frente, Caminho lateral...",
              }),
            );
          }

          grade.append(
            blocoRecolhivel("17. Infraestrutura e elementos construídos", "Marque o que já existe ou descreva abaixo", [
              chipsSelecao("Elementos existentes no imóvel", opcoesInfraestrutura, f.infraestrutura, "elementos", {
                permitirOutro: true,
                placeholderOutro: "Outro elemento construído...",
              }),
              campoCompleto("Descrição livre do que existe (muros, pisos, caminhos, pergolados...)", f.infraestrutura, "detalhes", "longo"),
            ], true),
            blocoRecolhivel("18. Iluminação paisagística", "Áreas, finalidade e temperatura de cor", [
              blocoSetoresIlum,
              chipsSelecao("Finalidade da iluminação", opcoesIlumFinalidade, f.iluminacao, "finalidade"),
              chipsSelecao("Elementos e tipologias de interesse", opcoesIlumElementos, f.iluminacao, "elementos"),
              campoSelect("Temperatura de cor preferida", ["", "Luz quente (2700K–3000K)", "Luz neutra (4000K)", "Luz fria", "Mista conforme ambiente"], f.iluminacao, "temperaturaCor"),
              campoTexto("Pontos de energia disponíveis e automação", f.iluminacao, "energiaAutomacao"),
            ], true),
            blocoRecolhivel("19. Acessibilidade e circulação", "Acessos, larguras, desníveis e pisos", [
              campoTexto("Acessos principais e secundários", f.acessibilidade, "acessos"),
              campoTexto("Caminhos definidos e largura adequada?", f.acessibilidade, "circulacaoLargura"),
              campoTexto("Desníveis, rampas ou pisos escorregadios", f.acessibilidade, "pisosDesniveis"),
              campoTexto("Necessidade de circulação acessível / manobra?", f.acessibilidade, "acessivelManobra"),
              campoCompleto("Conflitos entre circulação e vegetação", f.acessibilidade, "conflitoVegetacao"),
            ], false),
          );
          return grade;
        },
      },
    ];

    nav = criarNavegadorSubAbas(subAbas);
    return nav.wrap;
  }

  function renderizarDocumentacao(rascunho) {
    const doc = rascunho.ficha.documentacao;
    const wrap = ui.elemento("div", undefined, "pilha");

    const resumoTxt = ui.elemento("strong", "", "ficha-docs-contador");
    const atualizarContagem = () => {
      const coletados = doc.itens.filter((it) => it.status === "coletado").length;
      resumoTxt.textContent = coletados + " de " + doc.itens.length + " itens coletados";
    };
    atualizarContagem();

    const acoesDoc = ui.elemento("div", undefined, "acoes");
    const msgCopia = ui.elemento("small", "", "ficha-docs-nota");
    const btnCopiar = ui.botao("Copiar resumo completo", () => {
      const txt = gerarTextoResumoFicha(rascunho);
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(txt).then(
          () => { msgCopia.textContent = "Resumo copiado para a área de transferência."; },
          () => { msgCopia.textContent = "Não foi possível copiar automaticamente."; },
        );
      } else {
        msgCopia.textContent = "Resumo preparado (" + txt.length + " caracteres).";
      }
    }, true);
    acoesDoc.append(btnCopiar);

    const topo = ui.elemento("div", undefined, "cartao ficha-docs-topo");
    topo.append(
      resumoTxt,
      campoCompleto(
        "Pasta de fotos, vídeos e arquivos na nuvem (link externo)",
        doc,
        "pastaNuvem",
        "url",
        "https://drive.google.com/...",
      ),
      acoesDoc,
      msgCopia,
      ui.elemento("small",
        "No modo offline, armazene links e o checklist de coleta aqui para manter o backup leve e rápido.",
        "ficha-docs-nota"),
    );

    const lista = ui.elemento("div", undefined, "ficha-docs-lista");
    for (const item of doc.itens) {
      const row = ui.elemento("div", undefined, "ficha-doc-item");
      const info = ui.elemento("div", undefined, "ficha-doc-info");
      info.append(
        ui.elemento("strong", item.titulo),
        ui.elemento("small", item.finalidade),
      );

      const sel = ui.elemento("select", undefined, "ficha-doc-status");
      sel.setAttribute("aria-label", "Status de " + item.titulo);
      for (const [val, rot] of [["pendente", "Pendente"], ["coletado", "Coletado"], ["na", "Não se aplica"]]) {
        const opt = ui.elemento("option", rot);
        opt.value = val;
        sel.append(opt);
      }
      sel.value = item.status || "pendente";
      sel.addEventListener("change", () => {
        item.status = sel.value;
        row.dataset.status = item.status;
        atualizarContagem();
      });
      row.dataset.status = sel.value;

      const inpObs = ui.elemento("input", undefined, "ficha-doc-obs");
      inpObs.type = "text";
      inpObs.value = item.observacao || "";
      inpObs.placeholder = "Observação ou nome do arquivo...";
      inpObs.setAttribute("aria-label", "Observação para " + item.titulo);
      inpObs.addEventListener("input", () => { item.observacao = inpObs.value; });

      const desktop = typeof window !== "undefined" ? window.FloraDesktop : null;
      if (desktop?.ativo) {
        const acoesItem = ui.elemento("div", undefined, "acoes");
        const btnAnexar = ui.botao("Anexar", async () => {
          try {
            const res = await desktop.anexarArquivoCampo(rascunho.nome || "Cliente", item.titulo);
            if (!res?.ok) return;
            item.status = "coletado";
            sel.value = "coletado";
            row.dataset.status = "coletado";
            item.observacao = res.nomeArquivo + (res.emNuvemLocal ? " (pasta BYO)" : "");
            inpObs.value = item.observacao;
            atualizarContagem();
          } catch {
            // Mantém fluxo se usuário cancelar ou arquivo estiver inacessível.
          }
        }, true);
        btnAnexar.classList.add("ficha-atalho-btn");
        acoesItem.append(btnAnexar);
        row.append(info, sel, inpObs, acoesItem);
      } else {
        row.append(info, sel, inpObs);
      }
      lista.append(row);
    }

    wrap.append(topo, lista);
    return wrap;
  }

  function gerarTextoResumoFicha(cliente) {
    const f = regras.prepararFichaCliente(cliente?.ficha);
    const linhas = [];
    const addBloco = (titulo, pares) => {
      const preenchidos = pares.filter(([, val]) => String(val || "").trim());
      if (!preenchidos.length) return;
      linhas.push("## " + titulo);
      for (const [rot, val] of preenchidos) linhas.push("- " + rot + ": " + String(val).trim());
      linhas.push("");
    };

    linhas.push("# Ficha de Briefing e Levantamento — " + (cliente?.nome || "Cliente"));
    linhas.push("");
    addBloco("1. Identificação e Imóvel", [
      ["Contato / Responsável", cliente?.contato],
      ["Telefone", cliente?.telefone],
      ["E-mail", cliente?.email],
      ["Endereço", cliente?.endereco],
      ["Cidade / UF", f.geral.cidadeUf],
      ["Tipo de imóvel", cliente?.tipoImovel],
      ["Posse", f.geral.posse],
      ["Habitado", f.geral.habitado],
      ["Situação", cliente?.situacaoObra],
      ["Moradores / Uso externo", [f.geral.qtdMoradores, f.geral.usuariosExternos].filter(Boolean).join(" · ")],
    ]);
    addBloco("2–4. Objetivos, Uso & Programa", [
      ["Objetivo principal", f.objetivos.principal],
      ["Motivação / Problemas", [f.objetivos.motivacao, f.objetivos.problemasAtuais].filter(Boolean).join(" · ")],
      ["Jardim ideal / Prioridades", [f.objetivos.jardimIdeal, f.objetivos.prioridades].filter(Boolean).join(" · ")],
      ["Família / Pets", [cliente?.familia, cliente?.pets, f.uso.espacoPets].filter(Boolean).join(" · ")],
      ["Perfil do espaço", f.uso.perfilAmbiente],
      ["Privacidade", f.uso.privacidade],
      ["Ambientes desejados", f.programa.ambientes],
      ["Detalhes do programa", f.programa.detalhes],
    ]);
    addBloco("5–8. Estética, Vegetação, Manutenção & Orçamento", [
      ["Estilos", f.estetica.estilos],
      ["Materiais", cliente?.materiais],
      ["Não agrada", f.estetica.naoAgrada],
      ["Interesses vegetais", f.vegetal.interesses],
      ["Plantas favoritas / preservar", [f.vegetal.favoritas, f.vegetal.afetivas].filter(Boolean).join(" · ")],
      ["Evitar", f.vegetal.evitar],
      ["Manutenção", [f.manutencao.responsavel, f.manutencao.nivel, f.manutencao.frequencia].filter(Boolean).join(" · ")],
      ["Orçamento implantação / execução", [f.orcamento.implantacao, f.orcamento.execucao].filter(Boolean).join(" · ")],
    ]);
    addBloco("9–10, 20. Terreno, Legal & Topografia", [
      ["Áreas (total / construída / paisagismo)", [f.terreno.areaTotal, f.terreno.areaConstruida, cliente?.areaTerreno].filter(Boolean).join(" / ")],
      ["Documentos disponíveis", f.terreno.documentosDisponiveis],
      ["Restrições legais / condicionantes", [f.terreno.restricoesFlags, f.terreno.restricoesNotas].filter(Boolean).join(" · ")],
      ["Topografia", [f.terreno.topografiaPerfil, f.terreno.declividade, f.terreno.elementosTopografia].filter(Boolean).join(" · ")],
    ]);
    if (f.setores.length) {
      linhas.push("## 11. Setores e Insolação");
      for (const s of f.setores) {
        const desc = [s.condicao, s.orientacao && ("Face " + s.orientacao), s.periodoSol, s.sombraProjetada, s.notas]
          .filter(Boolean).join(" · ");
        linhas.push("- " + (s.nome || "Setor") + (desc ? ": " + desc : ""));
      }
      linhas.push("");
    }
    addBloco("13–19. Solo, Água, Infraestrutura & Iluminação", [
      ["Solo", [f.solo.tipoPredominante, f.solo.textura, f.solo.incluirLab ? ("pH " + f.solo.labPh) : ""].filter(Boolean).join(" · ")],
      ["Drenagem", [f.drenagem.escoamento, f.drenagem.problemas].filter(Boolean).join(" · ")],
      ["Irrigação / Hídrica", [f.hidrica.fonte, f.hidrica.setorizacao, f.hidrica.automacao].filter(Boolean).join(" · ")],
      ["Infraestrutura existente", [f.infraestrutura.elementos, f.infraestrutura.detalhes].filter(Boolean).join(" · ")],
      ["Iluminação (setores / finalidade / cor)", [f.iluminacao.setoresAlvo, f.iluminacao.finalidade, f.iluminacao.temperaturaCor].filter(Boolean).join(" · ")],
    ]);
    const coletados = f.documentacao.itens.filter((it) => it.status === "coletado");
    addBloco("21. Documentação de Campo", [
      ["Pasta na nuvem", f.documentacao.pastaNuvem],
      ["Itens coletados (" + coletados.length + "/" + f.documentacao.itens.length + ")", coletados.map((it) => it.titulo).join(", ")],
    ]);
    return linhas.join("\n").trim();
  }

  function abrirResumoFicha(cliente, ancora) {
    const texto = gerarTextoResumoFicha(cliente);
    ui.abrirModalContextual({
      titulo: "Resumo da ficha · " + (cliente?.nome || "Cliente"),
      subtitulo: "Briefing e levantamento técnico consolidados",
      tamanho: "amplo",
      origemEl: ancora,
      modo: "consulta",
      montar: ({ adicionarAcaoEsquerda }) => {
        const box = ui.elemento("div", undefined, "pilha");
        const statusCopia = ui.elemento("small", "", "ficha-docs-nota");
        const pre = ui.elemento("pre", texto, "ficha-resumo-texto");
        box.append(pre, statusCopia);

        const btnCopiar = ui.botao("Copiar texto", () => {
          if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(texto).then(
              () => { statusCopia.textContent = "Resumo copiado com sucesso."; },
              () => { statusCopia.textContent = "Não foi possível copiar automaticamente."; },
            );
          } else {
            statusCopia.textContent = "Texto pronto para seleção manual.";
          }
        }, true);
        const btnImprimir = ui.botao("Imprimir / PDF", () => window.print(), true);
        adicionarAcaoEsquerda(btnCopiar);
        adicionarAcaoEsquerda(btnImprimir);
        return box;
      },
    });
  }

  return {
    tiposImovel,
    situacoesObra,
    opcoesInsolacao,
    opcoesMateriais,
    renderizarBriefing,
    renderizarTecnico,
    renderizarDocumentacao,
    gerarTextoResumoFicha,
    abrirResumoFicha,
  };
})();
