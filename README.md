# Leroy Localiza · Front-end

> Menos tempo procurando, mais tempo realizando seus projetos.

Aplicação web (React + Vite) para o cliente localizar produtos dentro das lojas físicas da Leroy Merlin:
escolhe a filial, pesquisa o produto e vê **corredor, prateleira, preço e disponibilidade**.
Inclui uma **área da equipe** com os CRUDs de categorias, filiais, produtos, localizações e estoques.

- API (back-end Java no Render): https://challenge-leroy-merlin.onrender.com
- Back-end: https://github.com/felipepizzinato/Challenge_Leroy_Merlin

## Telas

| Rota | O que faz |
|------|-----------|
| `/` | Seleção de loja + busca (debounce, cancela buscas antigas), filtros por categoria e "só disponíveis", detalhes com placa de corredor e prateleira |
| `/sobre` | Proposta de valor (apoio ao pitch) |
| `/admin` | Área da equipe: listas, cadastro, edição e exclusão dos 5 recursos |

Estados tratados: carregando (com aviso de "servidor acordando" do Render gratuito), erro com "Tentar novamente", lista vazia e produto indisponível (estoque 0 aparece, não some).

## Rodar localmente

```bash
npm install
npm run dev      # http://localhost:5173
```

A URL da API vem de `VITE_API_URL` (veja `.env.example`). Sem a variável, usa a URL do Render.

> O CORS do back-end aceita **uma** origem por vez (`CORS_ORIGIN`). Hoje está em `http://localhost:5173`.
> Depois do deploy, ela precisa ser trocada para a URL da Vercel, e o localhost deixa de funcionar.

## Segurança da área administrativa

A chave `X-Admin-Key` **não está no código, nem no GitHub, nem em variável `VITE_`**.
O funcionário digita a chave na tela `/admin`; ela fica só no `sessionStorage` daquela aba (apagada ao fechar)
e é enviada direto ao back-end, que a compara com `ADMIN_API_KEY`.

A validação do login não grava nada: o front envia um `POST /categorias` com corpo vazio. Com a chave errada,
o filtro devolve **401**; com a chave certa, a validação devolve **400** (corpo inválido) e nada é cadastrado.

Como o back-end devolve **500** para erros de banco (duplicidade/dependência), o front valida antes de enviar:
nomes de categoria repetidos, localização repetida na filial, produto já cadastrado na mesma localização e
exclusões bloqueadas quando há registros dependentes.

## Deploy na Vercel

1. Suba esta pasta para um repositório no GitHub.
2. Na Vercel: **Add New → Project → Import** o repositório.
3. Framework preset **Vite** · Build `npm run build` · Output `dist`.
4. Em **Environment Variables**: `VITE_API_URL = https://challenge-leroy-merlin.onrender.com`.
5. **Deploy** e copie o domínio (ex.: `https://leroy-localiza.vercel.app`).
6. Envie o domínio para quem cuida do back-end colocar em `CORS_ORIGIN` no Render (sem barra no final).

O `vercel.json` redireciona todas as rotas para o `index.html`, então `/admin` e `/sobre` funcionam ao recarregar.

## Estrutura

```
src/
  services/api.js     cliente HTTP + tradução de erros
  services/format.js  moeda BRL, normalização, storage seguro
  services/hooks.js   debounce e aviso de demora
  pages/Busca.jsx     jornada do cliente
  pages/Admin.jsx     área da equipe (login + CRUD genérico)
  admin/recursos.js   configuração e validação dos 5 recursos
  components/         modal, estados, ícones
```
