---
name: "Bookverso"
description: "Estante de leitura sobre vidro azul, com títulos em marfim e ações em ouro."
colors:
  bg: "#091224"
  text: "#faf8f2"
  muted: "#bcc9df"
  gold: "#ffd386"
  gold-light: "#ffda98"
  gold-deep: "#f4bc66"
  ink: "#291e0e"
  edge: "rgba(199, 219, 255, 0.17)"
  soft: "rgba(170, 196, 255, 0.09)"
  glow: "rgba(181, 208, 255, 0.18)"
  field: "#09162bba"
  reading: "#a5ccff"
  finished: "#9ce4c5"
  wanted: "#d8beff"
  danger: "#ffafad"
typography:
  display:
    fontFamily: "Lora, Georgia, serif"
    fontSize: "clamp(34px, 3.05vw, 47px)"
    fontWeight: 550
    lineHeight: 1.1
    letterSpacing: "-0.036em"
  headline:
    fontFamily: "Lora, Georgia, serif"
    fontSize: "clamp(31px, 3vw, 44px)"
    fontWeight: 550
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Lora, Georgia, serif"
    fontSize: "clamp(24px, 2.1vw, 32px)"
    fontWeight: 550
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  subtitle:
    fontFamily: "Lora, Georgia, serif"
    fontSize: "21px"
    fontWeight: 550
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Manrope, sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.55
  label:
    fontFamily: "Manrope, sans-serif"
    fontSize: "14px"
    fontWeight: 650
    lineHeight: 1.55
  button:
    fontFamily: "Manrope, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.35
  input:
    fontFamily: "Manrope, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.45
  status:
    fontFamily: "Manrope, sans-serif"
    fontSize: "12px"
    fontWeight: 750
    lineHeight: 1.55
rounded:
  book: "6px"
  pin: "10px"
  control: "12px"
  glass: "20px"
  dialog: "24px"
  spot: "26px"
  circle: "50%"
spacing:
  label: "6px"
  icon: "8px"
  row: "12px"
  pair: "14px"
  filters: "16px"
  form: "17px"
  gap: "clamp(18px, 2.1vw, 32px)"
  row-gap: "32px"
components:
  button-gold:
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "11px 19px"
  button-soft:
    textColor: "{colors.text}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "11px 19px"
    backgroundColor: "{colors.soft}"
  button-glaze:
    textColor: "{colors.text}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "11px 22px"
  button-quiet:
    textColor: "{colors.muted}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "9px"
  button-link:
    textColor: "{colors.gold}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "9px 4px"
  button-round:
    size: "40px"
    rounded: "{rounded.circle}"
    backgroundColor: "{colors.soft}"
    textColor: "#dce8fa"
  input:
    backgroundColor: "{colors.field}"
    textColor: "{colors.text}"
    typography: "{typography.input}"
    rounded: "{rounded.control}"
    padding: "11px 13px"
    width: "100%"
  navigation:
    textColor: "{colors.muted}"
    typography: "{typography.label}"
  navigation-active:
    textColor: "{colors.gold}"
  status-reading:
    textColor: "{colors.reading}"
    typography: "{typography.status}"
  book:
    rounded: "{rounded.book}"
    textColor: "{colors.text}"
    width: "100%"
  spot:
    rounded: "{rounded.spot}"
    padding: "36px 5%"
  glass:
    rounded: "{rounded.glass}"
  dialog:
    rounded: "{rounded.dialog}"
    padding: "26px"
    width: "min(480px, 94vw)"
---

# Design System: Bookverso

## Overview

**Creative North Star: "Vidro celeste e atlas de estrelas"**

O livro ocupa o primeiro plano. No destaque, a capa inclinada divide a cena com a lua refletida no lago. A luz fica ao lado do texto no computador e acima dele no celular. A faixa azul sob o título mantém a leitura confortável nas duas composições.

O vidro reúne controles relacionados, como filtros ou indicadores da estante. Entre esses conjuntos, as capas aparecem diretamente sobre o fundo azul. O dourado da marca reaparece no comando principal, na posição atual e no foco do teclado.

**Key Characteristics:**

- Capa com proporção de 2 para 3 e lombada à esquerda.
- Títulos em Lora, comandos e dados de leitura em Manrope.
- Painéis translúcidos com contorno fino e conteúdo em alto contraste.
- Troca manual de livro, com setas e indicação da posição atual.

## Colors

O azul escuro sustenta a leitura sob pouca luz. Os tons quentes ligam o símbolo do livro à lua e às ações.

### Primary

O **ouro** identifica o foco, a seção atual, o autor no destaque e o preenchimento da barra de progresso. O botão principal combina **ouro claro** e **âmbar** em um gradiente de 120° com texto em **tinta escura**.

### Secondary

O ponto e o nome da situação compartilham a mesma cor. Azul indica “Lendo”, verde indica “Lido”, lilás indica “Quero ler” e ouro indica “Pausado”. O coral distingue comandos de exclusão. Os ícones dos contadores usam tons próprios, próximos aos das situações.

### Neutral

O **azul da noite** cobre a página mesmo antes do carregamento da imagem. O **marfim** identifica títulos e valores. O **azul de neblina** diferencia autoria, rótulos e instruções. A borda do vidro delimita superfícies e o reflexo responde à passagem do ponteiro.

## Typography

Lora e Manrope são fontes variáveis locais. Georgia substitui Lora e a família sem serifa do sistema substitui Manrope. Os algarismos tabulares do corpo mantêm as contagens alinhadas.

### Hierarchy

- **Destaque.** A maior escala abre espaço para o nome do livro. Acima de 38 caracteres, o título usa uma escala menor e ocupa até três linhas. Até 560px, a escala padrão varia de 26px a 32px.
- **Página e seção.** Os títulos equilibram as quebras de linha. No celular, o nome da página usa 29px e a seção usa 23px, com redução para 21px até 380px.
- **Texto.** A sinopse ocupa até 45 caracteres tipográficos por linha, com entrelinha de 1,65 no computador e 1,5 no celular. Na comunidade, o texto das publicações usa entrelinha de 1,7.
- **Controles.** Os pesos 650, 700 e 750 diferenciam rótulos, ações e situações. Na estante, cada título ocupa até duas linhas e o nome do autor ocupa uma.

## Layout

A página centraliza a área útil e alinha a marca, o destaque, a estante e o rodapé nas mesmas margens. A grade separa as fileiras por 32px. A faixa horizontal encaixa cada capa no início da área visível durante a rolagem.

| Largura da tela | Área útil | Colunas da grade | Navegação e destaque |
| --- | --- | --- | --- |
| Acima de 1160px | 89%, até 1200px | 6 | Menu no topo, capa e texto lado a lado |
| 901 a 1160px | 93% | 5 | De 901 a 1010px, o menu mantém só os rótulos |
| 731 a 900px | 92% | 4 | Menu fixo embaixo. De 731 a 820px, o seletor usa apenas setas |
| 561 a 730px | 92% | 3 | Ações da estante abaixo do texto e contadores em duas colunas |
| Até 560px | Margens de 16px | 2 | Capa acima do texto e seletor abaixo das ações |

Até 560px, cada livro ocupa 41% da faixa horizontal. A borda da próxima capa indica que há mais livros. Os filtros permitem quebra de linha e a busca ocupa a primeira linha inteira até 730px.

## Elevation & Depth

O vidro combina três tons de azul em um gradiente de 112°, borda de 1px e desfoque do fundo de 24px com saturação de 130%. No destaque, um degradê escurece a área do texto. A caixa de diálogo usa fundo mais opaco e desfoca a página em 10px.

### Shadow Vocabulary

| Elemento | Sombra CSS | Efeito |
| --- | --- | --- |
| Ação principal | `inset 0 1px #ffffff66, 0 4px 14px #06102340` | Reflexo na borda superior |
| Destaque | `inset 0 0 0 1px #dce5ff30, 0 18px 40px #00000026` | Contorno sobre a paisagem |
| Capa | `1px 2px 3px #01081980, 0 10px 23px #0108196b` | Separação entre livro e estante |
| Diálogo | `0 28px 90px #02091794` | Ênfase no formulário aberto |

A troca de destaque dura 420ms e parte de um deslocamento vertical de 7px. A capa da estante sobe 5px em 300ms ao passar o ponteiro. A preferência por movimento reduzido desativa animações, transições e rolagem suave.

## Shapes

Os cantos da capa são mais estreitos na lombada (4px) e mais largos no corte (9px). A capa em destaque usa 5px e 10px, com perspectiva de 900px. O marcador tem cantos de 10px e as setas são circulares. No celular, o destaque assume o raio de 20px dos painéis e a faixa de entrada usa 17px.

## Components

### Destaque e estante

O destaque apresenta uma obra por vez. Uma sugestão mostra a sinopse e “Quero ler”. Se a obra já estiver salva, o comando passa a “Ver na estante”. Uma leitura pessoal troca a sinopse pelo progresso e oferece “Atualizar progresso”. O seletor mostra pontos para até sete obras e uma contagem para coleções maiores.

A capa abre detalhes ou edição. Quando falta uma ilustração, o título determina uma entre sete cores de encadernação. A moldura, a marca e a autoria completam a capa. No computador, o marcador aparece ao passar o ponteiro, ao receber foco ou quando o livro está salvo. No toque, ele fica ao lado da legenda.

### Botões

A ação principal recebe o gradiente dourado. Ações secundárias usam vidro claro ou, sobre a paisagem, vidro com desfoque de 16px. “Cancelar” aparece em tom discreto e links textuais usam ouro. A altura mínima usual é 44px e passa a 46px no destaque e nos diálogos.

Ao passar o ponteiro, o dourado clareia e sobe 1px. O vidro ganha um reflexo. Ao pressionar, o botão reduz a escala para 98%. Botões desativados usam 45% de opacidade e ações em curso usam o cursor de progresso.

### Navegação

Cinco destinos combinam texto e ícones de traço arredondado. O atributo `aria-current` identifica a página ativa e acende uma linha dourada de 3px na base do item. Na barra inferior, a linha fica no topo e mede 2px. Cada botão com apenas um ícone recebe um nome acessível.

### Situação e progresso

A situação combina texto e ponto colorido. Quando o total é conhecido, uma barra de 6px acompanha a porcentagem. No destaque, o leitor também vê as páginas lidas e o total. A versão compacta mantém a porcentagem ao lado da barra.

### Formulários e mensagens

O rótulo fica 6px acima do campo. A altura mínima é 46px e as entradas desativadas usam 55% de opacidade. Na busca, um contorno dourado de 2px envolve o campo e a lupa juntos. A largura máxima dos diálogos é 480px, ou 610px para editar um livro. Ações de edição permanecem acessíveis na base do formulário durante a rolagem.

Erros aparecem dentro do formulário em tom pêssego sobre fundo avermelhado. Confirmações breves aparecem acima da navegação, em uma região de status anunciada sem interromper a leitura.

## Do's and Don'ts

### Do:

- **Do** · Use o contorno dourado de 3px com afastamento de 4px nos controles comuns que recebem foco pelo teclado.
- **Do** · Mantenha o nome da situação ao lado do ponto de 7px, inclusive nas listas compactas.
- **Do** · Reserve 69px mais a área segura inferior para a navegação fixa em telas de até 900px.

### Don't:

- **Don't** · Não aplique o desfoque de 24px do painel às capas ou aos textos.
- **Don't** · Não exija a passagem do ponteiro para mostrar o marcador de 40px em telas de toque.
- **Don't** · Não apresente uma porcentagem quando o total de páginas for desconhecido. Mostre a página atual.
