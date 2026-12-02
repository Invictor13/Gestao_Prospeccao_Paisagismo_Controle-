const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

let DatabaseSync = null;
try {
  ({ DatabaseSync } = require("node:sqlite"));
} catch {
  DatabaseSync = null;
}

const ITERACOES_PBKDF2 = 120000;

function derivarChave(senha, saltHex) {
  return crypto.pbkdf2Sync(String(senha), Buffer.from(saltHex, "hex"), ITERACOES_PBKDF2, 32, "sha256");
}

function cifrarTexto(textoPlano, senha) {
  const salt = crypto.randomBytes(16).toString("hex");
  const iv = crypto.randomBytes(12);
  const chave = derivarChave(senha, salt);
  const cipher = crypto.createCipheriv("aes-256-gcm", chave, iv);
  const cifrado = Buffer.concat([cipher.update(String(textoPlano), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return JSON.stringify({
    v: 1,
    alg: "AES-256-GCM",
    salt,
    iv: iv.toString("hex"),
    tag: tag.toString("hex"),
    dados: cifrado.toString("base64"),
  });
}

function decifrarTexto(pacoteJson, senha) {
  const pacote = typeof pacoteJson === "string" ? JSON.parse(pacoteJson) : pacoteJson;
  if (!pacote || pacote.alg !== "AES-256-GCM" || !pacote.salt || !pacote.iv || !pacote.tag || !pacote.dados) {
    throw new Error("Formato cifrado inválido.");
  }
  const chave = derivarChave(senha, pacote.salt);
  const decipher = crypto.createDecipheriv("aes-256-gcm", chave, Buffer.from(pacote.iv, "hex"));
  decipher.setAuthTag(Buffer.from(pacote.tag, "hex"));
  const plano = Buffer.concat([
    decipher.update(Buffer.from(pacote.dados, "base64")),
    decipher.final(),
  ]);
  return plano.toString("utf8");
}

function nomeSeguroArquivo(texto) {
  return String(texto || "item")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64) || "item";
}

function criarRepositorio(diretorioDados) {
  fs.mkdirSync(diretorioDados, { recursive: true });
  const caminhoDb = path.join(diretorioDados, "flora-em-folha.db");
  const caminhoFallback = path.join(diretorioDados, "flora-em-folha-estado.json");
  const caminhoConfig = path.join(diretorioDados, "config-desktop.json");

  let db = null;
  if (DatabaseSync) {
    db = new DatabaseSync(caminhoDb);
    db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS meta (
        chave TEXT PRIMARY KEY,
        valor TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS estado_principal (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        cifrado INTEGER NOT NULL DEFAULT 0,
        payload TEXT NOT NULL,
        atualizado_em TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS clientes (
        id TEXT PRIMARY KEY,
        nome TEXT NOT NULL,
        dados TEXT NOT NULL,
        atualizado_em TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS modelos (
        ordem INTEGER PRIMARY KEY,
        nome TEXT NOT NULL,
        dados TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS orcamentos (
        chave TEXT PRIMARY KEY,
        cliente_id TEXT NOT NULL,
        situacao TEXT NOT NULL,
        dados TEXT NOT NULL,
        data_emissao TEXT NOT NULL
      );
    `);
  }

  function lerConfig() {
    try {
      if (!fs.existsSync(caminhoConfig)) return { pastaSync: "", driveClientId: "", driveTokens: null, ultimaSync: "" };
      return { pastaSync: "", driveClientId: "", driveTokens: null, ultimaSync: "", ...JSON.parse(fs.readFileSync(caminhoConfig, "utf8")) };
    } catch {
      return { pastaSync: "", driveClientId: "", driveTokens: null, ultimaSync: "" };
    }
  }

  function salvarConfig(parcial) {
    const atual = lerConfig();
    const proximo = { ...atual, ...parcial };
    fs.writeFileSync(caminhoConfig, JSON.stringify(proximo, null, 2), "utf8");
    return proximo;
  }

  function lerRegistroBruto() {
    if (db) {
      const row = db.prepare("SELECT cifrado, payload, atualizado_em FROM estado_principal WHERE id = 1").get();
      if (!row) return null;
      return { cifrado: Boolean(row.cifrado), payload: row.payload, atualizadoEm: row.atualizado_em };
    }
    if (!fs.existsSync(caminhoFallback)) return null;
    const obj = JSON.parse(fs.readFileSync(caminhoFallback, "utf8"));
    return { cifrado: Boolean(obj.cifrado), payload: obj.payload, atualizadoEm: obj.atualizadoEm || "" };
  }

  function possuiDadosCifrados() {
    const reg = lerRegistroBruto();
    return Boolean(reg?.cifrado);
  }

  function carregarEstado(senha = "") {
    const reg = lerRegistroBruto();
    if (!reg) return { status: "vazio", dados: null, cifrado: false };
    if (reg.cifrado) {
      if (!senha) return { status: "bloqueado", dados: null, cifrado: true };
      const jsonPlano = decifrarTexto(reg.payload, senha);
      return { status: "ok", dados: JSON.parse(jsonPlano), cifrado: true, atualizadoEm: reg.atualizadoEm };
    }
    return { status: "ok", dados: JSON.parse(reg.payload), cifrado: false, atualizadoEm: reg.atualizadoEm };
  }

  function gravarEstado(dados, senha = "") {
    const agora = new Date().toISOString();
    const jsonPlano = JSON.stringify(dados);
    const cifrado = Boolean(senha);
    const payload = cifrado ? cifrarTexto(jsonPlano, senha) : jsonPlano;

    if (db) {
      db.exec("BEGIN");
      try {
        db.prepare(`
          INSERT INTO estado_principal (id, cifrado, payload, atualizado_em)
          VALUES (1, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            cifrado = excluded.cifrado,
            payload = excluded.payload,
            atualizado_em = excluded.atualizado_em
        `).run(cifrado ? 1 : 0, payload, agora);

        /* Espelha entidades em tabelas SQL somente quando não cifrado; quando cifrado, limpa tabelas em texto plano */
        db.exec("DELETE FROM clientes; DELETE FROM modelos; DELETE FROM orcamentos;");
        if (!cifrado) {
          const insCli = db.prepare("INSERT INTO clientes (id, nome, dados, atualizado_em) VALUES (?, ?, ?, ?)");
          for (const c of dados.clientes || []) {
            insCli.run(String(c.id || ""), String(c.nome || ""), JSON.stringify(c), agora);
          }
          const insMod = db.prepare("INSERT INTO modelos (ordem, nome, dados) VALUES (?, ?, ?)");
          (dados.modelos || []).forEach((m, idx) => {
            insMod.run(idx, String(m.nome || ""), JSON.stringify(m));
          });
          const insOrc = db.prepare("INSERT INTO orcamentos (chave, cliente_id, situacao, dados, data_emissao) VALUES (?, ?, ?, ?, ?)");
          (dados.salvos || []).forEach((s, idx) => {
            const chave = String(s.projeto?.idProjeto || ("v-" + idx + "-" + (s.data || agora)));
            insOrc.run(
              chave,
              String(s.projeto?.cliente || ""),
              String(s.acompanhamento?.situacao || "Planejada"),
              JSON.stringify(s),
              String(s.data || agora),
            );
          });
        }
        db.exec("COMMIT");
      } catch (erro) {
        db.exec("ROLLBACK");
        throw erro;
      }
    } else {
      const tmp = caminhoFallback + ".tmp";
      fs.writeFileSync(tmp, JSON.stringify({ cifrado, payload, atualizadoEm: agora }), "utf8");
      fs.renameSync(tmp, caminhoFallback);
    }

    return { ok: true, cifrado, atualizadoEm: agora };
  }

  function sincronizarPasta(dados, senha = "") {
    const cfg = lerConfig();
    if (!cfg.pastaSync) return { ok: false, motivo: "sem_pasta" };
    const raizSync = path.join(cfg.pastaSync, "Flora em Folha", "Dados");
    fs.mkdirSync(raizSync, { recursive: true });
    const agora = new Date().toISOString();
    const jsonPlano = JSON.stringify({ ...dados, exportadoEm: agora }, null, 2);
    const destinoPlano = path.join(raizSync, "backup-sincronizado.json");
    const destinoCifrado = path.join(raizSync, "backup-sincronizado.enc.json");

    if (senha) {
      fs.writeFileSync(destinoCifrado, cifrarTexto(jsonPlano, senha), "utf8");
      if (fs.existsSync(destinoPlano)) fs.unlinkSync(destinoPlano);
    } else {
      fs.writeFileSync(destinoPlano, jsonPlano, "utf8");
    }

    salvarConfig({ ultimaSync: agora });
    return { ok: true, atualizadoEm: agora, arquivo: senha ? destinoCifrado : destinoPlano };
  }

  function importarDaPasta(senha = "") {
    const cfg = lerConfig();
    if (!cfg.pastaSync) throw new Error("Nenhuma pasta de sincronização configurada.");
    const raizSync = path.join(cfg.pastaSync, "Flora em Folha", "Dados");
    const arqCifrado = path.join(raizSync, "backup-sincronizado.enc.json");
    const arqPlano = path.join(raizSync, "backup-sincronizado.json");

    if (fs.existsSync(arqCifrado)) {
      if (!senha) throw new Error("Este backup sincronizado está protegido por senha.");
      const texto = decifrarTexto(fs.readFileSync(arqCifrado, "utf8"), senha);
      return JSON.parse(texto);
    }
    if (fs.existsSync(arqPlano)) {
      return JSON.parse(fs.readFileSync(arqPlano, "utf8"));
    }
    throw new Error("Nenhum arquivo de sincronização encontrado na pasta selecionada.");
  }

  function copiarAnexoCampo(origemPath, clienteNome, docTitulo) {
    if (!origemPath || !fs.existsSync(origemPath)) throw new Error("Arquivo de origem não encontrado.");
    const cfg = lerConfig();
    const baseAnexos = cfg.pastaSync
      ? path.join(cfg.pastaSync, "Flora em Folha", "Clientes")
      : path.join(diretorioDados, "Anexos");
    const pastaCliente = path.join(baseAnexos, nomeSeguroArquivo(clienteNome));
    fs.mkdirSync(pastaCliente, { recursive: true });
    const ext = path.extname(origemPath);
    const nomeBase = nomeSeguroArquivo(path.basename(origemPath, ext));
    const prefixo = nomeSeguroArquivo(docTitulo);
    const destinoNome = prefixo + "_" + nomeBase + ext;
    const destino = path.join(pastaCliente, destinoNome);
    fs.copyFileSync(origemPath, destino);
    const stat = fs.statSync(destino);
    return {
      nomeArquivo: destinoNome,
      caminho: destino,
      tamanhoBytes: stat.size,
      emNuvemLocal: Boolean(cfg.pastaSync),
    };
  }

  function info() {
    const cfg = lerConfig();
    return {
      motor: db ? "sqlite" : "json",
      caminhoBanco: db ? caminhoDb : caminhoFallback,
      diretorioDados,
      pastaSync: cfg.pastaSync,
      ultimaSync: cfg.ultimaSync,
      cifrado: possuiDadosCifrados(),
    };
  }

  function fechar() {
    db?.close?.();
  }

  return {
    cifrarTexto,
    decifrarTexto,
    lerConfig,
    salvarConfig,
    possuiDadosCifrados,
    carregarEstado,
    gravarEstado,
    sincronizarPasta,
    importarDaPasta,
    copiarAnexoCampo,
    info,
    fechar,
  };
}

module.exports = {
  criarRepositorio,
  cifrarTexto,
  decifrarTexto,
  nomeSeguroArquivo,
};
