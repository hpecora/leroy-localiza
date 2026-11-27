import { NavLink, Route, Routes } from "react-router-dom";
import Busca from "./pages/Busca.jsx";
import Admin from "./pages/Admin.jsx";
import Sobre from "./pages/Sobre.jsx";
import { IconePin } from "./components/Icones.jsx";

export default function App() {
  return (
    <div className="app">
      <header className="topo">
        <div className="topo-inner">
          <NavLink to="/" className="marca" aria-label="Leroy Localiza, início">
            <span className="marca-icone"><IconePin /></span>
            <span>Leroy <strong>Localiza</strong></span>
          </NavLink>
          <nav className="nav">
            <NavLink to="/" end>Buscar</NavLink>
            <NavLink to="/sobre">Sobre</NavLink>
            <NavLink to="/admin">Admin</NavLink>
          </nav>
        </div>
      </header>

      <main className="conteudo">
        <Routes>
          <Route path="/" element={<Busca />} />
          <Route path="/sobre" element={<Sobre />} />
          <Route path="/admin" element={<Admin />} />
          <Route
            path="*"
            element={
              <div className="estado">
                <h2>Página não encontrada</h2>
                <NavLink to="/">Voltar para a busca</NavLink>
              </div>
            }
          />
        </Routes>
      </main>

      <footer className="rodape">
        Leroy Localiza · Menos tempo procurando, mais tempo realizando seus projetos.
        <span>Projeto acadêmico · Challenge FIAP 2026</span>
      </footer>
    </div>
  );
}
