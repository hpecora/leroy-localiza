import { useCallback, useEffect, useMemo, useState } from "react";
import { atualizar, criar, excluir, listar, validarChave } from "../services/api.js";
import { normalizar, storage } from "../services/format.js";
import { useDemorou } from "../services/hooks.js";
import { RECURSOS, UFS, formInicial, montarCorpo } from "../admin/recursos.js";
import { Carregando, Erro, Vazio } from "../components/Estados.jsx";
import { IconeCadeado } from "../components/Icones.jsx";
import Modal from "../components/Modal.jsx";

// A chave fica só no sessionStorage desta aba: some ao fechar o navegador e nunca vai para o código/GitHub.
const CHAVE_SESSAO = "leroy-localiza:admin-key";

export default function Admin() {
  const [chave, setChave] = useState(() => storage.get("sessionStorage", CHAVE_SESSAO) || "");
  const [aviso, setAviso] = useState("");

  const sair = useCallback((motivo = "") => {
    storage.remove("sessionStorage", CHAVE_SESSAO);
    setChave("");
    setAviso(motivo);
  }, []);

  if (!chave) {
    return (
      <Login
        aviso={aviso}
        onEntrar={(k) => {
          storage.set("sessionStorage", CHAVE_SESSAO, k);
          setAviso("");
          setChave(k);
        }}
      />
    );
  }
  return <Painel chave={chave} onSair={sair} />;
}

function Login({ onEntrar, aviso }) {
  const [valor, setValor] = useState("");
  const [status, setStatus] = useState("parado");
  const [erro, setErro] = useState("");
  const demorou = useDemorou(status === "validando");

  async function enviar(e) {
    e.preventDefault();
    if (!valor.trim()) return;
    setStatus("validando");
    setErro("");
    try {
      const ok = await validarChave(valor.trim());
      if (ok) onEntrar(valor.trim());
      else { setErro("Chave inválida."); setStatus("parado"); }
    } catch (err) {
      setErro(err.message);
      setStatus("parado");
    }
  }

  return (
    <div className="login">
      <form className="login-card" onSubmit={enviar}>
        <span className="login-icone"><IconeCadeado width={28} height={28} /></span>
        <h1>Área da equipe</h1>
        <p className="sutil">Cadastro de categorias, filiais, produtos, localizações e estoque. Acesso restrito aos funcionários.</p>
        {aviso && <p className="alerta">{aviso}</p>}
        <label className="campo">
          <span className="campo-rotulo">Chave administrativa</span>
          <input type="password" value={valor} onChange={(e) => setValor(e.target.value)} autoComplete="current-password" autoFocus />
        </label>
        {erro && <p className="erro-campo" role="alert">{erro}</p>}
        <button className="btn btn-bloco" disabled={status === "validando" || !valor.trim()}>
          {status === "validando" ? "Verificando…" : "Entrar"}
        </button>
        {demorou && <p className="sutil">O servidor pode estar acordando. Aguarde alguns segundos…</p>}
        <p className="sutil pequeno">A chave não é gravada no site: fica só nesta aba e é apagada ao fechá-la.</p>
      </form>
    </div>
  );
}

const VAZIO = { categorias: [], filiais: [], produtos: [], localizacoes: [], estoques: [] };

function Painel({ chave, onSair }) {
  const [dados, setDados] = useState(VAZIO);
  const [status, setStatus] = useState("carregando");
  const [erro, setErro] = useState("");
  const [aba, setAba] = useState(() => storage.get("sessionStorage", "leroy-localiza:aba") || "produtos");
  const [filtro, setFiltro] = useState("");
  const [editando, setEditando] = useState(null); // { item | null }
  const [excluindo, setExcluindo] = useState(null);
  const [toast, setToast] = useState("");

  const recurso = RECURSOS.find((r) => r.chave === aba) || RECURSOS[0];
  const demorou = useDemorou(status === "carregando");

  const carregar = useCallback(async () => {
    setStatus((s) => (s === "ok" ? "ok" : "carregando"));
    try {
      const res = await Promise.all(RECURSOS.map((r) => listar(r.rota)));
      const novo = {};
      RECURSOS.forEach((r, i) => { novo[r.chave] = res[i] || []; });
      setDados(novo);
      setStatus("ok");
    } catch (e) {
      setErro(e.message);
      setStatus("erro");
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => { storage.set("sessionStorage", "leroy-localiza:aba", aba); setFiltro(""); }, [aba]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const tratarErro = (e) => {
    if (e.status === 401) { onSair("Sua chave foi recusada pelo servidor. Entre novamente."); return null; }
    return e.message;
  };

  const linhas = useMemo(() => {
    const lista = [...(dados[recurso.chave] || [])].sort((a, b) => a.id - b.id);
    if (!filtro.trim()) return lista;
    const f = normalizar(filtro);
    return lista.filter((i) => normalizar(recurso.colunas.map((c) => c.valor(i, dados)).join(" ")).includes(f));
  }, [dados, recurso, filtro]);

  if (status === "carregando") return <Carregando texto="Carregando cadastros…" demorou={demorou} />;
  if (status === "erro") return <Erro mensagem={erro} onTentar={carregar} />;

  // Dependências para cadastrar: produto precisa de categoria, localização de filial, estoque de produto + localização.
  const faltando = recurso.campos
    .filter((c) => c.tipo === "ref" && dados[c.ref].length === 0)
    .map((c) => RECURSOS.find((r) => r.chave === c.ref).singular);

  return (
    <div className="admin">
      <div className="admin-topo">
        <div>
          <h1>Painel da equipe</h1>
          <p className="sutil">Ordem de cadastro: categoria e filial → produto e localização → estoque.</p>
        </div>
        <button className="btn btn-claro" onClick={() => onSair("Você saiu da área da equipe.")}>Sair</button>
      </div>

      <div className="abas" role="tablist">
        {RECURSOS.map((r) => (
          <button key={r.chave} role="tab" aria-selected={aba === r.chave} className={`aba ${aba === r.chave ? "ativa" : ""}`} onClick={() => setAba(r.chave)}>
            {r.titulo} <span className="contador">{dados[r.chave].length}</span>
          </button>
        ))}
      </div>

      <div className="admin-barra">
        <input type="search" placeholder={`Filtrar ${recurso.titulo.toLowerCase()}…`} value={filtro} onChange={(e) => setFiltro(e.target.value)} />
        <button className="btn" onClick={() => setEditando({ item: null })} disabled={faltando.length > 0}>
          + Cadastrar
        </button>
      </div>
      {faltando.length > 0 && <p className="alerta">Cadastre antes: {faltando.join(", ")}.</p>}

      {linhas.length === 0 ? (
        <Vazio titulo={filtro ? "Nada encontrado com esse filtro." : `Nenhum registro em ${recurso.titulo.toLowerCase()}.`} />
      ) : (
        <div className="tabela-wrap">
          <table className="tabela">
            <thead>
              <tr>
                <th>ID</th>
                {recurso.colunas.map((c) => <th key={c.label}>{c.label}</th>)}
                <th className="acoes-th"><span className="sr">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((i) => (
                <tr key={i.id}>
                  <td className="id">{i.id}</td>
                  {recurso.colunas.map((c) => <td key={c.label} data-label={c.label}>{c.valor(i, dados)}</td>)}
                  <td className="acoes">
                    <button className="btn-link" onClick={() => setEditando({ item: i })}>Editar</button>
                    <button className="btn-link perigo" onClick={() => setExcluindo(i)}>Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editando && (
        <Formulario
          recurso={recurso}
          item={editando.item}
          dados={dados}
          onFechar={() => setEditando(null)}
          onSalvar={async (corpo) => {
            try {
              if (editando.item) await atualizar(recurso.rota, editando.item.id, corpo, chave);
              else await criar(recurso.rota, corpo, chave);
              setEditando(null);
              setToast(editando.item ? "Alterações salvas." : "Cadastro realizado com sucesso.");
              carregar();
              return null;
            } catch (e) {
              return tratarErro(e);
            }
          }}
        />
      )}

      {excluindo && (
        <ConfirmarExclusao
          recurso={recurso}
          item={excluindo}
          dados={dados}
          onFechar={() => setExcluindo(null)}
          onConfirmar={async () => {
            try {
              await excluir(recurso.rota, excluindo.id, chave);
              setExcluindo(null);
              setToast("Registro excluído.");
              carregar();
              return null;
            } catch (e) {
              const msg = tratarErro(e);
              return msg && e.status >= 500
                ? "Não foi possível excluir. Verifique se há registros vinculados a ele e tente de novo."
                : msg;
            }
          }}
        />
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function Formulario({ recurso, item, dados, onFechar, onSalvar }) {
  const [form, setForm] = useState(() => formInicial(recurso, item));
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    const { corpo, erros: es } = montarCorpo(recurso, form);
    setErros(es);
    if (Object.keys(es).length) return;
    const conflito = recurso.conflito?.(corpo, dados, item?.id);
    if (conflito) { setErroGeral(conflito); return; }
    setSalvando(true);
    setErroGeral("");
    const msg = await onSalvar(corpo);
    if (msg) { setErroGeral(msg); setSalvando(false); }
  }

  const titulo = `${item ? "Editar" : "Cadastrar"} ${recurso.singular}`;
  return (
    <Modal titulo={titulo} onFechar={onFechar}>
      <form className="form" onSubmit={enviar} noValidate>
        {recurso.campos.map((c) => (
          <label key={c.nome} className="campo">
            <span className="campo-rotulo">{c.label}{c.obrigatorio && <span className="obrig"> *</span>}</span>
            <Entrada campo={c} valor={form[c.nome]} dados={dados} onChange={(v) => setForm((f) => ({ ...f, [c.nome]: v }))} />
            {c.max && (c.tipo === "text" || c.tipo === "textarea") && (
              <span className="contador-campo">{String(form[c.nome]).length}/{c.max}</span>
            )}
            {erros[c.nome] && <span className="erro-campo">{erros[c.nome]}</span>}
          </label>
        ))}
        {erroGeral && <p className="alerta erro" role="alert">{erroGeral}</p>}
        <div className="form-acoes">
          <button type="button" className="btn btn-claro" onClick={onFechar}>Cancelar</button>
          <button className="btn" disabled={salvando}>{salvando ? "Salvando…" : "Salvar"}</button>
        </div>
      </form>
    </Modal>
  );
}

function Entrada({ campo: c, valor, dados, onChange }) {
  if (c.tipo === "textarea") return <textarea rows={3} value={valor} onChange={(e) => onChange(e.target.value)} />;
  if (c.tipo === "uf") {
    return (
      <select value={valor} onChange={(e) => onChange(e.target.value)}>
        <option value="">Selecione</option>
        {UFS.map((u) => <option key={u} value={u}>{u}</option>)}
      </select>
    );
  }
  if (c.tipo === "ref") {
    const ref = RECURSOS.find((r) => r.chave === c.ref);
    const opcoes = dados[c.ref]
      .map((o) => ({ id: o.id, rotulo: ref.rotulo(o, dados) }))
      .sort((a, b) => a.rotulo.localeCompare(b.rotulo));
    return (
      <select value={valor} onChange={(e) => onChange(e.target.value)}>
        <option value="">Selecione</option>
        {opcoes.map((o) => <option key={o.id} value={o.id}>{o.rotulo}</option>)}
      </select>
    );
  }
  if (c.tipo === "int") {
    return <input type="number" inputMode="numeric" step={1} min={c.min} max={c.maxNum} value={valor} onChange={(e) => onChange(e.target.value)} />;
  }
  if (c.tipo === "dinheiro") {
    return <input type="text" inputMode="decimal" placeholder="0,00" value={valor} onChange={(e) => onChange(e.target.value)} />;
  }
  return <input type="text" maxLength={c.max} placeholder={c.placeholder} value={valor} onChange={(e) => onChange(e.target.value)} />;
}

function ConfirmarExclusao({ recurso, item, dados, onFechar, onConfirmar }) {
  const [erro, setErro] = useState("");
  const [excluindo, setExcluindo] = useState(false);
  const bloqueio = recurso.dependentes?.(item, dados);

  return (
    <Modal titulo={`Excluir ${recurso.singular}`} onFechar={onFechar}>
      <p>
        <strong>{recurso.rotulo(item, dados)}</strong>
      </p>
      {bloqueio ? (
        <p className="alerta">{bloqueio}</p>
      ) : (
        <p className="sutil">Essa ação não pode ser desfeita.</p>
      )}
      {erro && <p className="alerta erro" role="alert">{erro}</p>}
      <div className="form-acoes">
        <button className="btn btn-claro" onClick={onFechar}>Cancelar</button>
        {!bloqueio && (
          <button
            className="btn btn-perigo"
            disabled={excluindo}
            onClick={async () => {
              setExcluindo(true);
              const msg = await onConfirmar();
              if (msg) { setErro(msg); setExcluindo(false); }
            }}
          >
            {excluindo ? "Excluindo…" : "Excluir"}
          </button>
        )}
      </div>
    </Modal>
  );
}
