# BOOKVERSO — menu, login com Google e comunidade

Nova versão do app BOOKVERSO. Além da sua estante (Início, Estante,
Plano 2027 e Histórico, que continuam funcionando como antes),
agora tem:

- **Menu lateral** (botão ☰ no topo): Início, Estante, Plano 2027,
  Histórico, Comunidade, Minhas leituras (conta) e
  Entrar com Google / Sair, com nome e foto de quem está logado.
- **Login com Google** (Firebase Authentication): qualquer leitor
  entra com a conta Google dele, sem senha nova.
- **Minhas leituras**: cada leitor registra os livros dele
  (título, autor, status, página atual/total, nota, data de
  término e anotações), salvos na conta dele.
- **Comunidade**: os leitores compartilham a experiência com um
  livro (título, autor, nota e texto) e todo mundo vê os posts.

Para o login e a comunidade funcionarem, falta um passo seu:
criar o projeto gratuito no Firebase e colar a configuração no
app. É uma vez só, leva uns 10 minutos. Siga o passo a passo.

## Passo a passo

### 1. Criar o projeto no Firebase

1. Entre em <https://console.firebase.google.com> com sua conta Google.
2. Clique em **Adicionar projeto** (ou "Criar um projeto").
3. Nome do projeto: `bookverso` (se já existir, pode ser
   `bookverso-do-gui` ou outro nome livre).
4. O Google Analytics é opcional — pode desativar para simplificar.
5. Clique em **Criar projeto** e aguarde.

### 2. Ativar o login com Google

1. No menu esquerdo do console, clique em **Authentication**
   (pode estar dentro de "Criar" / "Build").
2. Clique em **Começar** (Get started), se aparecer.
3. Na aba **Sign-in method**, clique em **Google**.
4. Ative a chave **Ativar**, escolha o e-mail de suporte
   (o seu) e clique em **Salvar**.

### 3. Criar o banco de dados (Firestore)

1. No menu esquerdo, clique em **Firestore Database**.
2. Clique em **Criar banco de dados** (Create database).
3. Escolha o local mais perto (por exemplo
   `southamerica-east1`, São Paulo) e clique em **Avançar**.
4. Escolha **Iniciar no modo de produção** e clique em **Criar**.
   (As regras de verdade você publica no passo 5.)

### 4. Registrar o app Web e pegar a configuração

1. Na página inicial do projeto, clique no ícone **</>** (Web)
   para adicionar um app Web. Se não aparecer, clique na
   engrenagem > **Configurações do projeto** e desça até
   "Seus aplicativos".
2. Apelido do app: `BOOKVERSO`. **Não** marque "Firebase Hosting".
3. Clique em **Registrar app**. Vai aparecer um código com um
   objeto parecido com este:

   ```js
   const firebaseConfig = {
     apiKey: "AIza...",
     authDomain: "bookverso-xxxxx.firebaseapp.com",
     projectId: "bookverso-xxxxx",
     storageBucket: "bookverso-xxxxx.appspot.com",
     messagingSenderId: "1234567890",
     appId: "1:1234567890:web:abcdef"
   };
   ```

4. Abra o arquivo **`firebase-config.js`** desta pasta e cole os
   seus valores no lugar dos exemplos (`COLE_AQUI_...`,
   `SEU_PROJETO` etc.), mantendo as aspas e as vírgulas.
5. Salve o arquivo.

> **Essa configuração é pública por natureza** — ela só identifica
> o seu projeto e fica visível para qualquer pessoa que abrir o
> app, como em qualquer site que usa Firebase. Quem protege os
> dados são as regras do passo 5. Nunca cole senha nenhuma no app:
> o login é feito pelo Google.

### 5. Publicar as regras de segurança

1. No console, vá em **Firestore Database** > aba **Regras** (Rules).
2. Apague o conteúdo que estiver lá e cole todo o conteúdo do
   arquivo **`firestore.rules`** desta pasta.
3. Clique em **Publicar**.

Essas regras dizem: os posts da comunidade qualquer pessoa pode
ler, mas só quem está logado publica (e só apaga os próprios
posts); as leituras de cada leitor só o próprio dono acessa.

### 6. Autorizar o domínio do seu site

Sem este passo, o login com Google é bloqueado no seu endereço.

1. No console, vá em **Authentication** > aba **Settings**
   (Configurações) > **Authorized domains** (Domínios autorizados).
2. Clique em **Adicionar domínio** e adicione:

   ```
   gmlucas9-ctrl.github.io
   ```

3. Salve. (Os domínios `localhost` e o do próprio Firebase já vêm
   autorizados.)

### 7. Subir os arquivos no GitHub

No seu repositório `bookverso` do GitHub, clique em
**Add file > Upload files** e suba os arquivos desta pasta,
substituindo os que já existem:

- **Substituir:** `index.html`, `app.js`, `styles.css`, `sw.js`
  (e o `README.md`, se quiser)
- **Adicionar (novos):** `auth-community.js`, `firebase-config.js`
  (já com a sua configuração colada), `firestore.rules`
- Os ícones, o `manifest.json` e a pasta `data/` continuam os
  mesmos — não precisa subir de novo.

Depois de subir, aguarde 1–2 minutos e abra
<https://gmlucas9-ctrl.github.io/bookverso/> no celular. Se o app
já estiver instalado, feche e abra de novo (ou recarregue duas
vezes) para ele pegar a versão nova.

## Como testar

1. Toque no botão **☰** e depois em **Entrar com Google**.
2. Entre com sua conta. Seu nome e foto aparecem no menu.
3. Em **Minhas leituras**, registre um livro — ele fica salvo na
   sua conta, não só no aparelho.
4. Em **Comunidade**, publique sua experiência com um livro.
5. Peça para outra pessoa abrir o link, entrar com o Google dela
   e publicar também: o post aparece para todo mundo.

## Arquivos desta versão

| Arquivo | O que é |
|---|---|
| `index.html` | Página do app, com menu lateral e abas |
| `app.js` | Estante, plano 2027, histórico e menu |
| `auth-community.js` | Login com Google, minhas leituras e comunidade |
| `firebase-config.js` | **Onde você cola a configuração do Firebase** |
| `firestore.rules` | Regras de segurança para colar no console |
| `styles.css` | Visual do app |
| `sw.js` | Cache offline (versão `bookverso-v3`) |
| `manifest.json`, ícones | Instalação como aplicativo (PWA) |
| `data/books.json` | Os 349 livros da sua estante |

## Observações

- Sem a configuração do Firebase colada, o app continua
  funcionando localmente (estante, plano e histórico) e as telas
  de conta e comunidade avisam que falta conectar o Firebase.
- As leituras registradas na conta ficam no Firestore, separadas
  por usuário. A sua estante pessoal (os 349 livros) continua
  como estava, guardada no aparelho.
- O plano gratuito do Firebase (Spark) é suficiente para começar:
  login com Google é gratuito e o Firestore gratuito aguenta
  milhares de leituras e posts por dia.
