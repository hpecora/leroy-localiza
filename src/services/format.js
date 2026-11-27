const moedaFmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const moeda = (v) => moedaFmt.format(Number(v) || 0);

// Normaliza para comparar sem acento / maiúsculas (filtros feitos no front).
export const normalizar = (s) =>
  String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export const storage = {
  get(area, key) {
    try { return window[area].getItem(key); } catch { return null; }
  },
  set(area, key, value) {
    try { window[area].setItem(key, value); } catch { /* modo privado */ }
  },
  remove(area, key) {
    try { window[area].removeItem(key); } catch { /* ignore */ }
  },
};
