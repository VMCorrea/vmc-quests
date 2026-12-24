# VMC Quests

Diário global para Foundry VTT v14. Ative o módulo no mundo e use o livro aberto nas ferramentas de tokens do canvas.

## Mestre

- Em **Arquivo do mestre**, use **Nova missão** para preparar uma missão privada. Criar em **Ativas** disponibiliza a missão ao grupo assim que você salva. Criar em um mural segue a visibilidade dele.
- Use **+** em **Murais** para criar um mural, inicialmente oculto. Edite o mural para publicá-lo. Use as setas para ordenar os murais e arraste os cards para ordenar as missões.
- Em **Categorias**, defina nome, emoji e cor. No editor da missão, escolha a categoria e marque quais campos, objetivos e recompensas os jogadores podem ver. As notas do mestre ficam sempre privadas.
- Em **Mover para**, escolha um único mural ou o arquivo. **Ativar** retira a missão do mural. **Voltar ao mural** recupera a origem e preserva o progresso. Ao excluir um mural, as missões nele voltam ao arquivo. As já ativas continuam ativas.
- Objetivos pendentes, concluídos ou fracassados têm contadores independentes. Só o mestre encerra a missão. As recompensas são informativas.
- **Mostrar a todos** abre a versão pública para os jogadores conectados. **Enviar ao chat** grava uma cópia pública daquele momento. Ocultar informações depois não apaga mensagens anteriores.
- Excluir uma missão a envia à **Lixeira**. Restaurar recupera o estado anterior ou usa o arquivo se o mural deixou de existir.

## Grupo

Os jogadores consultam os murais públicos e as missões ativas, concluídas ou fracassadas. Podem pesquisar, filtrar por categoria, alternar entre cards e lista e rastrear missões ativas. A posição, a largura, a opacidade, os filtros e a opção de ocultar o painel são individuais. Arraste o cabeçalho para reposicionar.

## Armazenamento

O primeiro salvamento cria o compêndio privado do mundo `world.vmc-quests`. Mantenha-o desbloqueado e restrito aos mestres, inclusive assistentes. Não remova nem renomeie o registro interno. Inclua o compêndio e as configurações do mundo no backup. O módulo publica uma cópia filtrada em uma configuração global e guarda preferências por usuário.

A versão 0.1.1 não inclui dificuldade, histórico narrativo, avisos automáticos de progresso, integrações com fichas ou documentos, duplicação, modelos ou importação e exportação.

## Idioma

O VMC Quests segue o idioma configurado no Foundry. Selecione Português (Brasil) (`pt-BR`) ou English (`en`) e recarregue o mundo. Para outros idiomas, o Foundry usa as traduções em inglês como alternativa. Os rótulos dos novos cards do chat seguem o idioma de quem lê. O conteúdo escrito pelo mestre permanece no idioma original.
