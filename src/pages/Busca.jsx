import { useCallback, useEffect, useMemo, useState } from "react";
import { buscarProdutosDaFilial, listarFiliais } from "../services/api.js";
import { moeda, normalizar, storage } from "../services/format.js";
import { useDebounce, useDemorou } from "../services/hooks.js";
import { Carregando, Erro, Vazio } from "../components/Estados.jsx";
import { IconeBusca, IconeCaixa, IconeLoja, IconePin } from "../components/Icones.jsx";
import Modal from "../components/Modal.jsx";

const CHAVE_FILIAL = "leroy-localiza:filial";

export default function Busca() {
  // ---------- Filiais ----------
  const [filiais, setFiliais] = useState([]);
  const [statusFiliais, setStatusFiliais] = useState("carregando");
  const [erroFiliais, setErroFiliais] = useState("");
  const [idFilial, setIdFilial] = useState(() => storage.get("localStorage", CHAVE_FILIAL) || "");

  const carregarFiliais = useCallback(async () => {
    setStatusFiliais("carregando");
    try {
      const dados = (await listarFiliais()) || [];
      dados.sort((a, b) => a.nome.localeCompare(b.nome));
      setFiliais(dados);
      setStatusFiliais("ok");
      // Filial salva que não existe mais é descartada; se só houver uma, ela já vem selecionada.
      setIdFilial((atual) => {
        if (atual && dados.some((f) => String(f.id) === String(atual))) return atual;
        return dados.length === 1 ? String(dados[0].id) : "";
      });
    } catch (e) {
      setErroFiliais(e.message);
      setStatusFiliais("erro");
    }
  }, []);

  useEffect(() => { carregarFiliais(); }, [carregarFiliais]);
  useEffect(() => { if (idFilial) storage.set("localStorage", CHAVE_FILIAL, idFilial); }, [idFilial]);

  const filial = filiais.find((f) => String(f.id) === String(idFilial));

  // ---------- Produtos ----------
  const [busca, setBusca] = useState("");
  const termo = useDebounce(busca.trim(), 350);
  const [itens, setItens] = useState([]);
  const [status, setStatus] = useState("parado");
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [categoria, setCategoria] = useState("");
  const [soDisponiveis, setSoDisponiveis] = useState(false);
  const [aberto, setAberto] = useState(null);
  const [atualizando, setAtualizando] = useState(false);
  const [filialDosItens, setFilialDosItens] = useState(null);

  useEffect(() => {
    if (!idFilial || statusFiliais !== "ok") return;
    const ctrl = new AbortController(); // cancela a busca anterior: só a resposta mais nova é exibida
    // Mesma loja: mantém a lista atual (esmaecida) enquanto a nova busca chega. Loja nova: mostra carregamento.
    if (filialDosItens === idFilial && status === "ok") setAtualizando(true);
    else setStatus("carregando");
    buscarProdutosDaFilial(idFilial, termo, ctrl.signal)
      .then((dados) => {
        setItens(dados || []);
        setFilialDosItens(idFilial);
        setStatus("ok");
        setAtualizando(false);
      })
      .catch((e) => {
        if (e.name === "AbortError") return;
        setErro(e.status === 404 ? "Loja não encontrada. Selecione outra loja." : e.message);
        setStatus("erro");
        setAtualizando(false);
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idFilial, termo, tentativa, statusFiliais]);

  useEffect(() => { setCategoria(""); }, [idFilial]);

  // O mesmo produto pode estar em mais de uma prateleira: agrupamos por idProduto.
  const produtos = useMemo(() => {
    const mapa = new Map();
    for (const r of itens) {
      if (!mapa.has(r.idProduto)) mapa.set(r.idProduto, { ...r, locais: [] });
      mapa.get(r.idProduto).locais.push(r);
    }
    return [...mapa.values()]
      .map((p) => {
        const locais = [...p.locais].sort(
          (a, b) => a.corredor - b.corredor || String(a.prateleira).localeCompare(String(b.prateleira))
        );
        const total = locais.reduce((s, l) => s + (Number(l.quantidade) || 0), 0);
        const precos = locais.map((l) => Number(l.preco));
        return { ...p, locais, total, precoMin: Math.min(...precos), precoMax: Math.max(...precos) };
      })
      .sort((a, b) => a.produto.localeCompare(b.produto));
  }, [itens]);

  const categorias = useMemo(
    () => [...new Set(produtos.map((p) => p.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [produtos]
  );

  const visiveis = produtos.filter(
    (p) => (!categoria || p.categoria === categoria) && (!soDisponiveis || p.total > 0)
  );

  const demorou = useDemorou(status === "carregando" || statusFiliais === "carregando");
  const buscando = atualizando || busca.trim() !== termo;
  const produtoAberto = aberto != null ? produtos.find((p) => p.idProduto === aberto) : null;
  const fecharDetalhes = useCallback(() => setAberto(null), []);

  return (
    <>
      <section className="hero">
        <h1>
          Encontre o que você precisa <span>sem rodar a loja inteira.</span>
        </h1>
        <p>Escolha sua loja, pesquise o produto e veja corredor, prateleira, preço e disponibilidade.</p>

        <div className="busca-painel">
          <label className="campo">
            <span className="campo-rotulo"><IconeLoja width={16} height={16} /> Sua loja</span>
            {statusFiliais === "erro" ? (
              <button type="button" className="btn btn-claro" onClick={carregarFiliais}>
                Erro ao carregar lojas. Tentar de novo
              </button>
            ) : (
              <select value={idFilial} onChange={(e) => setIdFilial(e.target.value)} disabled={statusFiliais !== "ok"}>
                <option value="">{statusFiliais === "carregando" ? "Carregando lojas…" : "Selecione uma loja"}</option>
                {filiais.map((f) => (
                  <option key={f.id} value={f.id}>{f.nome} · {f.cidade}/{f.estado}</option>
                ))}
              </select>
            )}
          </label>

          <label className="campo campo-busca">
            <span className="campo-rotulo"><IconeBusca width={16} height={16} /> Produto</span>
            <input
              type="search"
              placeholder={idFilial ? "Ex.: furadeira, tinta, torneira…" : "Escolha uma loja primeiro"}
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              disabled={!idFilial}
              autoComplete="off"
              enterKeyHint="search"
            />
          </label>
        </div>
        {filial && (
          <p className="filial-info">
            <IconePin width={14} height={14} /> {filial.endereco} · {filial.cidade}/{filial.estado}
          </p>
        )}
      </section>

      <section className="resultados" aria-live="polite">
        {statusFiliais === "erro" && <Erro mensagem={erroFiliais} onTentar={carregarFiliais} />}
        {statusFiliais === "carregando" && <Carregando texto="Carregando lojas…" demorou={demorou} />}
        {statusFiliais === "ok" && filiais.length === 0 && <Vazio titulo="Nenhuma loja cadastrada ainda." />}
        {statusFiliais === "ok" && filiais.length > 0 && !idFilial && (
          <Vazio titulo="Selecione sua loja para começar">
            Cada loja tem seus próprios corredores, preços e estoque.
          </Vazio>
        )}

        {idFilial && statusFiliais === "ok" && (
          <>
            {status === "carregando" && <Carregando texto="Buscando produtos…" demorou={demorou} />}
            {status === "erro" && <Erro mensagem={erro} onTentar={() => setTentativa((t) => t + 1)} />}
            {status === "ok" && (
              <div className={buscando ? "atualizando" : ""} aria-busy={buscando}>
                <div className="filtros">
                  <p className="contagem">
                    {buscando ? (
                      <><span className="spinner mini" /> Buscando…</>
                    ) : (
                      <>
                        {visiveis.length} {visiveis.length === 1 ? "produto" : "produtos"}
                        {termo && <> para "<strong>{termo}</strong>"</>}
                      </>
                    )}
                  </p>
                  {categorias.length > 1 && (
                    <div className="chips" role="group" aria-label="Filtrar por categoria">
                      <button className={`chip ${!categoria ? "ativo" : ""}`} onClick={() => setCategoria("")}>Todas</button>
                      {categorias.map((c) => (
                        <button key={c} className={`chip ${categoria === c ? "ativo" : ""}`} onClick={() => setCategoria(c)}>
                          {c}
                        </button>
                      ))}
                    </div>
                  )}
                  <label className="toggle">
                    <input type="checkbox" checked={soDisponiveis} onChange={(e) => setSoDisponiveis(e.target.checked)} />
                    Só disponíveis
                  </label>
                </div>

                {visiveis.length === 0 ? (
                  <Vazio titulo={termo ? `Nenhum produto encontrado para "${termo}".` : "Nenhum produto nesta loja."}>
                    {termo
                      ? "Confira a grafia ou tente um termo mais curto (ex.: \"furad\")."
                      : soDisponiveis || categoria
                        ? "Tente remover os filtros."
                        : null}
                  </Vazio>
                ) : (
                  <ul className="grade">
                    {visiveis.map((p) => (
                      <li key={p.idProduto}>
                        <CartaoProduto p={p} destaque={termo} onAbrir={() => setAberto(p.idProduto)} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </>
        )}
      </section>

      {produtoAberto && <Detalhes p={produtoAberto} filial={filial} onFechar={fecharDetalhes} />}
    </>
  );
}

function Destaque({ texto, termo }) {
  if (!termo) return texto;
  const i = normalizar(texto).indexOf(normalizar(termo));
  if (i < 0) return texto;
  return (
    <>
      {texto.slice(0, i)}
      <mark>{texto.slice(i, i + termo.length)}</mark>
      {texto.slice(i + termo.length)}
    </>
  );
}

function Disponibilidade({ qtd }) {
  return qtd > 0 ? (
    <span className="selo ok">Em estoque · {qtd} un.</span>
  ) : (
    <span className="selo indisp">Indisponível</span>
  );
}

function CartaoProduto({ p, destaque, onAbrir }) {
  const principal = p.locais.find((l) => l.quantidade > 0) || p.locais[0];
  const extras = p.locais.length - 1;
  return (
    <button className={`cartao ${p.total === 0 ? "esgotado" : ""}`} onClick={onAbrir}>
      <div className="cartao-topo">
        <span className="categoria">{p.categoria}</span>
        <Disponibilidade qtd={p.total} />
      </div>
      <h3><Destaque texto={p.produto} termo={destaque} /></h3>
      {p.descricao && <p className="descricao">{p.descricao}</p>}
      <div className="local">
        <div className="local-bloco"><small>Corredor</small><strong>{principal.corredor}</strong></div>
        <div className="local-bloco"><small>Prateleira</small><strong>{principal.prateleira}</strong></div>
        {extras > 0 && <span className="mais-locais">+{extras} {extras === 1 ? "local" : "locais"}</span>}
      </div>
      <div className="cartao-rodape">
        <span className="preco">
          {p.precoMin === p.precoMax ? moeda(p.precoMin) : <>a partir de {moeda(p.precoMin)}</>}
        </span>
        <span className="ver">Ver detalhes →</span>
      </div>
    </button>
  );
}

function Detalhes({ p, filial, onFechar }) {
  return (
    <Modal titulo={p.produto} onFechar={onFechar}>
      <div className="det-cab">
        <span className="categoria">{p.categoria}</span>
        <Disponibilidade qtd={p.total} />
      </div>
      {p.descricao && <p className="det-desc">{p.descricao}</p>}
      {filial && <p className="sutil linha-icone"><IconeLoja width={14} height={14} /> {filial.nome}</p>}

      <h4 className="det-sub">Onde encontrar</h4>
      <ul className="det-locais">
        {p.locais.map((l) => (
          <li key={l.idEstoque} className={l.quantidade > 0 ? "" : "esgotado"}>
            <Placa corredor={l.corredor} prateleira={l.prateleira} />
            <div className="det-info">
              <span className="preco">{moeda(l.preco)}</span>
              <Disponibilidade qtd={l.quantidade} />
            </div>
          </li>
        ))}
      </ul>
      <p className="dica">
        <IconeCaixa width={16} height={16} /> Siga as placas numeradas dos corredores. Para dúvidas técnicas, um vendedor pode ajudar.
      </p>
    </Modal>
  );
}

// "Placa de corredor" + estante com a prateleira destacada.
function Placa({ corredor, prateleira }) {
  const letras = ["E", "D", "C", "B", "A"];
  const alvo = String(prateleira).toUpperCase();
  const niveis = letras.includes(alvo) ? letras : [alvo];
  return (
    <div className="placa" aria-label={`Corredor ${corredor}, prateleira ${prateleira}`}>
      <div className="placa-num"><small>Corredor</small><strong>{corredor}</strong></div>
      <div className="estante" aria-hidden="true">
        {niveis.map((l) => (
          <div key={l} className={`nivel ${l === alvo ? "alvo" : ""}`}>{l}</div>
        ))}
      </div>
      <div className="placa-prat"><small>Prateleira</small><strong>{prateleira}</strong></div>
    </div>
  );
}
