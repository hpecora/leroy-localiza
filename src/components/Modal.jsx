import { useEffect, useRef } from "react";
import { IconeX } from "./Icones.jsx";

export default function Modal({ titulo, onFechar, children, largo }) {
  const ref = useRef(null);
  const fecharRef = useRef(onFechar);
  fecharRef.current = onFechar;

  useEffect(() => {
    const anterior = document.activeElement;
    ref.current?.focus();
    const onKey = (e) => e.key === "Escape" && fecharRef.current();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      anterior?.focus?.();
    };
  }, []);

  return (
    <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && onFechar()}>
      <div className={`modal ${largo ? "largo" : ""}`} role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={ref}>
        <div className="modal-topo">
          <h2>{titulo}</h2>
          <button className="btn-icone" onClick={onFechar} aria-label="Fechar"><IconeX /></button>
        </div>
        <div className="modal-corpo">{children}</div>
      </div>
    </div>
  );
}
