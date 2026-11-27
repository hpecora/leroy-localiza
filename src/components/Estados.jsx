export function Carregando({ texto = "Carregando…", demorou }) {
  return (
    <div className="estado" role="status" aria-live="polite">
      <span className="spinner" />
      <p>{texto}</p>
      {demorou && (
        <p className="sutil">
          O servidor pode estar "acordando" depois de um tempo sem uso. Na primeira consulta isso pode levar até 1 minuto.
        </p>
      )}
    </div>
  );
}

export function Erro({ mensagem, onTentar }) {
  return (
    <div className="estado erro" role="alert">
      <p><strong>Algo deu errado.</strong> {mensagem}</p>
      {onTentar && <button className="btn" onClick={onTentar}>Tentar novamente</button>}
    </div>
  );
}

export function Vazio({ titulo, children }) {
  return (
    <div className="estado vazio">
      <h3>{titulo}</h3>
      {children && <p className="sutil">{children}</p>}
    </div>
  );
}
