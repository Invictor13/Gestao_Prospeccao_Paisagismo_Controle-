Paisagismo.telaNuvemByo = (() => {
  const ui = Paisagismo.ui;

  function abrir({ dados, restaurarBackup, status }) {
    const desktop = typeof window !== "undefined" ? window.FloraDesktop : null;
    if (!desktop?.ativo) return;

    ui.abrirModalContextual({
      titulo: "Banco local, Criptografia & BYO Cloud",
      subtitulo: "Seus dados ficam no seu dispositivo e na sua própria nuvem",
      tamanho: "padrao",
      modo: "consulta",
      montar: () => {
        const wrap = ui.elemento("div", undefined, "pilha");
        const feedback = ui.elemento("small", "", "ficha-docs-nota");

        const infoBox = ui.elemento("section", undefined, "cartao");
        const infoTexto = ui.elemento("p", "Carregando informações do armazenamento local...");
        infoBox.append(ui.elemento("h3", "1. Banco de Dados Local", "ficha-secao-titulo"), infoTexto);

        const segBox = ui.elemento("section", undefined, "cartao pilha");
        const segTitulo = ui.elemento("h3", "2. Criptografia AES-256-GCM", "ficha-secao-titulo");
        const segDesc = ui.elemento("p", "Proteja o banco SQLite local e o arquivo de sincronização com senha (PBKDF2 + AES-256-GCM).", "ficha-secao-desc");
        const inpSenha = ui.elemento("input");
        inpSenha.type = "password";
        inpSenha.placeholder = "Digite a nova senha (ou deixe vazio para remover)";
        inpSenha.setAttribute("aria-label", "Senha de criptografia");
        const btnAplicarSenha = ui.botao("Aplicar / atualizar criptografia", async () => {
          try {
            const res = await desktop.definirCriptografia(inpSenha.value, dados());
            inpSenha.value = "";
            feedback.textContent = res.cifrado
              ? "Criptografia AES-256-GCM ativada para o banco local e nuvem."
              : "Criptografia removida; banco salvo localmente sem senha.";
            atualizarInfo();
          } catch (e) {
            feedback.textContent = "Erro ao configurar criptografia: " + (e?.message || e);
          }
        }, true);
        segBox.append(segTitulo, segDesc, inpSenha, btnAplicarSenha);

        const pastaBox = ui.elemento("section", undefined, "cartao pilha");
        const pastaTitulo = ui.elemento("h3", "3. BYO Cloud · Pasta Sincronizada (Google Drive Desktop / OneDrive)", "ficha-secao-titulo");
        const pastaAtual = ui.elemento("small", "Nenhuma pasta selecionada.", "ficha-docs-nota");
        const acoesPasta = ui.elemento("div", undefined, "acoes");
        const btnEscolherPasta = ui.botao("Escolher pasta", async () => {
          const r = await desktop.escolherPastaSync();
          if (r?.ok) {
            feedback.textContent = "Pasta BYO configurada: " + r.pastaSync;
            atualizarInfo();
          }
        }, true);
        const btnSyncPasta = ui.botao("Enviar agora para a pasta", async () => {
          try {
            const r = await desktop.sincronizarPasta(dados());
            if (!r?.ok) {
              feedback.textContent = "Escolha uma pasta de sincronização primeiro.";
              return;
            }
            feedback.textContent = "Sincronizado em " + r.arquivo;
            atualizarInfo();
          } catch (e) {
            feedback.textContent = "Falha ao sincronizar pasta: " + (e?.message || e);
          }
        });
        const btnImportarPasta = ui.botao("Importar da pasta", async () => {
          try {
            const bruto = await desktop.importarDaPasta();
            if (restaurarBackup(bruto)) {
              feedback.textContent = "Dados restaurados a partir da pasta BYO.";
              status?.("Dados importados da pasta sincronizada.");
            } else {
              feedback.textContent = "Não foi possível gravar os dados importados.";
            }
          } catch (e) {
            feedback.textContent = e?.message || "Erro ao importar da pasta.";
          }
        }, true);
        acoesPasta.append(btnEscolherPasta, btnSyncPasta, btnImportarPasta);
        pastaBox.append(pastaTitulo, pastaAtual, acoesPasta);

        const driveBox = ui.elemento("section", undefined, "cartao pilha");
        const driveTitulo = ui.elemento("h3", "4. BYO Cloud · API Direta Google Drive (drive.file)", "ficha-secao-titulo");
        const driveStatus = ui.elemento("small", "Desconectado.", "ficha-docs-nota");
        const inpClientId = ui.elemento("input");
        inpClientId.type = "text";
        inpClientId.placeholder = "Client ID OAuth Desktop (Google Cloud Console)";
        inpClientId.setAttribute("aria-label", "Google OAuth Client ID");
        const acoesDrive = ui.elemento("div", undefined, "acoes");

        const btnConectar = ui.botao("Conectar Google Drive", async () => {
          try {
            feedback.textContent = "Abrindo autorização no navegador...";
            await desktop.conectarGoogleDrive(inpClientId.value.trim());
            feedback.textContent = "Google Drive conectado com sucesso (escopo drive.file).";
            atualizarInfo();
          } catch (e) {
            feedback.textContent = "Erro ao conectar Google Drive: " + (e?.message || e);
          }
        }, true);
        const btnEnviarDrive = ui.botao("Enviar para o Drive", async () => {
          try {
            const r = await desktop.sincronizarGoogleDrive(dados());
            feedback.textContent = "Backup enviado para a pasta 'Flora em Folha' no Google Drive (" + r.arquivo + ").";
            atualizarInfo();
          } catch (e) {
            feedback.textContent = "Erro ao enviar para o Drive: " + (e?.message || e);
          }
        });
        const btnBaixarDrive = ui.botao("Restaurar do Drive", async () => {
          try {
            const bruto = await desktop.baixarGoogleDrive();
            if (restaurarBackup(bruto)) {
              feedback.textContent = "Backup do Google Drive restaurado neste computador.";
              status?.("Backup restaurado do Google Drive.");
            }
          } catch (e) {
            feedback.textContent = "Erro ao baixar do Drive: " + (e?.message || e);
          }
        }, true);
        const btnDesconectar = ui.botao("Desconectar", async () => {
          await desktop.desconectarGoogleDrive();
          feedback.textContent = "Google Drive desconectado.";
          atualizarInfo();
        }, true);

        acoesDrive.append(btnConectar, btnEnviarDrive, btnBaixarDrive, btnDesconectar);
        driveBox.append(driveTitulo, driveStatus, inpClientId, acoesDrive);

        async function atualizarInfo() {
          const info = await desktop.info();
          infoTexto.textContent = "Motor: " + (info.motor === "sqlite" ? "SQLite" : "JSON atômico")
            + " · Criptografia: " + (info.cifrado ? "Ativa (AES-256-GCM)" : "Desativada")
            + " · Arquivo: " + info.caminhoBanco;
          pastaAtual.textContent = info.pastaSync
            ? "Pasta atual: " + info.pastaSync + (info.ultimaSync ? " · Última sync: " + info.ultimaSync : "")
            : "Nenhuma pasta selecionada.";
          if (info.driveClientId && !inpClientId.value) inpClientId.value = info.driveClientId;
          driveStatus.textContent = info.driveConectado ? "Conectado ao Google Drive (escopo drive.file)." : "Desconectado.";
          btnEnviarDrive.disabled = !info.driveConectado;
          btnBaixarDrive.disabled = !info.driveConectado;
          btnDesconectar.hidden = !info.driveConectado;
        }

        atualizarInfo();
        wrap.append(infoBox, segBox, pastaBox, driveBox, feedback);
        return wrap;
      },
    });
  }

  return { abrir };
})();
