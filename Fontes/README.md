# Bookverso 4

Aplicativo web instalável em português do Brasil, preparado para funcionar em subpastas do GitHub Pages. Os arquivos que devem ir ao site ficam exclusivamente em `public/`. Não publique o kit de transferência ou os arquivos da sua biblioteca pessoal.

## Desenvolvimento

O site compilado funciona sem Node no servidor. Para trabalhar no código, use Node.js 22 ou 24 e npm.

1. Rode `npm ci` com o arquivo de versões incluído.
2. Rode `npm start` e abra `http://127.0.0.1:4173/bookverso/`. Os módulos precisam de HTTP ou HTTPS.
3. Depois de mudar o código ou os recursos, rode `npm run build`. Esse comando gera o conjunto de ícones, o módulo Firebase e o cache versionado. Publique o conteúdo atualizado de `public/`.
4. Ao testar alterações do service worker, feche as abas antigas do aplicativo e abra novamente. Durante o desenvolvimento, pode ser útil ignorar o service worker nas ferramentas do navegador.

## Arquitetura

| Arquivo | Função |
| --- | --- |
| `public/index.html`, `public/styles.css` | Estrutura, tema, componentes adaptativos e estados de foco |
| `public/app.js` | Rotas por fragmento, interação, diálogos, sessão, gravações e transferência de dados |
| `public/model.js` | Validações, normalização, regras de progresso, planos e migração de backups |
| `public/catalog.js` | Seleção editorial e correspondência com as ilustrações |
| `public/ui.js` e `public/forms.js` | Componentes de leitura, formulários e preparação de fotos |
| `public/cloud.js` e `public/firebase-config.js` | Autenticação, banco, transações, publicação e tratamento de falhas |
| `firestore.rules` | Permissões por titular, validação dos dados e acesso às publicações |
| `scripts/` | Servidor local, geração do SDK, ícones e service worker |
| `tests/` | Testes de domínio, permissões e navegador |
| `ART.md` | Origem das imagens geradas e instruções de criação |

Os caminhos são relativos e os links `#inicio`, `#estante`, `#planos`, `#historico` e `#comunidade` funcionam sem reescrita no servidor. A pesquisa geral abre com a lupa, a tecla de barra ou Ctrl+K. A busca da estante preserva o foco e ignora diferenças de acentuação.

## Dados

- O modo local grava o conjunto de livros e planos em uma única chave do localStorage por caminho. A separação por caminho evita colisões acidentais de nomes. Sites servidos pela mesma origem podem acessar o mesmo armazenamento. Use uma conta e um dispositivo de confiança para informações privadas.
- O JSON original é aceito diretamente. A versão 4 usa `{version:4,books:[],plans:[]}`. O importador converte as datas, os planos anuais e a ordem mensal. Valores de ano sem mês continuam sem dia atribuído. O arquivo original está guardado à parte. Uma segunda importação preserva a cópia existente quando identificador, título e autor coincidem. Planos com o mesmo identificador são mantidos. Para restaurar fielmente um backup, prefira uma estante vazia.
- Em uma instalação antiga na mesma origem, a opção de recuperar dados locais procura as chaves `bookverso-books`, `bookverso-planos` e `bookverso-planos-extras`. O navegador não transfere dados locais entre endereços de contas GitHub diferentes. A cópia entregue reflete os dados presentes no ZIP recebido.
- Na conta, os livros ficam em `users/{uid}/books/{id}` e a revisão e os planos em `users/{uid}/settings/library`. As transações verificam a revisão antes de escrever alterações. Um leitor usando outra aba recebe a atualização da revisão. Se a revisão mudar durante uma edição, copie o rascunho antes de recarregar.
- A primeira sincronização com o servidor lê a coleção completa do titular. Operações de importação na conta são limitadas a 450 alterações de livros de cada vez e 500.000 bytes de planos. O conjunto original cabe em uma operação. O importador aceita arquivos de até 10 MB e 10 mil livros no modo local, sujeito à cota do navegador.
- `posts/{id}` permanece de leitura pública, incluindo resenhas e recomendações legadas. Para limitar as leituras, o mural começa com 15 publicações e filtra o conjunto carregado. O botão de carregar mais expande a consulta. Qualquer leitor autenticado pode publicar. A foto opcional é recomprimida em JPEG. As anotações da estante nunca são preenchidas automaticamente no texto público.
- A exclusão de conta exige nova autenticação. A limpeza dos dados usa lotes de até 200 documentos antes da exclusão no Authentication. Uma falha entre serviços pode exigir nova tentativa. Antes de excluir a conta, faça um backup. O backup da estante não inclui as postagens.
- O cache para uso offline inclui somente os recursos públicos do app. Contas e publicações precisam de conexão. Uma cópia local pode ser usada sem internet após a instalação do cache. Alterar a estante local não atualiza a nuvem automaticamente.
- Há 12 capas ilustrativas criadas para o aplicativo. Títulos sem correspondência recebem uma capa tipográfica. Não há dependência de um serviço externo de capas.

## Testes

- `npm test` executa os testes do modelo de dados.
- `npm run test:web` exige Microsoft Edge instalado ou `CHANNEL` com outro canal compatível com Playwright. Usa uma coleção sintética por padrão. A variável `BOOKVERSO_FIXTURE` pode indicar o caminho local do JSON original.
- Para testar permissões e conexão localmente, inicie o Firebase CLI com Java compatível e rode `firebase emulators:start --only auth,firestore --project demo-bookverso`. Em outro terminal, use `npm run test:rules`. Esse teste limpa exclusivamente o projeto de demonstração do emulador na porta 8811.
- Para incluir cadastro e sincronização no navegador, mantenha os dois emuladores em execução depois do teste de regras. No PowerShell use `$env:TEST_CLOUD="1"` e rode `npm run test:web`. O teste injeta o SDK de emulação somente nessa sessão, bloqueia requisições HTTPS externas e usa endereços de teste.
- A configuração web pública do Firebase foi preservada. Caso o banco seja compartilhado com outro app, integre as regras de forma compatível antes da publicação. A validação mais estrita exige atualizar clientes antigos para gravar livros e posts. Leia o guia do kit para a ativação em produção.

## Licenças

As fontes Manrope e Lora e os ícones Lucide são distribuídos com suas licenças na pasta `public/assets/`. O pacote Firebase contém os avisos de licença gerados na compilação. Os arquivos de implantação não contêm as anotações do acervo pessoal.
