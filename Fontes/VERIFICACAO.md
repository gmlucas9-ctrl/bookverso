# Verificação da entrega

A verificação foi local, com Edge em modo automatizado, emuladores de Firebase Authentication e Firestore e um endereço que reproduz a subpasta do GitHub Pages.

## Resultados

- O arquivo pessoal foi mantido fora da pasta pública. Foram conferidos os 36 arquivos extraídos do pacote publicável, a cópia das regras no guia e a abertura da estante com a rede desligada.
- O importador leu os 349 livros do JSON de origem, incluindo 314 concluídos, 5 em leitura e 30 na fila. O plano de 2027 contém 35 títulos. Os seis livros sem mês de término mantêm o ano.
- Os três testes do modelo passaram. Eles cobrem as datas, os limites de páginas, a busca por texto, a conversão de dados legados, a reimportação, os planos e o controle de alterações simultâneas no navegador.
- Os três testes de regras passaram. Uma conta de teste tentou consultar, alterar e excluir documentos de outra e foi bloqueada. Foram testados o mural público, a criação de post, a validação de campos, o bloqueio da troca de autoria e a gravação em lote dos 349 livros.
- Os fluxos do navegador passaram com dados de teste e com o acervo original. A verificação incluiu arquivo inválido, progresso acima do total, edição, recarga, filtros, histórico, planos, busca geral, exclusão, exportação e modo offline.
- Nos emuladores, foram testados cadastro por e-mail e senha, importação, persistência após recarregar, atualização de páginas, recomendação, remoção, saída, nova entrada e exclusão de uma conta descartável.
- A interface foi inspecionada em celular, tablet e computador simulados. O teste de largura foi de 320 a 1.366 pixels e a captura ampla usou 1.440 pixels. O axe não registrou violações nas sete verificações móveis finais. A verificação automática não substitui uma auditoria com usuários e tecnologias assistivas.

## Validação no endereço definitivo

A publicação, a autorização do domínio, os provedores de login e a configuração das regras permanecem no ambiente do titular. Confira o login real com Google, o recebimento de e-mail de recuperação, a instalação do PWA no celular e a leitura em dois dispositivos após a publicação. Nenhuma conta real ou coleção de produção foi alterada nesta revisão.
