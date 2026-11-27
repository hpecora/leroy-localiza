// Configuração dos 5 CRUDs. A tela de Admin é genérica e monta listas e formulários a partir daqui.
import { moeda, normalizar } from "../services/format.js";

const porId = (lista, id) => lista.find((x) => Number(x.id) === Number(id));

const rotuloLocal = (loc, dados) => {
  if (!loc) return "(localização removida)";
  const f = porId(dados.filiais, loc.idFilial);
  return `${f ? f.nome : "Filial " + loc.idFilial} · Corredor ${loc.corredor} · Prat. ${loc.prateleira}`;
};

const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;

export const RECURSOS = [
  {
    chave: "categorias",
    titulo: "Categorias",
    singular: "categoria",
    rota: "/categorias",
    campos: [
      { nome: "nome", label: "Nome", tipo: "text", obrigatorio: true, max: 100, placeholder: "Ex.: Ferramentas" },
      { nome: "descricao", label: "Descrição", tipo: "textarea", max: 255 },
    ],
    colunas: [
      { label: "Nome", valor: (i) => i.nome },
      { label: "Descrição", valor: (i) => i.descricao || "—" },
      { label: "Produtos", valor: (i, d) => d.produtos.filter((p) => p.idCategoria === i.id).length },
    ],
    rotulo: (i) => i.nome,
    conflito: (b, d, id) =>
      d.categorias.some((x) => x.id !== id && normalizar(x.nome) === normalizar(b.nome)) && "Já existe uma categoria com esse nome.",
    dependentes: (i, d) => {
      const n = d.produtos.filter((p) => p.idCategoria === i.id).length;
      return n && `Esta categoria tem ${plural(n, "produto", "produtos")}. Exclua ou mude a categoria deles antes.`;
    },
  },
  {
    chave: "filiais",
    titulo: "Filiais",
    singular: "filial",
    rota: "/filiais",
    campos: [
      { nome: "nome", label: "Nome", tipo: "text", obrigatorio: true, max: 100, placeholder: "Ex.: Leroy Merlin Barueri" },
      { nome: "endereco", label: "Endereço", tipo: "text", obrigatorio: true, max: 255 },
      { nome: "cidade", label: "Cidade", tipo: "text", obrigatorio: true, max: 100 },
      { nome: "estado", label: "Estado (UF)", tipo: "uf", obrigatorio: true },
    ],
    colunas: [
      { label: "Nome", valor: (i) => i.nome },
      { label: "Cidade", valor: (i) => `${i.cidade}/${i.estado}` },
      { label: "Endereço", valor: (i) => i.endereco },
      { label: "Localizações", valor: (i, d) => d.localizacoes.filter((l) => l.idFilial === i.id).length },
    ],
    rotulo: (i) => `${i.nome} (${i.cidade}/${i.estado})`,
    dependentes: (i, d) => {
      const n = d.localizacoes.filter((l) => l.idFilial === i.id).length;
      return n && `Esta filial tem ${plural(n, "localização", "localizações")}. Exclua-as antes.`;
    },
  },
  {
    chave: "produtos",
    titulo: "Produtos",
    singular: "produto",
    rota: "/produtos",
    campos: [
      { nome: "nome", label: "Nome", tipo: "text", obrigatorio: true, max: 150, placeholder: "Ex.: Furadeira 650W" },
      { nome: "descricao", label: "Descrição", tipo: "textarea", max: 500 },
      { nome: "idCategoria", label: "Categoria", tipo: "ref", ref: "categorias", obrigatorio: true },
    ],
    colunas: [
      { label: "Nome", valor: (i) => i.nome },
      { label: "Categoria", valor: (i, d) => porId(d.categorias, i.idCategoria)?.nome ?? `#${i.idCategoria}` },
      { label: "Em estoque em", valor: (i, d) => plural(d.estoques.filter((e) => e.idProduto === i.id).length, "local", "locais") },
    ],
    rotulo: (i) => i.nome,
    dependentes: (i, d) => {
      const n = d.estoques.filter((e) => e.idProduto === i.id).length;
      return n && `Este produto tem ${plural(n, "registro", "registros")} de estoque. Exclua-os antes.`;
    },
  },
  {
    chave: "localizacoes",
    titulo: "Localizações",
    singular: "localização",
    rota: "/localizacoes",
    campos: [
      { nome: "idFilial", label: "Filial", tipo: "ref", ref: "filiais", obrigatorio: true },
      { nome: "corredor", label: "Corredor", tipo: "int", obrigatorio: true, min: 1, maxNum: 99999 },
      { nome: "prateleira", label: "Prateleira", tipo: "text", obrigatorio: true, max: 20, placeholder: "Ex.: A" },
    ],
    colunas: [
      { label: "Filial", valor: (i, d) => porId(d.filiais, i.idFilial)?.nome ?? `#${i.idFilial}` },
      { label: "Corredor", valor: (i) => i.corredor },
      { label: "Prateleira", valor: (i) => i.prateleira },
      { label: "Produtos", valor: (i, d) => d.estoques.filter((e) => e.idLocalizacao === i.id).length },
    ],
    rotulo: (i, d) => rotuloLocal(i, d),
    conflito: (b, d, id) =>
      d.localizacoes.some(
        (x) => x.id !== id && x.idFilial === b.idFilial && x.corredor === b.corredor && normalizar(x.prateleira) === normalizar(b.prateleira)
      ) && "Essa filial já tem uma localização com esse corredor e prateleira.",
    dependentes: (i, d) => {
      const n = d.estoques.filter((e) => e.idLocalizacao === i.id).length;
      return n && `Esta localização tem ${plural(n, "registro", "registros")} de estoque. Exclua-os antes.`;
    },
  },
  {
    chave: "estoques",
    titulo: "Estoques",
    singular: "estoque",
    rota: "/estoques",
    campos: [
      { nome: "idProduto", label: "Produto", tipo: "ref", ref: "produtos", obrigatorio: true },
      { nome: "idLocalizacao", label: "Localização", tipo: "ref", ref: "localizacoes", obrigatorio: true },
      { nome: "preco", label: "Preço (R$)", tipo: "dinheiro", obrigatorio: true, min: 0, maxNum: 99999999.99 },
      { nome: "quantidade", label: "Quantidade", tipo: "int", obrigatorio: true, min: 0, maxNum: 9999999999 },
    ],
    colunas: [
      { label: "Produto", valor: (i, d) => porId(d.produtos, i.idProduto)?.nome ?? `#${i.idProduto}` },
      { label: "Localização", valor: (i, d) => rotuloLocal(porId(d.localizacoes, i.idLocalizacao), d) },
      { label: "Preço", valor: (i) => moeda(i.preco) },
      { label: "Qtd.", valor: (i) => i.quantidade },
    ],
    rotulo: (i, d) => `${porId(d.produtos, i.idProduto)?.nome ?? "Produto"} · ${rotuloLocal(porId(d.localizacoes, i.idLocalizacao), d)}`,
    conflito: (b, d, id) =>
      d.estoques.some((x) => x.id !== id && x.idProduto === b.idProduto && x.idLocalizacao === b.idLocalizacao) &&
      "Esse produto já está cadastrado nessa localização. Edite o registro existente.",
  },
];

export const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");

// Converte o formulário (strings) no corpo JSON e valida no front, espelhando as regras do back-end.
export function montarCorpo(recurso, form) {
  const corpo = {};
  const erros = {};
  for (const c of recurso.campos) {
    const bruto = String(form[c.nome] ?? "").trim();
    if (!bruto) {
      if (c.obrigatorio) erros[c.nome] = "Obrigatório.";
      else corpo[c.nome] = null;
      continue;
    }
    if (c.tipo === "text" || c.tipo === "textarea") {
      if (c.max && bruto.length > c.max) erros[c.nome] = `Máximo de ${c.max} caracteres.`;
      corpo[c.nome] = bruto;
    } else if (c.tipo === "uf") {
      const uf = bruto.toUpperCase();
      if (!/^[A-Z]{2}$/.test(uf)) erros[c.nome] = "Use a sigla com 2 letras (ex.: SP).";
      corpo[c.nome] = uf;
    } else if (c.tipo === "ref") {
      corpo[c.nome] = Number(bruto);
    } else if (c.tipo === "int") {
      const n = Number(bruto);
      if (!Number.isInteger(n)) erros[c.nome] = "Use um número inteiro.";
      else if (n < c.min || n > c.maxNum) erros[c.nome] = `Entre ${c.min} e ${c.maxNum}.`;
      corpo[c.nome] = n;
    } else if (c.tipo === "dinheiro") {
      // Aceita "1.299,90", "1299,90" e "1299.90".
      let s = bruto.replace(/[R$\s]/g, "");
      s = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
      if (!/^\d+(\.\d{1,2})?$/.test(s)) erros[c.nome] = "Use um valor como 199,90 (até 2 casas decimais).";
      const n = Number(s);
      if (!erros[c.nome] && (n < c.min || n > c.maxNum)) erros[c.nome] = "Valor fora do permitido.";
      corpo[c.nome] = n;
    }
  }
  return { corpo, erros };
}

export function formInicial(recurso, item) {
  const f = {};
  for (const c of recurso.campos) {
    const v = item?.[c.nome];
    if (v == null) f[c.nome] = "";
    else if (c.tipo === "dinheiro") f[c.nome] = Number(v).toFixed(2).replace(".", ",");
    else f[c.nome] = String(v);
  }
  return f;
}
