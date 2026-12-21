# BOOKVERSO — código-fonte

Versão standalone do painel BOOKVERSO, para você transformar em aplicativo.

## Estrutura
- `index.html` — página principal
- `styles.css` — visual (paleta dourado/marrom da foto de perfil)
- `app.js` — lógica: Início, Estante (busca e filtros), Plano 2027 e Histórico 2010–2026
- `data/books.json` — os 349 livros (314 lidos, 5 lendo, 30 na fila de 2027)
- `icon.jpg` — foto de perfil da página, usada como ícone e fundo

## Como rodar no computador
Na pasta do projeto:
```
python3 -m http.server 8000
```
E abra http://localhost:8000 no navegador.
(É preciso um servidor local porque o app lê `data/books.json` com fetch.)

## Como virar aplicativo
- **Android/iOS com Capacitor**: `npm init`, instale `@capacitor/core` e `@capacitor/cli`,
  copie estes arquivos para a pasta `www` e rode `npx cap add android`.
- **PWA**: adicione um `manifest.json` e um service worker; dá para instalar
  pela tela inicial do celular sem loja de aplicativos.
- As alterações feitas no app ficam salvas no `localStorage` do aparelho.
  Para sincronizar entre aparelhos, troque o `localStorage` por uma API/banco
  (por exemplo, Supabase ou Firebase) mantendo o mesmo formato de `books.json`.

## PWA (instalável no celular)
Esta versão já é uma PWA: `manifest.json`, `sw.js` (funciona offline depois
da primeira abertura) e ícones 192/512 a partir da foto de perfil.
Para instalar, o app precisa estar hospedado em HTTPS (por exemplo, GitHub
Pages, Netlify ou Vercel, todos com plano gratuito). Depois de publicado,
abra o link no Chrome do celular e toque em "Instalar o BOOKVERSO"
(ou no menu ⋮ > "Instalar aplicativo"). No iPhone, use o Safari:
Compartilhar > "Adicionar à Tela de Início".
