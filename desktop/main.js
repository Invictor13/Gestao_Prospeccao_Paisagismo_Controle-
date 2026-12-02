const { app, BrowserWindow, dialog, ipcMain, shell } = require("electron");
const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { criarRepositorio } = require("./repositorio");

let repositorio = null;
let senhaAtiva = "";
let janelaPrincipal = null;

function base64Url(buf) {
  return Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function obterAccessTokenDrive() {
  const cfg = repositorio.lerConfig();
  const tokens = cfg.driveTokens;
  if (!tokens?.access_token) throw new Error("Google Drive não conectado.");
  const expiraEm = Number(tokens.expira_em || 0);
  if (Date.now() < expiraEm - 60000) return tokens.access_token;
  if (!tokens.refresh_token || !cfg.driveClientId) {
    throw new Error("Sessão do Google Drive expirada. Conecte novamente.");
  }
  const resp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: cfg.driveClientId,
      grant_type: "refresh_token",
      refresh_token: tokens.refresh_token,
    }),
  });
  const novo = await resp.json();
  if (!resp.ok || !novo.access_token) throw new Error(novo.error_description || "Falha ao renovar token do Google Drive.");
  const atualizado = {
    ...tokens,
    access_token: novo.access_token,
    expira_em: Date.now() + (Number(novo.expires_in || 3600) * 1000),
  };
  repositorio.salvarConfig({ driveTokens: atualizado });
  return atualizado.access_token;
}

async function garantirPastaDrive(token, nomePasta) {
  const q = encodeURIComponent(`name='${nomePasta}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
  const busca = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const lista = await busca.json();
  if (lista.files?.length) return lista.files[0].id;

  const cria = await fetch("https://www.googleapis.com/drive/v3/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: nomePasta,
      mimeType: "application/vnd.google-apps.folder",
    }),
  });
  const pasta = await cria.json();
  if (!cria.ok || !pasta.id) throw new Error("Não foi possível criar a pasta no Google Drive.");
  return pasta.id;
}

async function buscarArquivoDrive(token, pastaId, nomeArquivo) {
  const q = encodeURIComponent(`name='${nomeArquivo}' and '${pastaId}' in parents and trashed=false`);
  const resp = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const json = await resp.json();
  return json.files?.[0] || null;
}

async function enviarArquivoJsonDrive(token, pastaId, nomeArquivo, conteudoTexto) {
  const existente = await buscarArquivoDrive(token, pastaId, nomeArquivo);
  const boundary = "flora_boundary_" + crypto.randomBytes(8).toString("hex");
  const metadata = existente
    ? { name: nomeArquivo }
    : { name: nomeArquivo, parents: [pastaId] };
  const corpo = [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    JSON.stringify(metadata),
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    conteudoTexto,
    `--${boundary}--`,
  ].join("\r\n");

  const url = existente
    ? `https://www.googleapis.com/upload/drive/v3/files/${existente.id}?uploadType=multipart`
    : "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart";
  const resp = await fetch(url, {
    method: existente ? "PATCH" : "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body: corpo,
  });
  if (!resp.ok) {
    const err = await resp.text();
    throw new Error("Falha ao enviar backup para o Google Drive: " + err);
  }
  return resp.json();
}

function iniciarFluxoOAuthDrive(clientId) {
  return new Promise((resolve, reject) => {
    const verifier = base64Url(crypto.randomBytes(32));
    const challenge = base64Url(crypto.createHash("sha256").update(verifier).digest());
    const state = base64Url(crypto.randomBytes(16));

    const server = http.createServer(async (req, res) => {
      try {
        const u = new URL(req.url, "http://127.0.0.1");
        if (u.pathname !== "/oauth/callback") {
          res.writeHead(404);
          res.end();
          return;
        }
        const code = u.searchParams.get("code");
        const stateRecebido = u.searchParams.get("state");
        const erro = u.searchParams.get("error");
        if (erro || !code || stateRecebido !== state) {
          res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
          res.end("<h2>Autorização cancelada ou inválida.</h2><p>Você pode fechar esta aba.</p>");
          server.close();
          reject(new Error(erro || "Autorização cancelada."));
          return;
        }

        const porta = server.address().port;
        const redirectUri = `http://127.0.0.1:${porta}/oauth/callback`;
        const resp = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            client_id: clientId,
            code,
            code_verifier: verifier,
            grant_type: "authorization_code",
            redirect_uri: redirectUri,
          }),
        });
        const tokens = await resp.json();
        if (!resp.ok || !tokens.access_token) {
          res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
          res.end("<h2>Não foi possível concluir a conexão.</h2><p>Verifique o Client ID e tente novamente.</p>");
          server.close();
          reject(new Error(tokens.error_description || "Falha ao obter token."));
          return;
        }

        repositorio.salvarConfig({
          driveClientId: clientId,
          driveTokens: {
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token || "",
            expira_em: Date.now() + (Number(tokens.expires_in || 3600) * 1000),
          },
        });
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end("<h2>Flora em Folha conectado ao Google Drive!</h2><p>Você pode fechar esta aba e voltar ao aplicativo.</p>");
        server.close();
        resolve({ ok: true });
      } catch (e) {
        server.close();
        reject(e);
      }
    });

    server.listen(0, "127.0.0.1", () => {
      const porta = server.address().port;
      const redirectUri = `http://127.0.0.1:${porta}/oauth/callback`;
      const authUrl = "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: "code",
        scope: "https://www.googleapis.com/auth/drive.file",
        code_challenge: challenge,
        code_challenge_method: "S256",
        access_type: "offline",
        prompt: "consent",
        state,
      }).toString();
      shell.openExternal(authUrl);
    });

    setTimeout(() => {
      try {
        server.close();
      } catch {}
    }, 180000);
  });
}

function registrarIpc() {
  ipcMain.on("flora:carregar-sincrono", (event) => {
    try {
      event.returnValue = repositorio.carregarEstado(senhaAtiva);
    } catch (erro) {
      event.returnValue = { status: "erro", erro: erro.message };
    }
  });

  ipcMain.on("flora:gravar-sincrono", (event, dados) => {
    try {
      const res = repositorio.gravarEstado(dados, senhaAtiva);
      event.returnValue = res;
    } catch (erro) {
      event.returnValue = { ok: false, erro: erro.message };
    }
  });

  ipcMain.handle("flora:desbloquear", (_event, senha) => {
    const res = repositorio.carregarEstado(String(senha || ""));
    if (res.status === "ok") senhaAtiva = String(senha || "");
    return res;
  });

  ipcMain.handle("flora:definir-criptografia", (_event, novaSenha, dadosAtuais) => {
    const s = String(novaSenha || "");
    repositorio.gravarEstado(dadosAtuais, s);
    senhaAtiva = s;
    const cfg = repositorio.lerConfig();
    if (cfg.pastaSync) repositorio.sincronizarPasta(dadosAtuais, s);
    return { ok: true, cifrado: Boolean(s) };
  });

  ipcMain.handle("flora:info", () => {
    const cfg = repositorio.lerConfig();
    return {
      ...repositorio.info(),
      versao: app.getVersion(),
      driveClientId: cfg.driveClientId || "",
      driveConectado: Boolean(cfg.driveTokens?.access_token),
    };
  });

  ipcMain.handle("flora:escolher-pasta-sync", async () => {
    const res = await dialog.showOpenDialog(janelaPrincipal, {
      title: "Escolha sua pasta do Google Drive, OneDrive ou pasta local de sincronização",
      properties: ["openDirectory", "createDirectory"],
    });
    if (res.canceled || !res.filePaths.length) return { ok: false, cancelado: true };
    const pasta = res.filePaths[0];
    repositorio.salvarConfig({ pastaSync: pasta });
    return { ok: true, pastaSync: pasta };
  });

  ipcMain.handle("flora:sincronizar-pasta", (_event, dados) => repositorio.sincronizarPasta(dados, senhaAtiva));

  ipcMain.handle("flora:importar-da-pasta", () => repositorio.importarDaPasta(senhaAtiva));

  ipcMain.handle("flora:anexar-arquivo-campo", async (_event, clienteNome, docTitulo) => {
    const res = await dialog.showOpenDialog(janelaPrincipal, {
      title: "Anexar arquivo — " + (docTitulo || "Documento"),
      properties: ["openFile"],
    });
    if (res.canceled || !res.filePaths.length) return { ok: false, cancelado: true };
    const info = repositorio.copiarAnexoCampo(res.filePaths[0], clienteNome, docTitulo);
    return { ok: true, ...info };
  });

  ipcMain.handle("flora:abrir-caminho", async (_event, caminho) => {
    if (!caminho || !fs.existsSync(caminho)) return false;
    await shell.openPath(caminho);
    return true;
  });

  ipcMain.handle("flora:configurar-drive", (_event, clientId) => {
    repositorio.salvarConfig({ driveClientId: String(clientId || "").trim() });
    return { ok: true };
  });

  ipcMain.handle("flora:conectar-google-drive", (_event, clientId) => {
    const cid = String(clientId || repositorio.lerConfig().driveClientId || "").trim();
    if (!cid) throw new Error("Informe o Client ID OAuth (Desktop) do Google Cloud.");
    return iniciarFluxoOAuthDrive(cid);
  });

  ipcMain.handle("flora:desconectar-google-drive", () => {
    repositorio.salvarConfig({ driveTokens: null });
    return { ok: true };
  });

  ipcMain.handle("flora:sincronizar-google-drive", async (_event, dados) => {
    const token = await obterAccessTokenDrive();
    const pastaId = await garantirPastaDrive(token, "Flora em Folha");
    const agora = new Date().toISOString();
    const jsonPlano = JSON.stringify({ ...dados, exportadoEm: agora }, null, 2);
    const nomeArq = senhaAtiva ? "backup-sincronizado.enc.json" : "backup-sincronizado.json";
    const conteudo = senhaAtiva ? repositorio.cifrarTexto(jsonPlano, senhaAtiva) : jsonPlano;
    await enviarArquivoJsonDrive(token, pastaId, nomeArq, conteudo);
    repositorio.salvarConfig({ ultimaSync: agora });
    return { ok: true, atualizadoEm: agora, cifrado: Boolean(senhaAtiva), arquivo: nomeArq };
  });

  ipcMain.handle("flora:baixar-google-drive", async () => {
    const token = await obterAccessTokenDrive();
    const pastaId = await garantirPastaDrive(token, "Flora em Folha");
    const arqCif = await buscarArquivoDrive(token, pastaId, "backup-sincronizado.enc.json");
    const arqPla = await buscarArquivoDrive(token, pastaId, "backup-sincronizado.json");
    const alvo = arqCif || arqPla;
    if (!alvo) throw new Error("Nenhum backup encontrado na pasta 'Flora em Folha' do Google Drive.");
    const resp = await fetch(`https://www.googleapis.com/drive/v3/files/${alvo.id}?alt=media`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) throw new Error("Não foi possível baixar o backup do Google Drive.");
    const texto = await resp.text();
    if (alvo.name.endsWith(".enc.json")) {
      if (!senhaAtiva) throw new Error("Este backup no Google Drive está cifrado. Desbloqueie ou informe sua senha de criptografia antes.");
      return JSON.parse(repositorio.decifrarTexto(texto, senhaAtiva));
    }
    return JSON.parse(texto);
  });
}

function criarJanela() {
  janelaPrincipal = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 380,
    minHeight: 600,
    title: "Flora em Folha",
    icon: path.join(__dirname, "..", "assets", "flora-em-folha.png"),
    autoHideMenuBar: true,
    backgroundColor: "#f7f5ee",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  janelaPrincipal.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });

  janelaPrincipal.loadFile(path.join(__dirname, "..", "index.html"));
}

app.whenReady().then(() => {
  const diretorioDados = path.join(app.getPath("userData"), "dados");
  repositorio = criarRepositorio(diretorioDados);
  registrarIpc();
  criarJanela();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) criarJanela();
  });
});

app.on("window-all-closed", () => {
  repositorio?.fechar?.();
  if (process.platform !== "darwin") app.quit();
});
