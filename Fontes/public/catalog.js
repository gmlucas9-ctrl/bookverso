import { normalize } from "./model.js";
// Uma seleção editorial disponível mesmo sem conexão.
const works = [
  [
    "conde",
    "O Conde de Monte Cristo",
    "Alexandre Dumas",
    "Aventura",
    "Preso por uma traição, Edmond Dantès escapa de uma fortaleza e volta a Paris com uma fortuna, uma nova identidade e um plano de vingança.",
  ],
  [
    "casmurro",
    "Dom Casmurro",
    "Machado de Assis",
    "Romance",
    "Bentinho tenta reconstruir a história de seu amor por Capitu. Entre a memória e o ciúme, o que resta da verdade?",
  ],
  [
    "orgulho",
    "Orgulho e Preconceito",
    "Jane Austen",
    "Romance",
    "Elizabeth Bennet e o reservado Sr. Darcy precisam rever o que pensam um do outro em meio às convenções sociais da Inglaterra rural.",
  ],
  [
    "sherlock",
    "A Volta de Sherlock Holmes",
    "Arthur Conan Doyle",
    "Mistério",
    "Um reencontro inesperado leva o dr. Watson de volta às investigações nas ruas de Londres.",
  ],
  [
    "moby",
    "Moby Dick",
    "Herman Melville",
    "Aventura",
    "A bordo do Pequod, Ismael acompanha a obsessão do capitão Ahab pela baleia branca que lhe tomou uma perna.",
  ],
  [
    "dante",
    "A Divina Comédia",
    "Dante Alighieri",
    "Poesia",
    "Perdido numa floresta, Dante segue por uma viagem através do Inferno, do Purgatório e do Paraíso.",
  ],
  [
    "lendas",
    "As Lendas de Carlos Magno",
    "Thomas Bulfinch",
    "Mitologia",
    "As aventuras dos paladinos de Carlos Magno reúnem proezas, encantamentos e disputas de honra.",
  ],
  [
    "arqueiro",
    "O Arqueiro",
    "Bernard Cornwell",
    "Romance histórico",
    "Thomas deixa a aldeia onde cresceu e leva seu arco para os campos de batalha da Guerra dos Cem Anos.",
  ],
  [
    "obras",
    "Obras Póstumas",
    "Allan Kardec",
    "Espiritualidade",
    "Uma coletânea de textos e registros pessoais publicados após a morte de Allan Kardec.",
  ],
  [
    "gigantes",
    "Havia Gigantes na Terra",
    "Zecharia Sitchin",
    "Ensaios",
    "Sitchin propõe sua interpretação dos mitos antigos e dos relatos de gigantes.",
  ],
  [
    "isis",
    "Isis sin Velo, Tomo III",
    "H. P. Blavatsky",
    "Filosofia",
    "Um volume da obra de Blavatsky sobre filosofia, espiritualidade e tradições religiosas.",
  ],
  [
    "maconaria",
    "Maçonaria: 100 Instruções de Aprendiz",
    "Raymundo D'Elia Junior",
    "Estudos",
    "Uma introdução aos símbolos e ensinamentos do grau de aprendiz.",
  ],
];
export const catalog = works.map(([art, title, author, genre, description]) => ({
  art,
  title,
  author,
  genre,
  description,
}));
export function artwork(book) {
  if (book.art) return book.art;
  const title = normalize(book.title).replace(/^sherlock holmes: /, "");
  return catalog.find((b) => normalize(b.title) === title)?.art;
}
export function findSaved(books, item) {
  return books.find(
    (b) => artwork(b) === item.art && (!b.author || normalize(b.author) === normalize(item.author)),
  );
}
