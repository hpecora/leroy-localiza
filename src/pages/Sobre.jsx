import { Link } from "react-router-dom";

const passos = [
  { n: "1", t: "Escolha a loja", d: "Cada unidade tem seus próprios corredores, preços e estoque." },
  { n: "2", t: "Pesquise o produto", d: "Digite parte do nome: \"furad\" já encontra a furadeira." },
  { n: "3", t: "Vá direto à prateleira", d: "Veja corredor, prateleira, preço e se tem em estoque." },
];

export default function Sobre() {
  return (
    <article className="sobre">
      <h1>Menos tempo procurando, mais tempo realizando seus projetos.</h1>
      <p className="lead">
        Lojas de construção e decoração são enormes. O Leroy Localiza leva para o celular do cliente
        a informação que hoje depende de procurar um vendedor: <strong>onde está o produto, quanto custa e se tem em estoque</strong>.
      </p>

      <ol className="passos">
        {passos.map((p) => (
          <li key={p.n}>
            <span className="passo-n">{p.n}</span>
            <div><strong>{p.t}</strong><p>{p.d}</p></div>
          </li>
        ))}
      </ol>

      <div className="colunas">
        <section>
          <h2>Para o cliente</h2>
          <ul>
            <li>Autonomia para encontrar produtos sozinho</li>
            <li>Menos tempo rodando corredores</li>
            <li>Preço e disponibilidade antes de ir até a prateleira</li>
            <li>Sem instalar app: funciona no navegador</li>
          </ul>
        </section>
        <section>
          <h2>Para a loja</h2>
          <ul>
            <li>Menos perguntas repetitivas aos vendedores</li>
            <li>Equipe livre para atendimentos especializados</li>
            <li>Menos compras abandonadas</li>
            <li>Catálogo, localizações e estoque atualizados pela equipe</li>
          </ul>
        </section>
      </div>

      <p className="cta-linha"><Link className="btn" to="/">Experimentar a busca</Link></p>
    </article>
  );
}
