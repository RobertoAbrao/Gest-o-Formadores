# Verificações manuais antes do merge

O que não dá (ainda) para testar automaticamente. **Esta trava é manual, portanto mais
fraca**: reconfira estes itens antes de todo merge que mexa na área indicada. Quando der
para automatizar, automatize e tire daqui.

## Anexo de imagem em etapa de projeto (caso Sumaré, 25/11/2026)

**Área:** `src/lib/anexos/reduzir-imagem-navegador.ts` e o upload em
`src/components/projetos/form-projeto.tsx`.

**Por que é manual:** a redução usa `<img>` + `canvas`, que só existem no navegador. A regra
de quando e quanto reduzir é testada (`src/lib/anexos/preparar-arquivo.test.ts`); o desenho
no canvas, não.

**História:** foto de celular passava do limite de 1 MB por documento do Firestore, era
recusada, e o formulário dizia "Anexo enviado" mesmo assim.

Passo a passo (em `/projetos` → editar um projeto de teste):

1. **Foto grande de celular** (2–5 MB, JPG) num Simulado com data.
   Deve aparecer: "Anexo enviado. A imagem foi reduzida para caber no limite de 1 MB."
   Recarregue a página: o anexo continua lá. Abra "Ver Linha do Tempo": a foto aparece no
   Simulado, **em pé se foi tirada em pé** (orientação EXIF respeitada).
2. **Imagem pequena** (< 700 KB) — deve aparecer só "Anexo enviado." (vai sem redução).
3. **PNG transparente grande** (> 750 KB) como brasão — o fundo transparente deve virar
   **branco**, não preto.
4. **Imagem na Implantação** (com data) — deve aparecer na Linha do Tempo e em "Ver detalhes".
5. **Sem internet** (DevTools → Network → Offline) e envie uma imagem: o botão fica
   carregando; **não** pode aparecer "Anexo enviado". Volte a conexão: conclui.
6. **HEIC** (foto de iPhone) no Chrome, se tiver uma: deve aparecer "Anexo não enviado" com
   o pedido de salvar como JPG ou PNG.

## Dashboard do Administrador — "Precisa de você" (redesenho de 25/11/2026)

**Área:** `src/app/(app)/dashboard/page.tsx` e `src/components/dashboard/`.

**Por que é manual:** o projeto não tem teste de tela (precisaria de login e de um Firestore
de teste). A regra de cada coluna é testada (`src/lib/dashboard/agenda.test.ts`); o
comportamento da tela, não.

**História:** a versão antiga relia o banco inteiro a cada mudança e, enquanto relia,
trocava a página por um spinner. O detalhe da formação aberto fechava, voltava para a
primeira aba e perdia o texto digitado — bastava marcar um item do checklist. Concluir e
Arquivar saíam com um toque, sem confirmação.

Passo a passo (logado como administrador, em `/dashboard`):

1. **Não pisca.** Abra uma formação pelo Dashboard, digite algo numa observação (sem
   salvar) e marque um item do checklist. A janela continua aberta, na mesma aba, com o
   texto. Repita com outra pessoa (ou outra aba) editando uma formação: a lista atrás
   muda sozinha e a janela não fecha.
2. **Concluir pede confirmação.** Numa formação em "Atrasado" (terminou e não foi
   concluída), clique em Concluir: aparece a confirmação citando a demanda de
   agradecimento. Confirme: a formação fica com "Concluída · falta arquivar" e a demanda
   aparece em "Próximos 7 dias".
3. **Arquivar tem Desfazer.** Clique em Arquivar nela: o aviso mostra "Desfazer"; desfaça
   e ela volta.
4. **Bolinha da demanda.** Clique na bolinha de uma demanda: ela sai da lista e o aviso
   mostra "Desfazer". Abra a demanda no Diário (`/diario`): o histórico registra a mudança
   "(pelo Dashboard)".
5. **Filas.** "Falta concluir", "Começam em 7 dias" e "Sem formador" abrem o Acompanhamento
   já filtrado, com o mesmo número. "Demandas vencidas" e "Demandas sem prazo" filtram a
   própria tela.
6. **Celular (DevTools, 360 px).** As filas rolam de lado; as colunas viram abas
   "Atrasado · Hoje · 7 dias" com a contagem; nada vaza para a direita.
7. **Erro de leitura.** Quando o Firestore recusa uma consulta (ex.: perfil sem permissão),
   aparece o aviso "Não deu para carregar…" com "Tentar de novo", e as filas daquela
   coleção mostram "—" em vez de 0. Atenção: **sem internet não é erro** — o Firestore
   espera a conexão e pode mostrar o que tem em cache; não use o modo Offline para testar
   este passo.

## Campo "Material" do projeto — lista fixa (25/11/2026)

**Área:** `src/components/projetos/seletor-materiais.tsx` e o campo `material` em
`src/components/projetos/form-projeto.tsx`.

**Por que é manual:** a tela precisa de login e Firestore. A regra (ler, marcar, desmarcar,
preservar texto antigo) é testada em `src/lib/projetos/materiais.test.ts`; o clique, não.

**O que pode quebrar:** projeto antigo com texto livre perder o que estava escrito.

Passo a passo (em `/projetos` → editar):

1. **Projeto antigo com texto livre** (ex.: "Apostila própria"): abra, **não mexa** no
   Material, mude outro campo e salve. Em "Ver detalhes", o Material continua idêntico.
2. No mesmo projeto, marque **Sabe**: o campo mostra "Sabe, Apostila própria", e o texto
   antigo aparece marcado no grupo "Texto antigo (fora da lista)". Salve e confira.
3. Desmarque o texto antigo: some do campo. Salve: em "Ver detalhes" fica só "Sabe".
4. **Projeto novo**: marque dois produtos de selos diferentes (ex.: Peripécias e Sabe). O
   campo mostra "Sabe, Peripécias" (ordem do catálogo, não do clique).
5. Busca: digite "lum" no campo de busca do seletor: aparece **Lúmina**.
6. Na lista de `/projetos`, buscar "Sabe" ainda encontra o projeto.

## "O que o município comprou" — anos por material (25/11/2026)

**Área:** `src/components/projetos/compra-por-material.tsx` e o campo `materiaisComprados`.

**Por que é manual:** a tela precisa de login e Firestore. O resumo e o que vai ao banco
são testados em `src/lib/projetos/compra-material.test.ts`; a gravação pelo robô, em
`src/components/projetos/projeto-form-schema.test.ts`; o clique, não.

Passo a passo (em `/projetos` → editar um projeto de teste):

1. Sem material marcado, o bloco diz "Marque um material acima…".
2. Marque **Sabe** e **Peripécias** no Material: aparece um bloco para cada.
3. No Sabe, clique **"Marcar 1º ao 9º"**, marque **LP** e **MAT** e o **Livro do
   Coordenador**. Resumo: "Todos os anos (1º ao 9º) - LP e MAT + Livro do Coordenador".
4. No Peripécias, marque **Educação Infantil**. Salve.
5. Na lista de `/projetos`, embaixo do material, aparecem as duas linhas. Buscar
   "Coordenador" encontra o projeto. Em "Ver detalhes" e no relatório impresso, idem.
6. Desmarque **Peripécias** no Material e salve: a linha dele some dos detalhes.
7. **Projeto antigo** (sem nada disso): abre, salva e continua igual.
8. **Robô `/agente`**: preencha os anos de um material nos dados gerais, deixe o robô
   salvar a etapa e recarregue a página: os anos continuam lá.

## Rolagem do mouse em listas dentro de janelas (25/11/2026)

**Área:** `src/components/ui/popover.tsx` (todo Popover passou a ser `modal` por padrão).

**Por que é manual:** a rolagem é do navegador. O teste (`src/components/ui/popover.test.ts`)
trava o padrão `modal`; que a roda do mouse role de fato, só na tela.

**História:** em Projetos → Editar, a lista do Material não rolava com a roda do mouse.
O Dialog bloqueava a rolagem de tudo fora dele, e a lista é desenhada fora.

Passo a passo — em cada item, abra a lista e role **com a roda do mouse**:

1. `/projetos` → Editar → **Material**: rola até Peripécias.
2. `/projetos` → Editar → **Formadores** do projeto: rola.
3. `/formadores` → editar um formador → **Municípios**: rola.
4. `/formacoes` (ou o quadro) → editar uma formação → listas de **formadores/materiais**: rolam.
5. Com qualquer lista aberta, **clique fora**: a lista fecha (o primeiro clique só fecha —
   é esperado). A página atrás **não** rola enquanto a lista está aberta.
6. Um **calendário** (data de qualquer etapa do projeto): abre, escolhe a data, fecha.

## Revista digital — prévia (entrega 2, 02/12/2026)

**Área:** `src/components/revista/`, `src/app/(app)/projeto-revista/[id]/page.tsx`,
`src/hooks/use-dados-da-revista.ts` e a rota de exemplo `src/app/dev/revista/`.

**Por que é manual:** o desenho das páginas e a impressão só existem no navegador. As regras
de montagem são testadas (`src/lib/revista/*.test.ts`), e a parte de CSS que já causou folha
em branco também (`src/components/revista/impressao.test.ts`); o resultado visual, não.

**História:** na primeira impressão, as 10 folhas saíram **em branco**: a regra de impressão
global da Linha do Tempo esconde tudo que não é `.printable-area`. No celular, o logo da
editora saía **cortado** na capa.

Passo a passo:

1. **Exemplo, sem login** (`npm run dev` → `/dev/revista`): 10 páginas, na ordem Capa,
   Panorama, Cronograma, Implantação, Avaliação docente, Resultados, Devolutiva 1,
   Diagnóstico, Recomendações e Conclusão.
2. **Impressão:** `Ctrl+P` nessa página → **exatamente 10 folhas A4**, nenhuma em branco,
   com cores e fotos.
3. **Celular** (`/dev/revista?vista=celular&estado=falta`): o logo da editora aparece
   **inteiro** na capa; as faltas aparecem em amarelo (foto da capa, Simulado 4 no gráfico
   e as 4 recomendações).
4. **Prévia real** (logado como administrador, `/projetos` → menu ⋯ de um projeto →
   **Revista**): a tela abre com "Rascunho", a lista do que falta e o botão Compartilhar
   **desligado**; cada item da lista leva à página dele; "Folha A4" e "Celular" alternam.
   "Ver Linha do Tempo" continua no menu, funcionando como antes.

## Revista digital — preenchimento (entrega 3, 02/12/2026)

**Área:** `src/components/revista/formulario-revista.tsx`, `src/hooks/use-rascunho-da-revista.ts`
e a regra `revistaRascunhos` no Firestore.

**Por que é manual:** gravar e reler depende do Firestore de verdade e do login. O que se
grava (só o que mudou) é testado em `src/lib/revista/rascunho.test.ts`; a ligação
formulário → revista foi conferida com o Chrome na rota `/dev/revista?editar=1`.

Passo a passo (logado como administrador, num projeto de teste → menu ⋯ → **Revista**):

1. **Sem a regra colada** no Firestore: a prévia abre normalmente e aparece o aviso
   "falta colar no Firestore a regra de revistaRascunhos"; o Salvar fica desligado.
2. **Com a regra:** "Preencher dados" abre o painel. Digite a manchete da capa: a revista
   muda na hora e aparece "Alterações não salvas". **Salvar** → "Salvo · data/hora por
   (seu nome)". Recarregue a página: o texto continua lá.
3. **Clique num item da lista do que falta:** o painel abre naquela página e o cursor vai
   para o campo certo (teste um texto, uma foto e o resultado de um simulado).
4. **Foto:** escolha uma imagem — ela só aparece na revista depois de marcar a
   **autorização de uso**. O **brasão não aparece** entre as fotos para escolher.
5. **Duas pessoas ao mesmo tempo** (duas abas): na aba A mude a manchete da capa; na aba B
   mude a conclusão; salve A e depois B. Recarregue: **as duas mudanças estão lá** (uma não
   apagou a outra).
6. **Percentual:** "66,29" aceita; "120" mostra "O percentual vai de 0 a 100." e o item
   continua faltando.
7. **Sair sem salvar:** com "Alterações não salvas", feche a aba ou recarregue: o navegador
   pergunta antes. **Descartar** volta ao que estava salvo.

## Agenda da equipe no Google (14/12/2026)

**Área:** `src/lib/agenda-google/`, `src/app/api/agenda/` e `src/components/agenda-google/`.

**Por que é manual:** depende do login e da agenda de verdade. As regras (o que criar, mudar,
apagar e deixar de fora) são testadas em `src/lib/agenda-google/*.test.ts`.

Passo a passo (logado como administrador, em `/calendario`):

1. **Ver o que mudaria** mostra as listas e não grava nada na agenda do Google.
2. **Atualizar agora** duas vezes seguidas: na segunda, 0 criados, 0 alterados, 0 apagados.
3. Mude a data de uma etapa num projeto de teste: em até 1 minuto o evento muda no Google,
   sem cópia na data antiga.
4. Um evento digitado à mão no Google aparece no cartão "Agenda da equipe" e continua igual
   depois de atualizar.

## Trava do deploy (painel da Vercel, fora do git)

Vercel → projeto gest-o-formadores → Settings → Build and Deployment → **Deployment Checks**:
tem de existir o check **CI** (GitHub), bloqueando o domínio, só em Production. A "Fumaça em
produção" não pode estar nessa lista.

## Calendário, "Todos os Projetos" (14/12/2026)

**Área:** `src/components/calendario/` e `src/app/(app)/calendario/page.tsx`. A montagem é testada em
`src/lib/calendario/visao-geral.test.ts`; o papel, não.

1. `npm run dev` → `/dev/calendario` → `Ctrl+P`: **2 folhas** deitadas, o quadro inteiro na primeira.
2. Logado, em `/calendario` → Todos os Projetos → **Imprimir**: sem menu lateral, sem folha em
   branco e sem corte à esquerda.
3. Voltar a um projeto: os botões **Imprimir Calendário** e **Imprimir Cronograma** continuam
   funcionando como antes.

## Menu lateral e Dashboard repaginados (14/12/2026)

**Área:** `src/components/layout/casca.tsx`, `src/components/dashboard/` e `src/app/globals.css`.
Visual não tem teste automático; a conferência é esta, em `npm run dev` → `/dev/dashboard`
(dados inventados, sem login).

1. **1440 px:** menu marinho à esquerda, item atual em amarelo, usuário no rodapé; 5 cartões numa
   fileira; "Atrasados" largo, com "Hoje" e "Próximos 7 dias" empilhados ao lado.
2. **820 px:** "Hoje" e "Próximos 7 dias" lado a lado **acima** de "Atrasados"; o prazo de cada
   item aparece inteiro, sem reticências.
3. **390 px:** menu em gaveta; cartões numa fileira que rola para o lado; abas
   "Atrasado · Hoje · 7 dias".
4. **Papel:** `/dev/calendario` → `Ctrl+P` dá 2 folhas e **não** mostra o menu lateral.
5. Logado: **Lembrete**, **Mês**, clicar num cartão de resumo (filtra ou abre o Acompanhamento),
   **Concluir** numa formação atrasada e **Meu Perfil/Sair** no rodapé do menu.

## Padrão visual em todas as telas (14/12/2026)

**Área:** `src/components/layout/`, `src/components/quadro/` e `src/components/ui/{card,table,dialog}.tsx`.
Para conferir as telas com login sem tocar no banco real, use o emulador do Firebase:

1. Ligue o emulador de login (porta 9099) e de banco (porta 8085) com o projeto `demo-gestao`.
2. `NEXT_PUBLIC_EMULADOR=1 npm run dev`. A variável só vale no modo de desenvolvimento.

O que olhar:

- **Toda tela:** título grande com uma frase embaixo e o botão principal amarelo à direita.
- **Sem login** (`/`, `/privacidade`, os três formulários): faixa marinho com a marca no topo.
- **/quadro:** 5 cartões, painel de busca, 4 colunas ("A realizar", "Acontecendo",
  "Falta concluir", "Concluída"); o menu "···" do card tem Editar, ficha, avaliação e Excluir;
  no celular, abas por coluna.
- **Relatórios impressos** (`/relatorio`, `/projeto-relatorio`, `/agenda-relatorio`): `Ctrl+P`
  sem menu lateral.
- **Celular (390 px):** em `/materiais`, todas as abas de tipo aparecem, sem ficar atrás dos
  cartões; em `/calendario`, os botões do topo descem de linha em vez de sair da tela
  (os dois estavam assim em 14/12/2026).

## Checklist: trava e cobrança por email (14/12/2026)

**Área:** `src/components/formacoes/`, `src/lib/cobranca/`, `src/app/api/cobranca-checklist/` e
`vercel.json`. As regras são testadas em `src/lib/cobranca/cobranca.test.ts`; o clique, o envio
e a tarefa agendada, não.

1. Numa formação de teste que já começou, com itens em aberto: "Marcar como concluída" fica
   desligado e diz quantos faltam, no detalhe; o card do Acompanhamento pede o checklist; o
   "Concluir" do Dashboard abre o detalhe.
2. Marque **"Não se aplica"** num item, salve uma observação nele e recarregue: continua
   dispensado e riscado.
3. Vercel → Settings → **Cron Jobs**: existe `/api/cobranca-checklist`, diário.
4. Em `vercel logs`, a linha `cobranca-checklist:` do dia traz `"falhas":0` e
   `"envioConfigurado":true`.
