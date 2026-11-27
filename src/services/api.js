// Cliente HTTP da API Leroy Localiza (back-end Java no Render).
// A URL vem de VITE_API_URL (pública). A chave administrativa NUNCA fica no código:
// ela é digitada pelo funcionário na tela de Admin e mantida só na sessão do navegador.

const BASE = (import.meta.env.VITE_API_URL || "https://challenge-leroy-merlin.onrender.com").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

const MENSAGENS = {
  400: "Dados inválidos. Revise os campos e tente novamente.",
  401: "Chave administrativa inválida ou ausente.",
  404: "Registro não encontrado.",
  409: "Conflito: registro duplicado ou vinculado a outro cadastro.",
  500: "O servidor não conseguiu concluir a operação. Tente novamente em instantes.",
};

// O back-end responde "Campo inválido: idCategoria"; deixamos isso legível.
const NOMES_CAMPOS = {
  nome: "Nome", descricao: "Descrição", endereco: "Endereço", cidade: "Cidade", estado: "Estado (UF)",
  idCategoria: "Categoria", idFilial: "Filial", corredor: "Corredor", prateleira: "Prateleira",
  idProduto: "Produto", idLocalizacao: "Localização", preco: "Preço", quantidade: "Quantidade",
};

function traduzirErro(msg, status) {
  if (!msg) return MENSAGENS[status] || `Erro HTTP ${status}`;
  const m = /Campo inv.+lido:\s*(\w+)/i.exec(msg);
  if (m) return `Campo inválido: ${NOMES_CAMPOS[m[1]] || m[1]}.`;
  if (/banco de dados|erro interno/i.test(msg)) return MENSAGENS[500];
  if (/chave administrativa/i.test(msg)) return MENSAGENS[401];
  return msg;
}

export async function api(path, { method = "GET", body, signal, adminKey } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (adminKey) headers["X-Admin-Key"] = adminKey;

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new ApiError("Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.", 0);
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(traduzirErro(data.erro, res.status), res.status);
  }
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// ---- Consulta pública ----
export const listarFiliais = (signal) => api("/filiais", { signal });

export const buscarProdutosDaFilial = (idFilial, busca = "", signal) => {
  const q = new URLSearchParams({ busca: busca.trim() });
  return api(`/filiais/${idFilial}/produtos?${q}`, { signal });
};

// ---- CRUD genérico (admin) ----
export const listar = (rota, signal) => api(rota, { signal });
export const criar = (rota, body, adminKey) => api(rota, { method: "POST", body, adminKey });
export const atualizar = (rota, id, body, adminKey) => api(`${rota}/${id}`, { method: "PUT", body, adminKey });
export const excluir = (rota, id, adminKey) => api(`${rota}/${id}`, { method: "DELETE", adminKey });

// Valida a chave sem gravar nada: o filtro do back-end checa a chave ANTES da validação do corpo.
// Chave certa + corpo vazio => 400 (campo inválido). Chave errada => 401.
export async function validarChave(adminKey) {
  try {
    await api("/categorias", { method: "POST", body: {}, adminKey });
    return true; // não deveria acontecer (corpo vazio), mas significa chave aceita
  } catch (e) {
    if (e.status === 400) return true;
    if (e.status === 401) return false;
    throw e;
  }
}
