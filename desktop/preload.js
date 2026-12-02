const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("FloraDesktop", {
  ativo: true,
  carregarSincrono: () => ipcRenderer.sendSync("flora:carregar-sincrono"),
  gravarSincrono: (dados) => ipcRenderer.sendSync("flora:gravar-sincrono", dados),
  desbloquear: (senha) => ipcRenderer.invoke("flora:desbloquear", senha),
  definirCriptografia: (novaSenha, dadosAtuais) => ipcRenderer.invoke("flora:definir-criptografia", novaSenha, dadosAtuais),
  info: () => ipcRenderer.invoke("flora:info"),
  escolherPastaSync: () => ipcRenderer.invoke("flora:escolher-pasta-sync"),
  sincronizarPasta: (dados) => ipcRenderer.invoke("flora:sincronizar-pasta", dados),
  importarDaPasta: () => ipcRenderer.invoke("flora:importar-da-pasta"),
  anexarArquivoCampo: (clienteNome, docTitulo) => ipcRenderer.invoke("flora:anexar-arquivo-campo", clienteNome, docTitulo),
  abrirCaminho: (caminho) => ipcRenderer.invoke("flora:abrir-caminho", caminho),
  configurarDrive: (clientId) => ipcRenderer.invoke("flora:configurar-drive", clientId),
  conectarGoogleDrive: (clientId) => ipcRenderer.invoke("flora:conectar-google-drive", clientId),
  desconectarGoogleDrive: () => ipcRenderer.invoke("flora:desconectar-google-drive"),
  sincronizarGoogleDrive: (dados) => ipcRenderer.invoke("flora:sincronizar-google-drive", dados),
  baixarGoogleDrive: () => ipcRenderer.invoke("flora:baixar-google-drive"),
});
