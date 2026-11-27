import { useEffect, useState } from "react";

export function useDebounce(value, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

// true depois de `ms` enquanto `ativo` — usado para avisar do "cold start" do Render gratuito.
export function useDemorou(ativo, ms = 4000) {
  const [demorou, setDemorou] = useState(false);
  useEffect(() => {
    if (!ativo) { setDemorou(false); return; }
    const t = setTimeout(() => setDemorou(true), ms);
    return () => clearTimeout(t);
  }, [ativo, ms]);
  return demorou;
}
