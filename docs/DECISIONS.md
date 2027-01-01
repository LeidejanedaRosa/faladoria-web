# Decisões de Projeto

Registro de decisões de tooling, configuração e arquitetura com contexto, alternativas rejeitadas e raciocínio. Atualizar sempre que uma decisão relevante for tomada.

> Decisões sobre a stack de produto (React, Vite, TypeScript, etc.) estão documentadas no [README.md](../README.md) com o raciocínio de cada escolha.

---

## 2027-01-01 — Corrigir a classificação: resumo com botão, e a aba Tratar volta no caso resolvido

**Contexto**: última fatia da aba Tratar. `POST /api/complaints/update-curated-data` (só admin,
`docs/API.md` do backend, 7.1) corrige a classificação de um caso publicado, em qualquer situação
de `inReview` a `resolved`. O corpo é **o mesmo do `approve`**, com a classificação inteira; a
situação não muda, e o quadro público passa a mostrar o texto corrigido. Mandar a mesma
classificação responde `204` sem registrar nada. Um caso nunca publicado responde
`409 COMPLAINT_NOT_PUBLISHED`.

**Decisão** (as duas escolhas de produto são da Leidejane):

- **Um resumo com um botão**: a seção "Classificação" mostra título, classificação, local e cidade,
  e "Corrigir a classificação" abre o formulário ali mesmo. Corrigir é raro: a aba fica curta, e
  abrir o formulário é uma intenção clara. Ao abrir, o foco vai para o Título; "Cancelar" devolve
  o foco ao botão.
- **A aba Tratar volta no caso resolvido, para a equipe**: a admin vê a correção e as notas; a
  assistente, só as notas. Depois de encerrado ainda acontece coisa, e a API aceita nota em
  qualquer situação. O gestor continua sem a aba no caso resolvido. A seção do nome para o gestor
  fica de fora do caso resolvido, embora a API aceite.
- **O formulário começa preenchido**, ao contrário da publicação, que começa com os textos vazios
  para que nada do que a pessoa escreveu chegue ao quadro sem ser reescrito. Aqui o texto já foi
  reescrito uma vez.
- **Nada mudou, nada é enviado**: o formulário compara com o publicado e diz "Nada foi alterado".
  A API aceitaria, mas "Classificação corrigida" seria falso.
- **Um só formulário para publicar e corrigir**: `usePublishForm` virou `useCurationForm`
  (começa vazio ou preenchido), os campos viraram `CurationFields`, e cada formulário
  (`PublishForm`, `CorrectionForm`) só tem os seus botões. O "carregando as cidades" virou
  `ServedCitiesGate`, usado pelos dois.
- **Um select não guarda um valor que ainda não tem opção** (ver TROUBLESHOOTING, "O select mostra
  vazio, mas o formulário ainda guarda a opção que sumiu"): quando a lista de classificações ou de locais chega, o valor
  volta ao campo; se a lista não o tem mais, o campo fica vazio, e a pessoa escolhe de novo. O que
  a tela mostra é sempre o que seria enviado.

**Alternativas rejeitadas**:

- **Formulário sempre aberto**: um clique a menos, mas a aba fica longa e parece que o caso precisa
  de correção.
- **Só a admin, só a correção, no caso resolvido**: mais enxuto, mas a equipe perderia onde anotar
  algo num caso encerrado.
- **Um formulário de correção separado do de publicar**: duas cópias das mesmas regras (listas que
  mudam, escolhas que somem, recusas da API) para manter iguais.

---

## 2027-01-01 — Overrides para js-yaml, ws e minimatch: alertas novos em dependências de desenvolvimento

**Contexto**: o `pnpm audit --audit-level high` do CI passou a falhar em todo PR, sem mudança de
dependência: três alertas `high` foram publicados em 30 e 31/12. São eles: `js-yaml` 4.3.2 (DoS,
GHSA-2xrw-5p2q-h55j), que vem pelo commitlint e pelo ESLint, e `ws` 8.23.2 (dois DoS,
GHSA-8862-65x6-997w e GHSA-25qv-j4h4-x525), que vem pelo Lighthouse do `@lhci/cli`. Junto veio o
`minimatch` 11.0.13, moderado (GHSA-x3pc-7mcg-p4r2, alerta 25 do Dependabot). `pnpm audit --prod`
não acusa nada: nenhum deles chega ao site publicado.

**Decisão**: `pnpm.overrides` com faixa fechada, como os anteriores:
`js-yaml@>=4.0.0 <4.3.3` → `^4.3.3`, `ws@>=8.0.0 <8.23.4` → `^8.23.4`, e o override do `minimatch`,
que já existia, passou a `minimatch@>=7.0.0 <11.0.14` → `^11.0.14`.

**Alternativas rejeitadas**:

- Esperar o commitlint, o ESLint e o Lighthouse adotarem as versões corrigidas: o CI ficaria
  vermelho em todo PR até lá.
- Baixar o gate do audit para `critical`: esconderia os próximos alertas `high`.

**Raciocínio**: são correções de patch na mesma major, então o override não muda a API que os
pacotes esperam. Lint, tipos, Prettier, commitlint, os testes unitários e o build passaram com as
versões novas.

**Ficou de fora**: 5 alertas moderados que já existiam (`semver` pelo `eslint-plugin-react` e pelo
`eslint-plugin-unicorn`; `glob` 14 pelo plugin do Sentry, que só tem a correção completa na 15).
O gate do CI é `high`; eles ficam para uma branch própria.

---

## 2026-12-30 — Nota interna e liberar o nome: na aba Tratar, só para a equipe

**Contexto**: quarta fatia da aba Tratar. Uma rota de nota e duas de identidade (`docs/API.md`
do backend): `POST /api/complaints/notes` (`text` até 2.000; admin e assistente, em qualquer
situação, sem regra de responsável), `share-identity` (`consentConfirmed: true` obrigatório) e
`revoke-identity-sharing`. Só o nome é liberado, nunca o telefone. A linha do tempo já trazia dois
tipos de nota: `internalNote` (só a equipe lê) e `statusNote` (a observação de uma mudança de
situação, que **o gestor também lê**).

**Decisão** (as três escolhas de produto são da Leidejane):

- **As notas moram na aba Tratar**, abaixo da situação, com a mais nova em cima. Escrever e ler
  ficam juntos, perto de onde a equipe age no caso.
- **A nota que veio com uma mudança de situação aparece na lista com "o gestor também lê"**, em
  âmbar. Sem isso, a equipe leria as duas como iguais e poderia achar que o gestor não viu uma
  observação que ele viu.
- **O campo do formulário de situação mudou de nome**: "Nota interna (opcional)" virou "Observação
  para o gestor (opcional)". Com uma seção chamada "Notas internas" logo abaixo (que o gestor não
  lê), o nome antigo dizia o contrário do que acontece com o texto.
- **Liberar o nome: uma caixa de consentimento e o botão**, sem diálogo. A caixa é a confirmação,
  e é o que a API exige. O botão não fica desabilitado: sem a caixa marcada, ele mostra o erro na
  caixa e leva o foco até ela.
- **Desfazer não pede confirmação**: volta ao sigilo, que é o lado seguro.
- **O foco vai para a frase do estado** ("O gestor vê o nome…" / "A pessoa pediu sigilo…") quando
  o botão apertado dá lugar ao outro. Também num `409 IDENTITY_SHARING_CONFLICT`: a tela mostra o
  estado de agora, e o aviso explica que outra pessoa mudou.
- **A seção do nome só aparece quando a pessoa pediu sigilo** (`isAnonymous`). Sem sigilo, o gestor
  já vê o nome, e não há o que liberar.
- **O texto digitado durante o salvamento fica** (`isSameDraft`), como no formulário de situação.

**Alternativas rejeitadas**:

- **Notas numa aba própria**: mais uma aba para a equipe abrir, longe da ação que motivou a nota.
- **Diálogo para confirmar a liberação**: repetiria a caixa de consentimento, um passo a mais sem
  proteger mais.
- **Botão desabilitado até marcar a caixa**: quem usa leitor de tela encontra um botão que não faz
  nada e não diz por quê.

---

## 2026-12-30 — Mudar a situação: um formulário com opções, "Resolvida" pede confirmação

**Contexto**: terceira fatia da aba Tratar. Três rotas com o mesmo corpo (`docs/API.md` do
backend, 7.3): `start-progress`, `mark-unresolved` e `resolve`. `publicMessage` é obrigatória
(até 500) e **vai para o quadro público**; `internalNote` é opcional (até 2.000) e fica com a
equipe e o gestor. A admin e o gestor mudam qualquer caso publicado da sua alçada; a assistente,
só o caso que é dela (`403 COMPLAINT_NOT_ASSIGNED_TO_YOU`). Num caso sigiloso, o texto do gestor não
é publicado: o quadro mostra um texto padrão, e o detalhe dele avisa antes
(`publicMessageHandling: 'replacedByStandardText'`).

**Decisão** (as três escolhas de produto são da Leidejane):

- **O gestor ganha as abas Resumo e Tratar**, como a equipe. O formulário é o mesmo, e o Resumo
  continua só de leitura. Antes, a gaveta dele não tinha abas.
- **Um formulário com radios**, só com o que a API aceita a partir da situação atual, cada opção
  com o que significa. A tabela de transições foi copiada do backend (`NEXT_STATUSES`) só para não
  oferecer o que ele recusaria: quem decide continua sendo a API (`409`), então uma diferença
  entre as duas tabelas mostra uma opção a mais ou a menos, nunca grava uma transição errada.
- **Só "Resolvida" pede confirmação**: é a única que não tem volta. As outras vão direto.
- **O rótulo diz onde o texto vai** antes de a pessoa escrever: "Mensagem para o quadro público",
  com "não escreva o nome nem o telefone". No caso sigiloso do gestor: aviso âmbar, o rótulo vira
  "Mensagem sobre a mudança", e a dica mostra o texto padrão da situação escolhida.
- **O nome ou o telefone na mensagem** (`400 PUBLIC_MESSAGE_REVEALS_IDENTITY`) vira erro no
  próprio campo, com o texto da API, que diz para onde levar o detalhe. A confirmação fecha e o
  foco vai para o campo (ver TROUBLESHOOTING, "O diálogo devolve o foco").
- **A mutação mora em `ComplaintStatusChange`, não no formulário**: "Resolvida" tira o formulário
  da tela, e o resultado guardado nele iria junto (a lição do #140). O aviso de resultado recebe o
  foco; numa segunda mudança ele monta de novo (`key`), e o foco volta para ele.
- **Uma situação que sumiu não é enviada**: se outra pessoa mudou o caso, o radio escolhido some
  sem disparar `change`, e o formulário ainda guarda o valor. No envio, a escolha é conferida
  contra as opções atuais (a mesma regra do select do Responsável).
- **O que foi escrito fica depois de um `409`**: pode ainda ser o que a pessoa quer dizer.
- **Assistente sem o caso**: vê a situação e "Assuma o caso para poder mudar" (ninguém tem) ou
  "Só quem está com o caso muda a situação" (uma colega tem; o Responsável, logo acima, já diz a
  quem pedir).
- **Abriu em aberto → Moderação; abriu publicado → Mudar a situação**, decidido quando a gaveta
  abre. Depois de "Resolvida", o Responsável sai da aba (só importa com o caso em andamento) e fica
  o aviso do resultado.
- **`ActionOutcome`** saiu da Moderação para um componente da feature: os dois o usam.

**Alternativas rejeitadas**:

- **Mudar a situação no fim do Resumo do gestor**: menos cliques, mas mistura ler com agir numa
  página longa, e no celular o formulário fica longe.
- **Um botão por situação**, cada um abrindo o seu formulário: ações mais diretas, mas dois
  formulários quase iguais e mais estado para cuidar.
- **Confirmar toda mudança**: só "Resolvida" é irreversível; confirmar o resto atrasa sem proteger.

---

## 2026-12-30 — CLAUDE.md do projeto: só o que é deste repositório

**Contexto**: as instruções globais do Claude (`~/.claude/CLAUDE.md`, rules de frontend e de
testes) passaram a carregar a teoria genérica: Clean Code, SOLID, a11y, SEO, formato das
respostas. O `CLAUDE.md` deste repositório repetia tudo isso, dizia que a documentação era em
inglês (a de `docs/` sempre foi em português), não documentava os hooks e carregava em toda sessão
um checklist de landing de cerca de 80 linhas, mesmo no trabalho do painel.

**Decisão**:

- **Fica o que é deste repositório**: a estrutura das features, as convenções de nome, a estratégia
  de testes com o padrão de E2E, o papel de UX/UI e os 48px/16px no celular (mais rígido que os
  44px do global). A regra do projeto fica no projeto mesmo quando o global a repete, porque o
  `CLAUDE.md` do projeto vai junto com o `git clone` e o global não.
- **Sai a teoria genérica**: a lista dos princípios SOLID, "testar comportamento", a lista de
  tipos de commit (o commitlint já impõe) e o "In all responses, provide".
- **Idioma corrigido**: português na interface, em `docs/` e na descrição de PR; inglês no resto,
  igual ao faladoria-backend.
- **Seção Git Hooks nova**, igual à do backend: o que cada hook roda, nunca `--no-verify`, o
  template de PR.
- **Checklist da landing em `docs/LANDING-CHECKLIST.md`**, traduzido, com uma linha no
  `CLAUDE.md` apontando para ele.

**Alternativas rejeitadas**:

- **Manter o checklist no `CLAUDE.md`**: pesa em toda sessão do painel, que é o trabalho do MVP.
- **Apagar o checklist**: a parte de texto e CTA não existe em nenhuma rule global e se perderia.

---

## 2026-12-30 — Responsável pelo caso: assumir e passar, na aba Tratar

**Contexto**: segunda fatia da aba Tratar. `POST /api/complaints/claim` (admin e assistente)
entrega o caso a quem chama, se ninguém está com ele; `POST /api/complaints/reassign` (só a admin)
passa o caso a uma assistente que atende a cidade dele, e ela recebe uma notificação. Não há rota
para devolver um caso.

**Decisão**:

- **A aba Tratar aparece em todo caso em andamento** (`open`, `inReview`, `inProgress`,
  `unresolved`: `ONGOING_STATUSES`), não só em `open`. Ela começa pela seção Responsável; a
  Moderação continua embaixo, só em `open`. Em caso encerrado não há aba por enquanto (volta com
  "Corrigir classificação").
- **Assumir sem confirmação**, com o aviso embaixo do botão: "Depois de assumir, só a
  administração passa o caso para outra pessoa" (decisão da Leidejane: confirmar cada clique
  atrasa o trabalho do dia a dia).
- **A assistente não assume o caso de uma colega**: vê com quem ele está e "fale com a
  administração". A regra é do backend (`409 COMPLAINT_ALREADY_ASSIGNED`); a tela só não oferece.
- **"Passar para" lista o que a API aceita**: assistentes com conta não desativada que atendem a
  cidade do caso (a da moderação, senão a informada), comparada sem acento e sem maiúsculas,
  menos quem já está com ele. O filtro mora em Contas (`useCaseAssignees`), dona da lista. Sem
  ninguém: link para Equipe em nova aba ("nenhuma outra assistente" quando a única é a atual).
- **Select controlado** (`useState`), não react-hook-form: quem recebeu o caso sai da lista, e o
  campo não pode guardar um valor que não mostra (a lição do #140). A escolha volta a vazio depois
  de passar.
- **Foco**: assumir tira o botão da tela, então o foco vai para "O caso está com você"; passar
  mantém o botão, e o resultado é anunciado numa região `role=status`.
- **Conta desativada**: a admin lê que o caso está com uma conta desativada e deve passá-lo.

**Alternativas rejeitadas**:

- **Ações no Resumo, ao lado de "Responsável"**: ficariam perto da informação, mas o Resumo é só
  leitura e as próximas fatias (situação, nota interna) também vão para Tratar.
- **Confirmar o "Assumir"**: ver acima.

---

## 2026-12-30 — Moderação na gaveta: aba Tratar, texto público começa vazio

**Contexto**: primeira das 5 fatias da aba Tratar. Um caso `open` só chega ao gestor depois que a
equipe (admin ou assistente) o publica (`POST /api/complaints/approve`, com título, relato, cidade,
classificação e local) ou o recusa (`POST /api/complaints/reject`, com justificativa). No backend,
a recusa só grava uma entrada `statusChange` na linha do tempo: não sai WhatsApp, e o gestor e o
quadro público não veem casos recusados.

**Decisão**:

- **Aba "Tratar" só para a equipe e só em caso `open`** (depois ampliada para todo caso em
  andamento: ver "Responsável pelo caso", acima), decidida quando a gaveta abre. Ela não
  some depois da ação: mostra para onde o caso foi e recebe o foco, porque o botão apertado sumiu
  com os formulários. Se outra pessoa tratou o caso antes, diz em que situação ele está. A gaveta
  continua abrindo no Resumo, como os outros casos.
- **Título e relato começam vazios.** Copiar a mensagem da pessoa para o relato seria mais rápido,
  mas ela costuma ter nome, bairro e telefone, e o relato vai para o quadro público. A mensagem
  original fica acima dos campos, para ser reescrita.
- **A cidade vem preenchida** com a cidade atendida que a pessoa informou, comparada sem acento e
  sem maiúsculas (`servedCityOf`): o bot pode gravar "POCOS DE CALDAS", e o cadastro guarda "Poços
  de Caldas". O valor do select é `estado/cidade`, porque dois estados podem ter cidades com o
  mesmo nome.
- **As cidades vêm de `GET /api/public/service-areas`**, como pede o `docs/API.md`. A rota da admin
  (`/api/service-areas`) não serve à assistente.
- **Classificações e Locais ganharam `index.ts`** (`useCategories`, `useOccurrencePlaces`,
  `PLACE_TYPE_LABELS`), para Reclamações usar as listas sem entrar nas pastas deles.
  `useOccurrencePlaces` ganhou `enabled`: sem cidade escolhida não há o que pedir.
- **O resultado mora na aba, não nos formulários**: ela guarda as mutações e mostra o resultado
  pelo `isSuccess`. O caso recarregado tira os formulários da tela, e um resultado guardado neles
  se perderia (TROUBLESHOOTING, "O callback do `mutate()` não roda").
- **Todos os campos com `aria-required`**: o leitor de tela anuncia que são obrigatórios antes do
  envio (WCAG 3.3.2).
- **Só a recusa pede confirmação**: ela não tem volta. Uma publicação errada a admin corrige depois
  (fatia "Corrigir classificação").
- **Lista que mudou no meio**: os erros `400` de classificação, cidade ou local marcam o campo,
  levam o foco para ele e buscam a lista de novo. Os `409` aparecem acima do formulário, e o caso
  é buscado de novo em qualquer resposta.
- **Lista vazia**: a admin recebe o link para Configurações em nova aba, para não perder o que já
  digitou; a assistente, que não edita listas, recebe "Peça à administração para cadastrar".
- **`TextAreaField` em `shared/components/ui`**, o par do `TextField` para texto longo. A dica do
  `SelectField` aceita conteúdo com link ou botão (`ReactNode`).

**Alternativas rejeitadas**:

- **Relato preenchido com a mensagem da pessoa**: o risco de publicar um nome por descuido é maior
  que o ganho de tempo.
- **Abrir a gaveta direto em Tratar num caso em aberto**: o Resumo mostra o telefone e o aviso de
  nome não liberado, que vale ver antes de escrever (decisão da Leidejane).
- **Esconder a aba assim que a situação muda**: a aba aberta sumiria com o foco dentro dela.

---

## 2026-12-30 — As três listas de Configurações: hooks em comum e o que a resposta não apaga

**Contexto**: Cidades, Classificações e Locais repetiam linha a linha o embrulho das mutações e o
hook de remover/reativar. O CodeRabbit achou, no #138, defeitos que estavam nas três cópias: o
rascunho digitado durante o envio era apagado, e o foco caía no `<body>` em dois casos (lista vazia
depois de "Tentar de novo"; "Cancelar" depois de uma remoção recusada porque outra pessoa já tinha
removido).

**Decisão**:

- **`useListMutation` e `useListActions` em `shared/hooks`.** Cada feature passa a chave da lista,
  os códigos que a deixam velha e os textos do anúncio. Os `use*Actions` e `use*Mutations` das
  features viraram embrulhos de poucas linhas, e as páginas não mudaram. A linha e os formulários
  ficam em cada feature, porque os campos mudam; os formulários foram para `components/forms/`,
  como pede a tabela do CLAUDE.md.
- **A resposta não apaga o que foi digitado depois do envio** (`isSameDraft`). O formulário guarda
  o que enviou; na resposta, só limpa (adicionar) ou fecha (editar) se os campos ainda forem os
  mesmos. Se mudaram, fica o que a pessoa digitou, e a página só anuncia o salvamento.
- **O foco tem para onde ir em toda saída**: a lista vazia (`EmptyList`) recebe o foco do "Tentar
  de novo" como a lista com linhas; uma remoção recusada com código de lista velha devolve o foco
  ao título da lista, porque a recarga pode levar embora a linha que abriu o diálogo.

**Alternativas rejeitadas**:

- **Bloquear os campos durante o envio** (`<fieldset disabled>`): quem envia com Enter está com o
  foco no campo, e um campo desabilitado perde o foco para o `<body>`. Trocaria perda de rascunho
  por perda de foco.
- **Dar foco ao título quando o diálogo fecha e quem o abriu sumiu**, no `useModalDialog`: cobriria
  qualquer diálogo, mas passa a exigir a ref de reserva em cada uso. O caso real é só o da lista
  velha, que o hook das listas já conhece.
- **Reativações ao mesmo tempo, com erro por linha** (achado do CodeRabbit recusado): precisa de dois
  cliques em linhas diferentes numa fração de segundo, e o resultado é seguro: a que falhou continua
  em "Removidas", com o botão "Reativar".

---

## 2026-12-29 — Locais de atendimento: a cidade primeiro, no endereço

**Contexto**: a segunda lista de Configurações (F272). Um local pertence a uma cidade atendida, o
nome só é único dentro dela, e a cidade não muda depois de criado. A Moderação vai pedir o local da
cidade do caso (`INVALID_OCCURRENCE_PLACE` se for de outra). Contrato: `docs/API.md`, seção 10.

**Decisão**:

```
/dashboard/locais?estado=MG&cidade=Varginha[&situacao=removidas]

[Cidade ▾ Varginha (MG)]         ← só as cidades atendidas, em ordem de nome
Adicionar local em Varginha (MG)   nome · tipo · bairro (opcional)
Locais de Varginha (MG)            [Ativos (n)] [Removidos (n)]
```

- **A cidade vem antes de tudo e fica no endereço.** Adicionar e listar valem para a cidade
  escolhida, e um link ou uma recarga abre a mesma. Sem cidade no endereço, ou com uma que deixou
  de ser atendida, abre a primeira por nome: a página nunca começa vazia, e o título diz qual é.
- **Trocar a cidade monta a parte de baixo de novo** (`key` com a cidade): um rascunho, um anúncio
  ou uma linha em edição de uma cidade não aparece na outra, e o cadastro vai para a cidade que
  está na tela.
- **O tipo começa vazio ("Escolha o tipo")**, e é obrigatório. Um padrão como "UBS" seria salvo
  sem ninguém escolher, e o erro passaria em silêncio.
- **"Locais de atendimento"**, e não "de ocorrência", para quem lê: "ocorrência" lembra boletim
  policial. No código fica `occurrence-places`, o nome do domínio na API.
- **Editar mexe em nome, tipo e bairro, nunca na cidade**, e a linha avisa: "remova e crie de novo
  na certa", que é o caminho do contrato.
- **O `StatusFilter` guarda o resto do endereço** (`searchWithStatus`): antes, "Removidos" trocava
  a busca inteira e perderia a cidade.
- **O cadastro manda só `city` e `state` da cidade**, não o registro inteiro da cidade atendida
  (`id`, `addedAt`). O backend ignora campos a mais hoje; mandar só o contrato não depende disso.

**Alternativas rejeitadas**:

- **Uma lista só, de todas as cidades, com filtro**: o nome repetido entre cidades confundiria, e
  o formulário de adicionar precisaria de um campo de cidade a mais em cada cadastro.
- **A cidade dentro do formulário de adicionar**: a lista embaixo seria de qual cidade?
- **Destacar os locais que a migração criou com o tipo "Outro"**: a linha já diz "Outro"; um aviso
  a mais é regra de interface sem pedido.
- **Extrair agora o "catálogo" comum** às três listas: entra no próximo PR, só de `refactor`
  (BACKLOG), para este não misturar feature com reorganização.

---

## 2026-12-29 — Classificações: Configurações antes da Moderação

**Contexto**: publicar uma reclamação (`POST /api/complaints/approve`) exige um `categoryId` e um
`occurrencePlaceId` das listas da admin: os dois são obrigatórios no backend. Num banco novo de
produção as listas nascem vazias, e o painel não tinha como cadastrá-las. A Moderação, primeira
fatia da aba Tratar, não publicaria nada no primeiro dia.

**Decisão**:

- **Configurações sobe na fila, antes da Moderação**, em dois PRs: Classificações
  (`/dashboard/classificacoes`) e depois Locais de atendimento. Cada página é uma feature
  (`complaint-categories`, depois `occurrence-places`): uma feature por domínio da API.
- **O mesmo desenho da página de Cidades**: adicionar em cima, lista embaixo com Ativas/Removidas no
  endereço (`?situacao=removidas`), renomear na própria linha, remover com confirmação. Só a admin vê
  a página e o item no menu, no grupo "Configurações".
- **Renomear avisa que muda todos os casos**: o quadro público e o painel mostram o nome atual da
  lista, inclusive nos casos já publicados (contrato, seção 5). Remover não apaga nada: os casos
  antigos continuam com o nome.
- **Nome repetido aparece no campo**, com o texto "sem contar maiúsculas e acentos", a mesma regra da
  API. A validação local (sem espaços nas bordas, até 100 caracteres) espelha o schema do backend.
- **`StatusFilter`, `listStatus` e `formatDay` foram para `shared/`**: agora duas features usam.

**Alternativas rejeitadas**:

- **Moderação primeiro, com aviso de lista vazia**: a `main` teria uma função que não funciona
  sozinha até a próxima fatia.
- **Uma página "Configurações" com abas para as duas listas**: os locais dependem de uma cidade
  escolhida antes, e as duas listas juntas deixariam a página longa no celular.
- **Generalizar agora um "catálogo" (hooks e linha) para Cidades e Classificações**: com dois
  exemplos, a forma comum ainda é palpite. Fica para quando Locais existir, com três (BACKLOG).

---

## 2026-12-29 — Anexos na aba Conversa: link pedido no clique, só https

**Contexto**: a pessoa manda fotos, áudios, vídeos e documentos pelo WhatsApp. A Conversa só dizia
"Enviou um anexo". O backend (F20) passou a mandar `attachment: {id, mediaType}` na linha do tempo e
abriu `POST /api/complaints/attachments/access`, que devolve um link assinado de 5 minutos e registra
cada pedido no histórico de ações. Até a conta do R2 existir (F306), a rota responde 503
`ATTACHMENTS_UNAVAILABLE`.

**Decisão**:

```
anexo na conversa     clique                     resultado
imagem                POST /attachments/access   <img> na bolha + botão "Abrir em tamanho real"
áudio / vídeo         POST /attachments/access   <audio>/<video controls> na bolha
documento             POST /attachments/access   download (o storage manda Content-Disposition)
sem `attachment`      nenhum                     "Enviou um anexo que não pode ser aberto aqui."
```

- **O link é pedido só no clique, como mutação** (`useOpenAttachment`), nunca ao abrir a conversa:
  cada pedido vira registro de ação, e um link guardado em cache venceria em 5 minutos.
- **O arquivo vai direto no `src`/`href`, sem `fetch`**: o navegador baixa do storage sem precisar de
  CORS, e o painel não segura o arquivo na memória.
- **Só link `https:` entra na página** (`isSafeLink`). Uma resposta quebrada ou adulterada com
  `javascript:` ou `data:` viraria XSS ao entrar num `href` (OWASP A03); ela mostra o erro genérico.
- **Link vencido**: se a mídia falha ao carregar (`onError`), o botão volta com "O link do anexo
  venceu. Abra de novo."
- **Foco**: o botão some ao abrir, então o foco vai para o controle novo (o player ou o link de
  tamanho real). Sem isso, ele cairia no topo da página.
- **Sem legenda em áudio e vídeo**: a regra `jsx-a11y/media-has-caption` está desligada só nessas
  duas linhas. A gravação é da própria pessoa, pelo WhatsApp, e não existe legenda para oferecer.
- **"Abrir em tamanho real" pede um link novo a cada clique** (achado do CodeRabbit). Um link guardado
  venceria em 5 minutos, e a aba nova abriria um erro do storage sem jeito de pedir outro. A aba
  abre vazia no próprio clique, porque uma aba aberta depois da resposta é bloqueada como pop-up.
  Antes de receber o endereço, ela perde o `opener`: sem isso, a página do storage poderia mandar o
  painel para outro endereço (_reverse tabnabbing_). Link que não é `https` ou erro da API fecham a
  aba; pop-up bloqueado mostra o erro genérico, sem pedir o link.
- **Foco só se ele ainda estiver no anexo**: a pessoa pode ir para a resposta enquanto o link vem, e
  o foco não é puxado de volta. Quando o arquivo vence e some, o foco volta para o botão.
- **Botão de tamanho real com 44px de altura no celular** (alvo de toque, WCAG 2.2).

**Alternativas rejeitadas**:

- **Pedir os links ao abrir a conversa**: registraria acessos que ninguém fez e venceria antes do
  clique.
- **Tirar o tamanho real** (o zoom do navegador amplia): perderia o detalhe de uma foto de receita
  ou de documento.
- **Baixar com `fetch` e mostrar por `blob:`**: exigiria CORS no storage e seguraria vídeos inteiros
  na memória.
- **Transcrever o áudio** (legenda automática): seria um projeto do backend, fora do MVP.

**Pendência**: quando o Nginx do Coolify ganhar uma CSP, ela precisa liberar o domínio do R2 em
`img-src` e `media-src` (BACKLOG).

---

## 2026-12-29 — Números das pastas com o filtro inteiro (F314)

**Contexto**: os filtros das reclamações (entrada abaixo) escondiam os números das pastas quando
havia um responsável escolhido, porque o `/api/complaints/counts` só filtrava por lugar. O backend
passou a aceitar no `/counts` os mesmos `assignment` e `assignedTo` da lista (F314).

**Decisão**:

```
chamada do /counts                       filtro                   usada em
cartões "O que precisa de você"          nenhum                   caixa de entrada de quem entrou
pasta "Reclamações" do topo              nenhum                   total em aberto
abas da lista                            o mesmo da lista         cada número bate com a lista
```

- **As abas pedem o `/counts` com o filtro inteiro da lista** (`useComplaintListFilter`): estado,
  cidade e responsável. O aviso "os números não aparecem" saiu.
- **Os cartões e a pasta do topo continuam sem filtro.** Com um responsável, o backend conta
  `assignedToMe` e `unassigned` como interseção (0 para outra pessoa): esses números só servem para
  as abas filtradas, não para a caixa de entrada de quem entrou.
- **O campo Responsável espera desabilitado, dizendo "Carregando…", enquanto a equipe carrega.**
  Antes da lista chegar, uma pessoa vinda do endereço ainda não tem opção, e o campo mostraria
  "Todos" sobre uma lista já filtrada por ela.
- **O merge do web espera o F314 na `main` do backend.** Antes dele, o `/counts` ignora o
  responsável e os números das abas contariam todos os casos.

**Alternativas rejeitadas**:

- **Campo desabilitado mostrando "Todos"**: impede a troca, mas continua dizendo algo falso.
- **Uma chamada só do `/counts` para cartões e abas**: com filtro, os cartões mostrariam a
  interseção, não a caixa de entrada.

---

## 2026-12-29 — Filtros das reclamações: lugar e responsável, no endereço

**Contexto**: a lista de reclamações da página inicial do painel mostrava todos os casos de cada
pasta. A admin precisa ver só um estado, uma cidade ou os casos de uma pessoa. A API já filtra por
lugar (`state`/`city`, F269) e por responsável (`assignment=mine|unassigned`, `assignedTo`). O
`/api/complaints/counts` filtra só por lugar, e não há busca por texto.

**Decisão**:

```
endereço                      lista (GET /api/complaints)         números das pastas (/counts)
?estado=MG                    state=MG                            state=MG
?estado=MG&cidade=Varginha    state=MG&city=Varginha              state=MG&city=Varginha
?responsavel=comigo           assignment=mine                     escondidos + aviso
?responsavel=sem-responsavel  assignment=unassigned               escondidos + aviso
?responsavel=usr_lu           assignedTo=usr_lu                   escondidos + aviso
```

- **No endereço**, como as contas e a pasta aberta (`?situacao=`): o filtro sobrevive ao recarregar
  e vai junto num link. As trocas usam `replace`, para o Voltar não passar por cada escolha.
- **Valor do endereço que não existe nas opções é ignorado** (`validFilters`): estado sem cidade
  atendida, cidade de outro estado, pessoa que não está na lista. Enquanto as opções carregam, o
  valor fica, para o recarregar não apagar o filtro. Se a lista de opções falha, ela conta como
  vazia: o valor que não dá para confirmar é ignorado, e os campos não mostram "Todos" sobre uma
  lista ainda filtrada. O endereço guarda o valor para a próxima visita.
- **Cada filtro é uma entrada própria no cache** (o objeto entra na chave da query): voltar a um
  filtro já visto mostra a lista na hora.
- **Os números das pastas seguem só o lugar.** Com um responsável escolhido, o `/counts` contaria
  todos os casos, e o número da pasta mentiria sobre a lista ao lado. Os números somem e um aviso
  explica o porquê, até o backend aceitar o responsável. _Substituído pela entrada "Números das
  pastas com o filtro inteiro", acima._
- **Quem vê cada campo**: a admin escolhe entre as cidades atendidas e a equipe (admins e
  assistentes, contas desativadas marcadas). A assistente e o gestor escolhem entre as próprias
  cidades; o gestor não tem o campo Responsável. Estado só aparece com mais de um estado, e Cidade
  com mais de uma cidade.
- **No celular, os campos ficam atrás de um botão "Filtrar (n)"** (`aria-expanded`), para a lista
  não começar meia tela abaixo. No desktop, uma linha só, sem o botão.
- **Sem busca por texto no navegador**: filtrar a página carregada esconderia os casos das
  próximas páginas e diria "nenhum caso" quando há. Pedida ao backend.

**Alternativas rejeitadas**:

- **Filtros no estado do componente**: somem ao recarregar e não vão num link.
- **Mostrar os números sem o responsável**: o número da pasta e a lista discordariam.
- **Pedir as contas e as cidades para todo papel**: só a admin pode ler `/api/users` e
  `/api/service-areas`; os outros usam as cidades da própria sessão (`enabled: false`).

---

## 2026-12-28 — jsdom 31 e espaços reais nos nomes acessíveis

**Contexto**: o `pnpm audit --audit-level high` do CI passou a falhar com duas falhas novas, ambas em
dependências só de desenvolvimento: `parse5` 7 (vindo do jsdom 25) e `es-toolkit` 1.52 (vindo do
commitlint). O check "Dependências e segredos" é obrigatório no ruleset, então travou todo PR.

**Decisão**:

- **`es-toolkit`**: só o lockfile foi atualizado (`pnpm update es-toolkit --depth Infinity`). O
  commitlint aceita `^1.46.0`, e a 1.54 já corrige a falha.
- **`parse5`**: o jsdom subiu de 25 para 31, que usa o `parse5` 8.1.1.
- **Espaços reais entre os pedaços de cada nome acessível** (abas de status, pastas do painel,
  filtro de cidades e opção indisponível do Combobox). O espaço entra como irmão do elemento
  (`<>{' '}<span>…</span></>`), não dentro dele: o cálculo do nome apara as bordas do texto de
  cada filho, então um espaço dentro do `span` some.

```
                         span é...                     nome
navegador real           bloco (item de um flex)       "Em aberto 2 casos"
jsdom 25 (sem CSS)       bloco (padrão errado)         "Em aberto 2 casos"  ← acertava por sorte
jsdom 31 (sem CSS)       inline (padrão correto)       "Em aberto2casos"
com o espaço no HTML     qualquer um                   "Em aberto 2 casos"
```

Os espaços não mudam a tela: espaço solto entre itens de um flex não é desenhado (prints de antes
e depois idênticos). O E2E das pastas passou a conferir o nome acessível, não o texto.

**Alternativas rejeitadas**:

- **Ignorar o alerta do `parse5` por um tempo** (`auditConfig.ignoreGhsas`): libera o CI, mas esconde
  um alerta e só adia o upgrade.
- **Forçar o `parse5` 8 no jsdom 25** por `overrides`: o `parse5` 8 é só ESM, e o jsdom 25 não foi
  feito para ele.
- **Mudar o esperado dos testes para `Em aberto2casos`**: o teste passaria a afirmar algo que nenhum
  navegador anuncia.

**Raciocínio**: o nome que o leitor de tela anuncia não deve depender de uma classe do Tailwind. Foi
assim que nasceu o "ConversaNova" (TROUBLESHOOTING): lá o botão não era `flex`.

---

## 2026-12-21 — A aba Conversa: quando o caso vira lido, e o que fica guardado no envio

**Contexto**: a gaveta da reclamação ganhou a barra de abas (Resumo, Conversa) e, com ela, as duas
ações que o backend já tinha prontas: marcar como lido (`POST /api/complaints/read`) e responder pelo
WhatsApp (`POST /api/complaints/messages`), as duas com o `seenUntil` do detalhe devolvido sem
alterar (F291, F298).

**Decisão**:

```
equipe, caso não lido ──► a gaveta abre na Conversa ──► marca como lido
equipe, caso lido     ──► abre no Resumo            ──► nada a marcar
gestor (sem Conversa) ──► marca ao abrir a gaveta
```

- **A novidade da equipe é sempre uma mensagem**, e mensagem só aparece na Conversa. Marcar ao
  abrir o Resumo diria "lido" sem a pessoa ter visto. Abrir direto na Conversa poupa o clique.
- **Marcar como lido falha em silêncio**: o caso só continua em negrito e a próxima visita tenta de
  novo. Um alerta por uma ação que a pessoa não pediu assustaria sem ajudar.
- **Depois de marcar ou enviar**, tudo sob `['complaints']` é lido de novo: lista (negrito),
  contadores, detalhe e o selo "Nova". O envio recarrega também quando dá erro, porque um `409` pode
  ter disparado um convite, e a tela precisa mostrar a conversa como ela está.
- **O rascunho mora na conversa, não na caixa de resposta.** Depois de um `409`, a tela recarrega e
  troca a caixa pelo aviso de janela fechada; quando a pessoa responder e a caixa voltar, o texto
  ainda está lá (enquanto a gaveta estiver aberta).
- **No `409`, a frase vem da API** ("Sua mensagem não foi enviada." + `message`): só ela sabe se o
  convite saiu agora, se já havia um ou se não está configurado.
- **A conversa abre rolada até o fim**, como todo chat. As abas escondidas continuam montadas, então
  o `Tabs` ganhou `onSelect` para a conversa saber quando ficou visível; `defaultTabId` e `badge`
  também entraram no componente compartilhado.

**Alternativas rejeitadas**:

- _React Hook Form + Zod na resposta_: é um campo só, com uma regra só (não pode ficar em branco). O
  formulário inteiro seria complexidade sem retorno; os formulários da aba Tratar seguem o padrão.
- _Enviar um texto qualquer para disparar o convite_: prenderia a tela a um detalhe interno da API.
  O backend criou `POST /api/complaints/invite` (#232 do backend, seção 7.8 do `docs/API.md`).

**O convite** (2026-12-28): "Enviar convite" aparece com a janela fechada e sem convite pendente, e
manda o `seenUntil`. Depois de qualquer resposta, o detalhe é lido de novo e o botão some (vira o
aviso "Convite enviado…" ou volta o campo, num `409 INVITE_NOT_NEEDED`); por isso o foco vai para a
área de resposta, que fica. Com `204`, o aviso amarelo já diz tudo na tela, e o "Convite enviado
pelo WhatsApp." vai só para o leitor de tela (`StatusMessage` ganhou `isScreenReaderOnly`); o `202`
continua visível, porque tem a mais o "não envie de novo".

**O que sobrevive a uma releitura** (2026-12-28, achados do CodeRabbit no #132):

- _O foco_: o envio tem o mesmo risco do convite. Um `409 CITIZEN_WINDOW_CLOSED` relê o caso, a
  janela aparece fechada e o formulário vira o aviso, levando o botão que tinha o foco. O resgate
  saiu do `useInviteFlow` para o `useFocusRescue`, que os dois usam: guarda o controle apertado,
  espera a requisição e, se o redesenho o tirou da página, leva o foco para a área de resposta.
  Digitar também conta: cada tecla redesenha e compara o prazo, então o campo pode dar lugar ao aviso
  enquanto a pessoa escreve.
- _O caso na gaveta_: o erro só toma a gaveta quando não há caso nenhum. No TanStack, o `isError`
  liga também quando só a releitura falha e o caso continua no cache. Trocar tudo pelo erro
  apagaria a resposta sendo escrita. O "sem acesso" (403/404) continua escondendo o caso.

---

## 2026-12-21 — A sessão que muda em outra aba limpa o painel desta

**Contexto**: as abas do navegador dividem o cookie da sessão, mas cada uma tem o seu cache. Entrar
limpa só o cache da aba em que a pessoa entrou (entrada de 2026-12-18). Com a gaveta da reclamação, a
aba antiga podia mostrar telefone e nome a quem não tem acesso a eles (achado do CodeRabbit no #130).
E ela só relia a sessão depois de 5 minutos.

**Decisão**:

```
volta para a aba → relê a sessão → mesma pessoa, papel e cidades?
                                     sim → nada muda
                                     não → apaga o cache → monta o painel do zero
```

- **`useSession` relê a sessão sempre que a aba volta a aparecer**
  (`refetchOnWindowFocus: 'always'`). Custa uma requisição pequena por volta; o limite da API é de
  100 por minuto.
- **O cache é apagado antes de a sessão nova chegar à tela**, dentro da própria leitura. Num efeito,
  haveria um render com a sessão nova e os dados antigos.
- **`accessKey` define o que conta como mudança**: pessoa, papel e cidades. O nome não conta.
- **O painel é remontado** (`key` no `PanelLayout`): nem um formulário preenchido passa de uma pessoa
  para outra.
- **Uma releitura que falha não derruba o painel.** Antes, o aviso de erro tomava a tela inteira. Com
  uma leitura a cada volta, uma queda rápida de rede apagaria o que a pessoa estava escrevendo. A API
  continua conferindo cada chamada.

**Limite conhecido**: duas janelas lado a lado. A aba que continua visível não recebe o aviso de
"voltou a aparecer" e só relê a sessão quando uma chamada responde 401 ou a tela é remontada.

**Alternativas rejeitadas**:

- **Pôr a pessoa na chave de cada consulta**: depende de ninguém esquecer na próxima, e não limpa os
  formulários.
- **`BroadcastChannel` entre as abas**: avisaria na hora, inclusive lado a lado, mas não cobre o que
  muda no servidor (papel, cidades). Fica como opção se o caso das duas janelas aparecer.

---

## 2026-12-21 — Gaveta da reclamação: endereço próprio e Resumo

**Contexto**: segunda fatia de Reclamações. Clicar num caso da lista abre o caso numa gaveta, no
desenho do protótipo aprovado em 2026-11-12. O contrato é o `GET /api/complaints/:id` (`docs/API.md`
do backend, 6.2).

**Decisão**:

```
/dashboard?situacao=em-analise                       lista
/dashboard/reclamacoes/:id?situacao=em-analise       a mesma lista, com a gaveta por cima
```

- **A gaveta é rota filha da página inicial**: recarregar, Voltar e o link compartilhado funcionam, e
  fechar devolve à mesma pasta. A regra de fechar é a das contas, agora em
  `shared/hooks/useCloseToList`.
- **A linha inteira abre o caso**, com um link só (o título, esticado por `after:absolute`). Leitor de
  tela e teclado encontram um link por caso.
- **Resumo da equipe**: a mensagem original, telefone, cidade informada, responsável e "O que o
  gestor vê". **Resumo do gestor**: o texto publicado e o que a equipe enviou, do mais novo ao mais
  antigo.
- **O telefone aparece para a equipe mesmo com `isAnonymous`**. Na API, o campo só diz que a pessoa
  não autorizou informar o **nome ao gestor**. Um aviso lembra a equipe de não citar o nome.
- **Caso sem classificação** se chama "Reclamação de Maria". O protótipo usava a mensagem inteira no
  título, e ela já está logo abaixo.
- **O título da aba do navegador é genérico** ("Reclamação"): o histórico do navegador não guarda o
  nome de ninguém.
- **404 e 403 não oferecem "Tentar de novo"**: a resposta seria a mesma.
- **O selo do gestor é "Novidade"** (F274): para ele, `isUnread` é uma atualização do caso, não uma
  mensagem.

**Abrir ainda não marca como lido**. O Resumo não mostra as mensagens novas da pessoa. Como o "lido"
vale para a equipe toda, marcar aqui esconderia uma mensagem que ninguém viu. Entra com a aba
Conversa, devolvendo o `seenUntil` do detalhe (F291).

**Alternativas rejeitadas**:

- **Uma barra com uma aba só**: não leva a lugar nenhum. As abas entram com a Conversa.
- **`complaints` lendo a pessoa com `usePanelUser`**: criaria o ciclo `panel` ↔ `complaints`. A
  gaveta lê o mesmo contexto da rota com um tipo próprio (`ComplaintViewer`).

---

## 2026-12-21 — Colunas de Equipe e Gestores: nenhuma largura depende do conteúdo

**Contexto**: no desktop, os títulos das colunas ficavam deslocados dos valores, e o desvio crescia
da esquerda para a direita (medido a 1440px): Papel 22px, Cidades 36px, Situação 59px, Casos em
andamento 79px. Duas causas somadas:

```
cabeçalho  [ nome ][ papel ][ cidades ][ situação ][ casos ][auto = 0]
linha      [ nome ][ papel ][ cidades ][ situação ][ casos ][auto = botão Editar]
```

- O cabeçalho e cada linha são grids separados. A última coluna era `auto`: zero no cabeçalho, a
  largura do botão nas linhas. O espaço que sobrava para as outras colunas era diferente.
- O `<dl>` da linha é um `subgrid` sem `gap` próprio no desktop: herdava o `gap-2` do celular, menor
  que o `gap-4` da linha, e isso também desloca as colunas internas.

**Decisão**: a última coluna tem largura fixa (`5rem`) e o `<dl>` usa `lg:gap-4`, o mesmo da linha. O
E2E da Equipe mede as duas bordas de cada título contra o valor.

**Alternativa rejeitada**: um grid só, com as linhas em `subgrid`. Resolveria sem largura fixa, mas o
cabeçalho teria de entrar na mesma lista das contas, e ele é só visual (`aria-hidden`).

---

## 2026-12-21 — Página seguinte que falha não apaga a lista (`LoadMore`)

**Contexto**: no TanStack Query, uma falha em `fetchNextPage` liga o `isError` da consulta inteira,
mesmo com páginas já carregadas. O histórico de ações trocava tudo pelo erro: as ações sumiam e o
foco do teclado se perdia. A lista de reclamações tinha o mesmo defeito, corrigido no #123.

```
1ª página falha         → erro no lugar da lista, com "Tentar de novo"   (LoadError)
página seguinte falha   → lista na tela + aviso acima do botão           (LoadMore)
```

**Decisão**: com dois usos, o botão com aviso virou `LoadMore`, em `shared/components/ui`. O mesmo
botão carrega e tenta de novo: ele não sai da tela, então o foco fica nele. Quem usa a lista separa
os casos com `isFetchNextPageError`.

**Alternativa rejeitada**: `LoadError` no lugar do botão. Trocar o botão que tem o foco por outro
exigiria mover o foco à mão.

---

## 2026-12-18 — O filtro do Sentry olha o frame que lançou o erro

**Contexto**: o `beforeSend` descarta erros de extensões do navegador e de scripts de terceiros. Ele
olhava qualquer frame do primeiro valor, e errava em dois casos, achados pelo CodeRabbit no
PR #65 do `react-vite-template`:

```
caso                                         antes         agora
callback do app, chamado pelo GTM, falha     descartado    chega ao Sentry
erro do app causado por um erro externo      descartado    chega ao Sentry
erro externo causado por um erro do app      enviado       descartado
```

**Decisão**: vale o último frame com arquivo do último valor. O Sentry ordena `exception.values` da
causa para o erro lançado, e os `frames` de quem chamou para quem lançou
([Chained Exceptions e Stack Trace Interface](https://develop.sentry.dev/sdk/telemetry/errors/)).
É a mesma regra do template, e cada caso acima tem teste.

**Alternativa rejeitada**: juntar os frames de todos os valores. Descartaria o erro do app com causa
externa.

---

## 2026-12-18 — Reclamações no painel: a lista por situação, em abas de pasta

**Contexto**: o backend entregou a lista, os números e os filtros de reclamações (F269–F275, ver
`docs/API.md` dele, 6.1 e 6.3). A primeira fatia do web é a lista, no desenho do protótipo
aprovado em 2026-11-05: abas em forma de pasta, uma por situação, e a lista da aba aberta.

**Decisão**:

```
/dashboard
├ Olá, Ana · papel · cidades
├ O que precisa de você        ← só a equipe; 2×2 no celular, 4 lado a lado no desktop
└ Reclamações por situação
   [Em aberto 2][Em análise 3][Em andamento 5][Concluídas 13][Encerradas 1]   ← ?situacao=
   Reclamação · Cidade · Responsável (gestor: Enviada por) · Recebida         ← cartão no celular
   [Carregar mais]                                                           ← cursor da API
```

- **Cinco pastas por grupo de situação** (`data/statusGroups.ts`): Concluídas junta resolvida e
  sem solução; Encerradas junta recusada e fora da área. O gestor vê só as três publicadas.
- **As abas substituem os cartões "Reclamações por status"**: os mesmos números estariam duas
  vezes na tela. Os totais vêm de `/api/complaints/counts`, somados por grupo, sem requisição nova.
- **A aba fica no endereço** (`?situacao=concluidas`): recarregar e mandar o link abrem a mesma
  pasta. Trocar de aba substitui a entrada do histórico, para o Voltar sair da lista em vez de
  percorrer as abas.
- **O número faz parte do nome da aba** ("Em aberto 2 casos", com " casos" só para leitor de
  tela). Quem usa comando de voz fala o que vê, e o nome tem de conter o texto visível (WCAG
  2.5.3). O `aria-label` "Em aberto: 2 casos" foi barrado pelo axe (`label-content-name-mismatch`).
- **Cada item**: título da curadoria ou, antes dela, as palavras da pessoa entre aspas; cidade
  da curadoria, a informada ou "Não informada"; responsável "Você", o nome do colega ou "Ninguém
  ainda". A equipe vê o contato e o aviso "Nome não vai ao gestor"; o gestor não vê contato e lê
  "Enviada por: Equipe Faladoria". O selo de situação só aparece nas pastas com mais de uma.
- **Lista por cursor** (`useInfiniteQuery`), uma entrada de cache por pasta: voltar a uma aba
  mostra o que já veio.
- **Barra de abas no celular**: rola sozinha até a aba aberta, mexendo só no `scrollLeft` da
  barra. Mede de novo quando os totais chegam, porque eles alargam as abas.
- **O gestor não monta os cartões de ação**: antes, o esqueleto de 4 cartões aparecia e sumia
  (salto de layout). Os números só são pedidos para quem tem cidade; o primeiro rascunho os pedia
  sempre, e o teste "não pede zeros" pegou.
- **Se os totais falham para o gestor**, o aviso com "Tentar de novo" fica acima da pasta e a lista
  continua. Na equipe, quem avisa é o bloco dos cartões de ação, para não haver dois avisos.
- **Se "Carregar mais" falha**, as reclamações já carregadas ficam, com o aviso acima do botão. O
  mesmo botão carrega e tenta de novo: ele não sai da tela, então o foco não se perde.
- **Foco do teclado**: o painel da aba recebe foco (as reclamações são só texto, e o Tab o pulava),
  e "Carregar mais" leva à primeira reclamação nova. Essa regra era do histórico de ações; com
  dois usos, virou `shared/hooks/useLoadMoreFocus`.
- **`ComplaintFile` recebe a pessoa e os totais por props**: `complaints` não importa o `panel`, e
  o `panel` usa `complaints` pelo `index.ts`. Assim não há ciclo entre as duas features.

**Alternativas rejeitadas**:

- Manter os cartões por status acima das abas: números repetidos, e a lista ficaria abaixo da
  dobra no celular.
- Bolinha de "não lidas" em cada aba: a API dá o total de não lidas, não por situação.
- `scrollIntoView` na aba: rolaria a página inteira até as abas ao abrir a tela.
- `complaints` lendo a pessoa com `usePanelUser`: criaria o ciclo `panel` ↔ `complaints`.

**Próximas fatias**: ver BACKLOG ("Reclamações").

---

## 2026-12-18 — Todo login limpa o cache da pessoa anterior

**Contexto**: o cache do TanStack Query não sabe de quem é cada resposta. O botão "Sair" já limpava
tudo, mas uma sessão que expira sozinha não passa por ele:

```
Sair              → cache limpo                                  → outra pessoa entra ✅
Sessão expirada   → login, com o cache da pessoa anterior        → outra pessoa entra ⚠️
                    ainda na memória da aba                        e vê os dados por um instante
```

**Decisão**: `renewSession` (`features/auth/utils`) apaga todas as consultas, menos a da sessão, e
relê a sessão. É usada nos dois lugares que fazem login: `useSignIn` e `useChangePassword` (que
entra com a senha atual quando a troca começa sem sessão).

**Alternativas rejeitadas**:

- Pôr o id da pessoa na chave de cada consulta: depende de ninguém esquecer na próxima.
- `queryClient.clear()` também no login: apaga a consulta da sessão, que a tela está observando, e
  a releitura seguinte não encontra o que atualizar.

---

## 2026-12-18 — Alerta crítico no Vite: 6.4.5 → 6.4.6

**Contexto**: o `pnpm audit --audit-level high` do CI ficou vermelho sem mudança de dependência. O
aviso GHSA-p4f5-76q4-ffq7 (crítico) saiu em 2026-12-16: um pedido HTTP ao servidor de
desenvolvimento pode executar código na máquina, quando ele está aberto para a rede. É o nosso
caso, porque o `vite.config.ts` usa `server.host: true`. O site em produção não é afetado: lá vão
só os arquivos estáticos do build.

**Decisão**: `vite` `^6.4.6`, a primeira versão corrigida da linha 6. O `pnpm update` também
re-resolveu o `rollup` (4.71.1) e o `postcss` (8.5.35), dependências do próprio Vite.

**Alternativas rejeitadas**:

- Ignorar o aviso no CI por ser ferramenta de desenvolvimento: a máquina de quem desenvolve é
  justamente o alvo.
- Subir para o Vite 8: mudança de versão principal, com revisão própria. Não cabe numa correção
  de segurança que bloqueia os outros PRs.

**Pendente**: dois avisos moderados do `semver`, que chega por ferramentas de desenvolvimento. O
CI só barra os altos e críticos.

---

## 2026-12-15 — Sentry 8 → 11 com a coleta de dados fechada em `DATA_COLLECTION`

**Contexto**: o Sentry 11 trocou o `sendDefaultPii` pelo `dataCollection`, e o padrão passou a ser
coletar: dados do usuário e IP, cookies, todos os corpos HTTP e os parâmetros da URL. No painel,
os corpos das respostas trazem reclamações sobre a saúde de pessoas reais, e o endereço da Equipe
e dos Gestores guarda a busca por nome ou e-mail (`useAccountFilters`). O PR do Dependabot (#120)
só subia a versão: o CI passaria verde e a coleta começaria em produção sem ninguém ver.

**Decisão**: `src/shared/lib/sentry.ts` exporta um `DATA_COLLECTION` com todas as categorias
decididas e o passa ao `Sentry.init`. A base veio do template (DECISIONS dele, 2026-12-14), com uma
diferença: aqui `urlQueryParams` é `false`, e não uma lista de chaves bloqueadas. O tipo
`ExhaustiveDataCollection`, usado com `satisfies`, faz o type-check falhar quando uma versão nova
do SDK trouxer uma categoria. Os testes cobrem a regra: `init` recebe o objeto, os dados pessoais
ficam desligados e nenhuma categoria fica ligada por inteiro. O `@sentry/react` passou de
`devDependencies` para `dependencies`, porque vai no bundle de produção.

```
categoria          template                      faladoria
urlQueryParams     bloqueia chaves de IP/proxy   false: a URL vai sem a query (origem e caminho ficam)
o resto            igual                         igual
```

**O que o `dataCollection` não cobre (correção pós-review, CodeRabbit)**: ele filtra o que o SDK
coleta, não o que o nosso código põe no evento à mão. O `ErrorBoundary` gravava
`window.location.href` no contexto `errorInfo`, e esse contexto chegava ao Sentry com a busca.
Conferido com o SDK 11.27.0 real, sem mock: `request.url` e os breadcrumbs de navegação saíram sem
a query, o contexto saiu com ela. O campo foi removido, e não limpo: ele repetia o `request.url`,
que o SDK já manda filtrado. Um teste do `ErrorBoundary` garante que o relatório não leva a busca.
Regra para o futuro: dado posto à mão no Sentry (`setContext`, `setExtra`, `setTag`) não passa
pelo `DATA_COLLECTION`.

**Alternativas rejeitadas**:

- **Mergear o #120 como veio**: ligaria a coleta de corpos, cookies e da busca na URL.
- **Bloquear só a chave da busca em `urlQueryParams`**: cada filtro novo com dado pessoal (as
  Reclamações vão ter os seus) precisaria ser lembrado na lista, e o esquecimento vazaria em
  silêncio. Perder estado e cidade do filtro no relatório de erro custa pouco.

## 2026-12-12 — `@commitlint` 20 → 21 e `lint-staged` 16 → 17, com Node mínimo 22.22.1

**Contexto**: os dois ficaram travados de propósito quando o projeto ainda rodava em Node 20 (ver
as entradas do commitlint e de 2026-10-22). Desde a entrada do Lighthouse CI 0.16, o CI roda Node
24 (`.nvmrc`) e o `engines.node` é `>=22.19.0`, e lá ficou anotado que subir os dois seria uma
branch própria. As quebras das majors:

| Pacote           | Quebra                                                                     | Efeito aqui                                          |
| ---------------- | -------------------------------------------------------------------------- | ---------------------------------------------------- |
| `@commitlint` 21 | Node 22 no mínimo; a saída mostra a mensagem a partir de uma linha nova    | nenhum: o CI e a máquina estão no Node 24            |
| `lint-staged` 17 | Node 22.22.1 no mínimo; Git 2.32 no mínimo; o `yaml` passou a ser opcional | config em `.lintstagedrc.json`, sem `yaml`; Git 2.43 |

**Decisão**: subir os dois e levar o `engines.node` para `>=22.22.1`, o maior mínimo entre as
dependências. Assim quem estiver num Node 22 antigo recebe o aviso do pnpm, em vez de ver um hook
quebrar sem explicação.

**Validação**:

- commitlint: mensagem válida passa; `update stuff` é recusada (`type-empty`, `subject-empty`); um
  título de 77 caracteres é recusado (`header-max-length`); o título de PR no formato do
  `pr-title.yml` (`... (#113)`) passa;
- lint-staged: um arquivo mal formatado em stage saiu do hook formatado pelo ESLint e pelo
  Prettier, e foi recolocado no stage;
- o lockfile encolheu (cerca de 180 linhas a menos): as duas libs trocaram dependências como
  `commander`, `glob` e `cosmiconfig-typescript-loader` por recursos nativos do Node 22. O audit
  segue com os mesmos 2 avisos de antes.

**Arquivo com parte em stage e parte fora (correção pós-review, CodeRabbit)**: o review pediu para
conferir se o `lint-staged` 17 preserva o que estava em stage. Teste com o mesmo cenário nas três
versões: uma linha nova em stage, que o Prettier reformata, e outra linha nova logo abaixo, fora do
stage.

| Versão | Linhas vizinhas                                  | Linhas distantes |
| ------ | ------------------------------------------------ | ---------------- |
| 16.4.0 | passa                                            | passa            |
| 17.6.3 | passa                                            | passa            |
| 17.7.0 | **falha**: desfaz tudo, avisa e o commit não sai | passa            |

Nas três versões, o stage só levou a linha que estava em stage. Um arquivo alterado só fora do
stage, e que nenhuma tarefa tocou, não entrou no commit. Um arquivo que muda **durante** o hook entra
(ver "Risco que fica", abaixo). A falha da 17.7.0 é efeito colateral de uma correção: até a 17.6.3, o
patch das mudanças escondidas era salvo sem contexto (`--unified=0`) e, quando o Prettier mudava o
número de linhas acima delas, elas voltavam **no lugar errado**, com o hook saindo com código 0 (ver a
[issue #1878](https://github.com/lint-staged/lint-staged/issues/1878)). A 17.7.0 ancora o patch com 3
linhas de contexto. Quando as linhas ficam perto demais, ela não consegue reaplicar, mas avisa e
volta ao estado original, sem perder nada. Como contornar: ver `TROUBLESHOOTING.md`.

**Risco que fica (achado depois do merge, ao levar a versão para o `react-vite-template`)**: desde
a 17.6, depois das tarefas, o `lint-staged` compara o diff fora do stage de **todos** os arquivos
rastreados, antes e depois, e faz `git add` de qualquer um que mudou (`updateIndex` em
`lib/gitWorkflow.js`). Se o editor salvar outro arquivo enquanto o hook roda, esse arquivo vai para
o commit sem nunca ter ido para o stage. Reproduzido: com só um `.ts` em stage e uma tarefa que
escreve no `README.md`, a 17.7.0 pôs os dois no commit, e a 17.5.1 só o `.ts`. O `--hide-unstaged`
não evita. O template estava em `~17.5.1` justamente por isso, e a mesma comparação mostrou a 17.5.1
com o defeito da #1878 (a linha de fora do stage foi parar no meio de um array).

```
17.7  arquivo a mais no commit   →  aparece no git show --stat, no diff do PR e no CodeRabbit;
                                    desfaz antes do push (ver abaixo)
17.5  código fora do lugar na    →  só aparece se alguém rodar o type-check ou reparar no editor
      cópia local
```

Desfazer não é só um `--amend`, que refaria o commit com o mesmo stage. Primeiro volta-se o intruso
à versão do commit anterior (`git restore --source=HEAD~1 --staged --worktree <arquivo>`), depois
`git commit --amend --no-edit`, e por fim a mudança dele volta ao arquivo, fora do stage, a partir
do commit de antes do `--amend` (`git restore --source=HEAD@{1} --worktree <arquivo>`). A receita
completa está no `TROUBLESHOOTING.md`, "Commit levou um arquivo que não estava em stage".

**O caminho do segredo (correção pós-review, CodeRabbit)**: o `pre-commit` rodava o gitleaks
**antes** do `lint-staged`. Um arquivo que entra no stage pelo efeito acima escapava da varredura
local, e o `pre-push` não varre nada. Um segredo nesse arquivo chegaria ao GitHub no push, antes
do gitleaks do CI. Reproduzido com um token falso no formato `ghp_…`, escrito no `README.md`
durante o hook: na ordem antiga, o gitleaks saiu com 0 e o token ficou no stage; com o gitleaks
depois do `lint-staged`, ele achou o token e barrou o commit. Por isso o `pre-commit` passou a
rodar `lint-staged` → gitleaks → type-check: um segredo não chega ao remoto sem passar pela
varredura do stage final. O type-check não põe nada no stage, então pode ficar por último.

Decisão: ficar na 17.7.0, com o gitleaks depois do `lint-staged`. O template passa para as duas
coisas também (DECISIONS do template, 2026-12-12). Como conferir: ver `TROUBLESHOOTING.md`,
"Commit levou um arquivo que não estava em stage".

**2026-12-14:** saiu do `dependabot.yml` o `ignore` do `lint-staged` `>=17.6.0`, que vinha de
antes desta decisão. Com o projeto já na 17.7, ele só barrava as versões seguintes, inclusive as
correções de segurança, que ficariam sem PR automático. O template já tinha tirado o mesmo
`ignore`. No mesmo dia, com a `feat/dashboard` mergeada na `main` (#115) e aposentada, ela saiu
do ruleset "Proteger branches de integração", que voltou a valer só para a branch padrão.

**Alternativas rejeitadas**:

- **Continuar no `@commitlint` 20 e no `lint-staged` 16**: o motivo da trava (Node 20) não existe
  mais, e o `lint-staged` 16 tem o mesmo defeito da #1878: devolve linhas no lugar errado sem
  avisar.
- **Fixar o `lint-staged` em `~17.6.3`**, que passa no caso das linhas vizinhas: troca uma falha
  barulhenta e segura por uma corrupção silenciosa. Um hook que bloqueia o commit é melhor que um
  hook que deixa código quebrado.
- **Subir os pacotes sem mexer no `engines.node`**: em Node 22 abaixo de 22.22.1, o hook quebraria
  sem dizer por quê.
- **Voltar para a `~17.5.1`, como estava o template**: evita o arquivo a mais no commit, mas traz de
  volta a linha no lugar errado sem aviso. O erro no commit passa por três revisões antes da
  `main`; o erro na cópia local, por nenhuma.

---

## 2026-12-12 — `@sentry/vite-plugin` 5.4.1 → 11.27.0

**Contexto**: o plugin 5.4.1 trazia o `glob` 13 (aviso moderado no audit), e a correção pedia a
versão nova (ver a entrada da auditoria do Dependabot, "Fica para outra branch"). Antes de
instalar, um alerta: o repositório antigo (`getsentry/sentry-javascript-bundler-plugins`) termina
na 5.4.1, sem nenhuma 6 a 10, e o npm oferecia a 11.27.0. Um salto assim também é o padrão de um
pacote comprometido, então a origem foi conferida antes de qualquer outra coisa:

- publicado por `sentry-bot`, a mesma conta da 5.4.1 e do `@sentry/react`;
- o código está em `packages/vite-plugin` do monorepo `getsentry/sentry-javascript`, com
  `version: 11.27.0`;
- o guia de migração do SDK explica: os bundler plugins passaram a viver no monorepo e a seguir a
  numeração do SDK, por isso pularam da 5.4.1 para a 11.8.0;
- assinatura do registro presente; atestação de origem (provenance) ausente, como já era na 5.4.1.

**Decisão**: subir para a 11.27.0 e trocar `sourcemaps.filesToDeleteAfterUpload`, obsoleta na
11.x (sai na 12), por `sourcemaps.delete: true`.

**Por que `true` e não deixar vazio**: vazio, o plugin só apaga os mapas que ele mesmo ligou. O
nosso `build.sourcemap: 'hidden'` liga os mapas por conta própria, então eles ficariam no `dist/`
e iriam para produção com o código-fonte original. Conferido num build com `upload: false` (sem
token e sem rede):

| `sourcemaps`                       | mapas no `dist` | debug IDs | aviso de obsoleta |
| ---------------------------------- | --------------- | --------- | ----------------- |
| `delete: true`                     | 0               | 39 de 39  | não               |
| vazio                              | 39              | 39 de 39  | não               |
| `filesToDeleteAfterUpload` (atual) | 0               | 39 de 39  | sim               |

**Mudança de comportamento a observar**: nos deploys que o plugin cria na Vercel, o ambiente
passa a ser o `VERCEL_TARGET_ENV` (`production`) em vez de `vercel-production`. O SDK usa
`VITE_SENTRY_ENVIRONMENT`, com `production` como padrão, então os dois devem passar a coincidir.

**Resultado**: o audit cai de 5 avisos (4 moderados, 1 baixo) para 2. Sobram o `glob` via
`@lhci/cli` e um `minimatch` baixo.

**Validação que falta, antes do merge**: o upload real só roda com o token, que nunca passa pela
sessão do Claude. Segue o plano da entrada da auditoria do Dependabot ("Validação do plugin 11"):
build local de produção com `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` e
`VITE_APP_VERSION=validation-<sha curto>`; conferir no log a release criada e o upload; conferir a
release no Sentry com os arquivos e nenhum `.map` em `dist/`; apagar a release de teste.

---

## 2026-12-12 — `App.tsx` também fala com `auth` e `users` pelo `index.ts`

**Contexto**: depois da landing, o `App.tsx` ainda importava `AUTH_ROUTES` de
`@features/auth/data/authContent` e `GROUP_ROUTES`/`NEW_ACCOUNT_SEGMENT` de
`@features/users/data/accountGroups`. O risco de passar pelos barrels: eles também reexportam
`RequirePanelSession`, `useSignOut` e `useActiveAccountCounts`, e um import estático poderia
arrastar esses módulos para o chunk principal, que todo visitante da landing baixa.

**Decisão**: `AUTH_ROUTES` vem de `@features/auth` (já exportado), e `GROUP_ROUTES` e
`NEW_ACCOUNT_SEGMENT` passam a sair do `index.ts` do `users`. As páginas com `lazy()` continuam
com caminho interno, pelo motivo do comentário no `App.tsx`.

**Conferido no build**: mesma lista de chunks e mesmos tamanhos brutos (o `index` continua com
145,45 kB). Só o gzip de três arquivos variou 0,01 kB, ruído da ordem dos imports. O Rollup
descarta os módulos reexportados que ninguém usa, então o barrel não pesa no chunk principal.

**Regra que fica**: o barrel serve para constantes e componentes usados de forma estática; página
com `lazy()` importa o próprio arquivo. Na dúvida, comparar os chunks antes e depois.

---

## 2026-12-12 — "Tentar de novo": uma cópia só do texto e da caixa de erro

**Contexto**: o BACKLOG apontava o `ComplaintCounts` (início do painel) e o `RequirePanelSession`
(portão do painel) repetindo o texto e o botão do `LoadError` de `shared/ui`. Na investigação
apareceu uma terceira cópia, no `ServiceAreaList` (cidades atendidas).

**Decisão**:

- `ComplaintCounts` e `ServiceAreaList` usam o `<LoadError>`. O markup deles era cópia exata do
  componente, até nas classes, então a tela não muda. Saem as chaves `retry`/`retrying` do
  `panelContent` e do `serviceAreasContent`.
- `RequirePanelSession` mantém o próprio layout e só passa a ler o texto de `UI_CONTENT`. Sai o par
  `retry`/`retrying` do `authContent`.

**Por que o portão não usa o `LoadError`**: ali a falha ocupa a página inteira e o botão é a única
ação possível, por isso ele é primário e centralizado. A caixa vermelha com botão secundário do
`LoadError` serve para um bloco que falhou dentro de uma página que funciona; no portão, rebaixaria
a ação principal. O que se repetia no portão era só o texto.

**Alternativa rejeitada**: dar ao `LoadError` uma variante de página inteira. Seria um parâmetro a
mais para um único uso, sem ganho sobre o componente atual.

---

## 2026-12-11 — `App.tsx` fala com a landing pelo `index.ts`

**Contexto**: o `landing/index.ts` existia, mas ninguém o importava: o `App.tsx` usava
`@features/landing/pages`. O BACKLOG deixou a escolha entre apagar o arquivo ou passar o `App.tsx`
por ele.

**Decisão**: o `App.tsx` importa `HomePage`, `PrivacyPolicyPage`, `TermsOfUsePage` e
`NotFoundPage` de `@features/landing`. Toda feature com algo usado de fora tem um `index.ts` como
porta (`auth`, `panel`, `users`, `service-areas`, `staff-actions`); apagar o da landing a deixaria
como exceção.

**Por que não muda o code splitting**: o comentário do `App.tsx` sobre caminhos internos vale para
páginas com `lazy()`, que precisam do caminho próprio para virar chunk separado. As páginas da
landing são importadas direto e já iam no chunk principal. Conferido no build: mesma lista de
chunks, com os mesmos tamanhos, antes e depois.

**Alternativa rejeitada**: apagar o `index.ts`. Removeria código morto, mas abriria exceção à regra
de imports entre features, e a próxima pessoa a usar algo da landing de fora teria de recriar a
porta.

---

## 2026-12-11 — CI do template na `main` antes do painel

**Contexto**: o ruleset "Proteger branches de integração" vale para a `main` e a `feat/dashboard`
e exige os checks com os nomes do template (`Lint, tipos, testes e build`, `Dependências e
segredos`, `E2E (chromium, firefox, webkit)`, `Lighthouse (…)`, `Título do PR (…)`). O CI com esses
nomes só existia na `feat/dashboard`, e o painel só vai para a `main` quando todos os fluxos
estiverem prontos. Resultado: todo PR para a `main` ficava `BLOCKED` (#104, #105). Ver
`TROUBLESHOOTING.md`, "PR para a `main` fica `BLOCKED` com todos os checks verdes".

**Decisão**: trazer para a `main`, agora, só a infraestrutura de CI da `feat/dashboard`:
`ci.yml`, `pr-title.yml`, `commitlint.config.js` (no lugar do `.cjs`), `lighthouserc.cjs`, o
template de PR, o `.nvmrc` (os jobs leem a versão do Node dele; sem o arquivo, todos caíram no
`setup-node`) e o `sonar-project.properties` (o CI passa organização e chave do projeto pela linha
de comando; o da `main` ainda tinha as chaves de exemplo). Os arquivos ficam idênticos nas duas branches, o que também evita conflito quando o
painel for para a `main`. O PR é empilhado sobre o #105: o job `Dependências e segredos` roda o
`pnpm audit` completo, que só passa com as correções de dependência dele.

**Fica de fora**: o `dependabot.yml` (ele abre PRs contra a `main`, e o Dependabot continua
desligado até o painel chegar lá) e os hooks do Husky (locais, não afetam o merge).

**Alternativas rejeitadas**:

- **Desativar o ruleset para mergear** — destrava um PR; o próximo trava igual.
- **Ruleset separado para a `main` com os nomes antigos** — duas versões do CI convivendo, contra
  a regra de o template ser a referência única.
- **Esperar o painel ir para a `main`** — a `main` ficaria semanas sem receber correção, inclusive
  de segurança.

---

## 2026-12-11 — Taxas de amostragem do Sentry: 0 vale, valor fora de 0 a 1 usa o padrão com aviso

**Contexto**: a auditoria do fichário achou, em `src/shared/lib/sentry.ts`, as três taxas lidas
com `Number(env) || padrão`. Zero é _falsy_, então `VITE_SENTRY_TRACES_SAMPLE_RATE=0`, que quer
dizer "não amostrar nada" para poupar a cota (compartilhada pela conta inteira), virava `1.0`, ou
seja, 100% de tracing, o contrário do pedido. E um valor como `5` ou `abc` passava direto ou era
trocado em silêncio.

**Decisão**: uma função `sampleRate` lê cada taxa.

- vazia ou ausente → o padrão, sem aviso: não configurar é normal;
- de 0 a 1 → o próprio valor, inclusive 0;
- qualquer outra coisa (`abc`, `5`, `-0.1`) → o padrão, com um `console.warn` que nomeia a
  variável e o valor recebido.

**Alternativas rejeitadas**:

- Quebrar o app com o valor inválido: a taxa é lida no navegador, em runtime. O monitoramento
  não pode derrubar o que ele monitora.
- Limitar a 1 (tratar `5` como 100%): é um palpite; quem escreveu `5` pode ter querido 5%
  (`0.05`).
- Validar no build (`vite.config.ts`): pegaria o erro mais cedo, mas exigiria uma segunda leitura
  das mesmas variáveis fora do código que as usa. Para três números, o aviso basta.

---

## 2026-12-11 — Auditoria de marco do fichário: porta da `panel`, títulos do drawer e legendas

**Contexto**: o fichário (pastas Equipe e Gestores, drawers, filtros e histórico de ações) fechou
uma seção do painel, e o marco pede a revisão lenta: código morto, SOLID, a11y manual e
segurança. A varredura mecânica (cada export contra quem o importa, grep de debug, sinks de XSS)
não achou código morto nem problema de segurança. A leitura e o passeio por teclado e pela árvore
de acessibilidade, no build de produção, acharam cinco pontos.

**Decisões**:

- **A `panel` ganha um `index.ts`** com `RequireRole`, `usePanelUser` e `PanelOutletContext`.
  Sem ele, `users` e `service-areas` importavam as pastas internas da `panel`, contra a regra de
  imports entre features: qualquer reorganização interna quebraria as duas sem aviso. O
  `App.tsx` continua carregando as páginas da `panel` por caminho, porque é a raiz da composição,
  e não uma feature.
- **`ROLE_LABELS` sai da `panel` e vai para a `auth`**, ao lado do `UserRole`. O nome de um papel
  muda junto com o tipo: um papel novo mexe nos dois no mesmo lugar.
- **Títulos do drawer um nível abaixo do nome**: as seções Senha, Acesso ao painel e Histórico de
  ações são `h3`, e os dias do histórico são `h4`. O `AccountSection` nasceu quando a conta era
  uma página inteira (nome em `h1`, seções em `h2`); no drawer, o nome desceu para `h2` e as
  seções ficaram no mesmo nível dele. Para quem navega por títulos, elas pareciam irmãs da conta.
  O axe não pega isso: a regra dele só vê nível pulado, e aqui não havia salto.
- **Legenda das pastas pelo número**: "1 conta ativa", "0 contas ativas" e "2 contas ativas".
  Antes a legenda era fixa e mostrava "1 gestores ativos". As duas pastas de contas dividem a
  mesma regra, e "Gestores · 1 conta ativa" tira a repetição da palavra.
- **"(você)" com um espaço de verdade**, e não só uma margem: o navegador junta texto inline sem
  espaço, e o nome acessível era "Carla Dias(você)". A margem desceu de `ml-2` para `ml-1`, e o
  espaço ocupa o resto: na tela, nada muda. Ver TROUBLESHOOTING (o jsdom não pegava isso).
- **Query keys sem consumidor deixam de ser exportadas** (`STAFF_ACTIONS_QUERY_KEY`,
  `COMPLAINT_COUNTS_QUERY_KEY`): exportar "para quando alguém precisar invalidar" é YAGNI.

**Conferido e sem mudança**: ordem do Tab lógica no desktop e no celular, foco visível em todas
as paradas, Escape devolvendo o foco a quem abriu, página de trás inerte (`<dialog>` modal), alvos
de toque de 48px (o "Tirar cidade" tem 36px visíveis e área invisível de 48), senha temporária
só em state, sem gravação de tela do Sentry no painel.

**Alternativas rejeitadas**:

- Exportar `ROLE_LABELS` pelo novo `index.ts` da `panel`: era a mudança mínima, mas deixava o
  rótulo do papel longe do papel.
- Passar o nível dos títulos por prop ao `ActionHistory`: ele tem um só chamador, e o nível
  fixo vem com um comentário dizendo de onde vem.

---

## 2026-12-10 — Dependabot version updates mensal, ativo quando a `feat/dashboard` chegar à `main`

**Contexto**: o repositório tinha só os alertas e as correções de segurança do Dependabot, como
dizia o padrão antigo. Em 2026-12-10 o padrão mudou: todo repositório tem version updates, porque
os projetos usam muitas bibliotecas e elas não param de mudar.

O Dependabot só lê o `dependabot.yml` da branch padrão, a `main`. Ela está mais de 200 commits
atrás da `feat/dashboard` e ainda tem o CI com os nomes antigos dos jobs. O ruleset exige os
nomes novos, então um PR para a `main` nunca teria todos os checks verdes.

**Decisão**: o `dependabot.yml` do `react-vite-template` entra na `feat/dashboard` e começa a
valer quando ela for para a `main`. Até lá, ficam os alertas e as correções de segurança.

- mensal, com minor e patch agrupados num PR por ecossistema (`npm` e `github-actions`), e cada
  major num PR próprio, porque major pede leitura do changelog;
- `lint-staged` abaixo da 17.6: a 17.6 põe no commit qualquer arquivo rastreado que mude durante
  o hook. O `ignore` vale também para os PRs de segurança: uma falha corrigida só na 17.6 ou
  depois não ganha PR automático. O alerta do Dependabot aparece em qualquer gravidade; o
  `pnpm audit --audit-level high` do CI barra o merge só quando ela é alta ou crítica;
- o `pr-title.yml` não roda nos PRs do Dependabot: o título do PR agrupado passa sozinho dos 72
  caracteres, e o texto vem do Dependabot. Job pulado conta como verde no check obrigatório.

**Alternativas rejeitadas**:

- Desligar o ruleset da `main` por alguns minutos para entrar só o `dependabot.yml`, com
  `target-branch: feat/dashboard`: funcionaria hoje, mas usa a saída de emergência para algo que
  não é emergência.
- Semanal: quatro vezes mais PRs para o mesmo resultado.

---

## 2026-12-10 — Alertas críticos e altos: `cross-spawn`, `react-router` e `ws`

**Contexto**: o CI da `main` e da `feat/dashboard` estava vermelho no `pnpm audit --audit-level
high`, sem nenhuma mudança de dependência: os avisos foram publicados depois do último CI verde.

| Pacote         | Versão | Aviso                                    | Gravidade | Chega por               |
| -------------- | ------ | ---------------------------------------- | --------- | ----------------------- |
| `cross-spawn`  | 7.0.6  | GHSA-ghv9-86vm-4v8m, -m6qr, -w3gc        | crítica   | ferramentas de dev      |
| `react-router` | 7.18.4 | GHSA-2rq8-3rm6-2w8f, GHSA-qhgm-jj2j-75wj | alta      | `react-router-dom`      |
| `ws`           | 8.22.0 | GHSA-37g9-w4hg-h9qr                      | alta      | `jsdom` (só nos testes) |

O Dependabot não abriu PR de correção para nenhum: o `cross-spawn` e o `ws` são dependências
indiretas, e o `react-router` chega pelo `react-router-dom`.

**Decisão**:

- `react-router-dom` `^7.18.7` no `package.json`, que traz o `react-router` 7.18.7. É a única
  dependência de produção da lista, e a mudança fica dentro da 7.18.
- `cross-spawn` 7.1.2 e `ws` 8.23.0 re-resolvidos dentro das faixas que os pacotes já pediam:
  as entradas antigas saíram do `pnpm-lock.yaml` e o `pnpm install` escolheu a versão nova. Sem
  `overrides`.

O `pnpm audit` cai de 11 avisos (1 crítico, 5 altos) para 5 (4 moderados, 1 baixo).

**Alternativas rejeitadas**:

- `pnpm.overrides`: força a versão para todo pacote que usa a dependência, inclusive onde a
  faixa pedida não alcança; aqui as faixas já aceitavam as versões corrigidas.

---

## 2026-11-27 — Cliente de testes do TanStack Query sem espera entre tentativas

**Contexto**: o `slowTestThreshold` (2026-11-26) apontou `useIbgeCities > tries once more...` com
~1050 ms em toda rodada, com a máquina ociosa ou ocupada. O cliente de testes
(`src/test/queryClient.tsx`) usa `retry: false`, mas o `useIbgeCities` define `retry: 1` e tem
prioridade. A nova tentativa acontecia depois do `retryDelay` padrão do TanStack (1 s na primeira):
um segundo de espera real, sem nada a verificar.

**Decisão**: `retryDelay: 0` no cliente de testes. A nova tentativa continua acontecendo e o teste
segue verificando 2 chamadas. O `timeout: 3000` que o teste tinha por causa da espera saiu.

| Teste                                        | antes   | depois (3 rodadas) |
| -------------------------------------------- | ------- | ------------------ |
| `useIbgeCities > tries once more...`         | 1051 ms | 68 a 115 ms        |
| `ServiceAreasPage > falls back to free text` | 1451 ms | 292 a 677 ms       |

Prova inversa: com `retry: false` no hook, o teste falha.

**Os outros testes acima de 1 s ficam como estão.** Na mesma rodada (load average 10 em 4 núcleos)
foram 23, quase todos de página ou formulário inteiro com `userEvent` (`TeamPage`,
`NewAccountForm`, `AccountList`), e o tempo deles varia com a carga: na primeira medição, com a
máquina ociosa, não apareciam. É custo de CPU, não espera. O destaque do `slowTestThreshold` é um
sinal para investigar, não uma meta a zerar.

**Alternativa rejeitada**: timers falsos (`vi.useFakeTimers`) no teste. Pede avançar o relógio
junto com o `waitFor` e só resolveria um arquivo; o cliente de testes resolve para todo hook com
`retry` próprio.

---

## 2026-11-27 — HTTPS e HTTP/2 saem do E2E: são garantia da Vercel

**Contexto**: `performance-keywords.spec.ts` tinha um teste de HTTP/2 e um de HTTPS. Os dois pulavam
quando a URL era `localhost`, e o E2E roda sempre contra o `vite preview` em `localhost`, local e no
CI. Nunca rodaram: eram os 10 "skipped" de cada execução (2 testes × 5 projetos), cobertura que
aparecia no relatório sem verificar nada.

**Decisão**: remover os dois testes. HTTPS, HTTP/2 e HSTS são da hospedagem, não do código: o
`vercel.json` só tem o rewrite da SPA, e nenhum commit do projeto muda o protocolo. Conferido em
produção (`faladoria-web.vercel.app`) em 2026-11-27:

```bash
curl -sI --http2 -o /dev/null -w '%{http_version} %{http_code}\n' https://faladoria-web.vercel.app/
# 2 200
curl -sI -o /dev/null -w '%{http_code} -> %{redirect_url}\n' http://faladoria-web.vercel.app/
# 308 -> https://faladoria-web.vercel.app/
curl -sI https://faladoria-web.vercel.app/ | grep -i strict-transport
# strict-transport-security: max-age=63072000; includeSubDomains; preload
```

**Alternativa rejeitada**: um job que espera o deploy de preview da Vercel (`deployment_status`) e
roda esses testes contra ele. Exige um workflow novo, um segredo para passar pela proteção do
preview e um check novo no ruleset, só para testar a plataforma a cada PR.

**Quando rever**: ao configurar o domínio próprio ou trocar de hospedagem. No domínio próprio, a
Vercel continua emitindo e renovando o certificado, mas o HTTPS passa a depender do DNS configurado
no projeto. Rodar os três `curl` acima contra o domínio novo, sem supor que o HSTS vem igual ao do
`vercel.app`.

---

## 2026-11-26 — E2E no CI: 2 workers, HTML só no chromium e tempo só no Lighthouse

**Contexto**: o job de E2E levava ~36 min (2142 s no PR #92), quase todo no `pnpm run test:e2e`:
2485 testes (~497 × 5 projetos) rodando um por vez (`workers: 1` no CI), ~0,86 s cada. Os outros
jobs terminam em menos de 3 min.

**Decisão**:

- `workers: 2` no CI. A máquina do GitHub para repositório público tem 4 núcleos; com
  `fullyParallel` desligado no CI, os dois workers dividem arquivos inteiros e os testes de cada
  arquivo continuam em ordem.
- `tests/seo/metadata.spec.ts` e `tests/seo/semantic-html.spec.ts` só no chromium (`testIgnore`
  nos outros projetos): leem o HTML (meta tags, JSON-LD, títulos, landmarks) e dão o mesmo
  resultado em qualquer navegador. São 196 execuções a menos.
- `accessibility.spec.ts` (axe) e `performance-keywords.spec.ts` continuam nos cinco: o axe pode
  variar entre motores, e o `performance-keywords` usa as APIs de tempo de cada motor e mede o
  tamanho dos botões na tela (`boundingBox`).

**Alternativas rejeitadas**:

- `workers: 4`: toda a CPU para os testes, disputando com o `vite preview` que serve o app; mais
  risco de teste instável. Subir só depois de medir o 2.
- Sharding (vários jobs em paralelo): mais rápido, mas o nome do check vira "E2E (1/4)"..., quebra
  o contrato com o ruleset e exige um job agregador.

**Testes de tempo saem do E2E** (pergunta do CodeRabbit neste PR: com dois workers, um navegador
mede tempo enquanto outro roda ao lado). Medido sem retries, 2 workers, chromium + Mobile Safari,
`performance-keywords` + `sections`: 1 falha em 4 rodadas (374 testes cada). Qual teste falhou não
ficou registrado (o filtro da saída descartou a mensagem). Saíram do `performance-keywords.spec.ts`
os seis testes de tempo, cada um com dono no Lighthouse CI (3 execuções, mediana):

| Teste removido                | Quem cobre                                                                                         |
| ----------------------------- | -------------------------------------------------------------------------------------------------- |
| LCP < 2500 ms                 | `largest-contentful-paint` (erro). O teste nunca rodava: pula em `localhost`, e o CI é `localhost` |
| FCP < 1800 ms                 | `first-contentful-paint`, novo, como aviso                                                         |
| domInteractive < 3800 ms      | `speed-index` e a nota de performance                                                              |
| carga < 30 s (em `localhost`) | nota de performance; com 30 s, nunca falhava nem protegia                                          |
| DOMContentLoaded < 1000 ms    | `total-blocking-time`                                                                              |
| long tasks                    | `total-blocking-time` (é a soma do bloqueio das long tasks)                                        |

O CLS fica no E2E: é proporção de deslocamento, não tempo. O FCP entrou no Lighthouse como aviso,
não erro: ele simula celular lento, e os 1800 ms vinham de um navegador sem limitação; vira erro
depois de ver os valores reais. Resultado: 2485 → 2259 testes.

**Pendências**: (1) olhar os testes marcados como "flaky" no relatório do Playwright das próximas
execuções do CI, para achar a falha não identificada, se não era de tempo (resolvida: era o teste
de CLS da Transparência, ver TROUBLESHOOTING 2026-11-26); (2) os testes de HTTP/2 e HTTPS também
pulam em `localhost` e nunca rodam no CI (resolvida: saíram, ver 2026-11-27).

**Raciocínio**: um teste que dá o mesmo resultado em todo navegador não prova nada a mais rodando
cinco vezes. E tempo não se mede em teste funcional numa máquina dividida: é do Lighthouse, no
mesmo princípio dos limites dos testes unitários (2026-11-26). Atenção: `retries: 2` no CI também
esconde instabilidade (teste que passa na segunda tentativa conta como verde); o relatório do
Playwright marca esses casos como "flaky".

**Resultado medido** (#94):

|                     | antes (#92) | depois (#94)  |
| ------------------- | ----------- | ------------- |
| `pnpm run test:e2e` | 2142 s      | 1647 s (−23%) |
| job de E2E          | ~36 min     | 28 min 38 s   |

A estimativa era de 15 a 20 min, contando que dois workers cortariam o tempo pela metade. Não
cortaram: o ganho vem em boa parte dos 226 testes a menos (−9%). Hipótese, ainda não medida: com
`fullyParallel` desligado no CI, os workers dividem arquivos inteiros, e um arquivo grande vira o
gargalo enquanto o outro worker fica ocioso. Próximo passo: medir o tempo por arquivo no relatório
antes de ligar o `fullyParallel` ou dividir arquivos.

**Medição por arquivo** (relatório do Playwright do #95, mesma configuração do #94):

- `pnpm run test:e2e` levou **1242 s**, contra 1647 s no #94. A configuração é a mesma e a diferença
  é de 25%: as máquinas do GitHub variam bastante entre execuções, e uma amostra só não é "o
  tempo". A estimativa de 15 a 20 min acertou nesta execução.
- **Hipótese do gargalo refutada.** A soma das durações de todos os testes é 2373 s. Dividida por
  2 workers, dá 1187 s, e o passo levou 1242 s: os workers ficaram ocupados 95,5% do tempo. O maior
  arquivo (`transparency-section`, 199 s) se espalha pelos 5 projetos, ~40 s cada. Ligar o
  `fullyParallel` não traria ganho que valha a mudança.
- O motor do Safari pesa mais: webkit (615 s) e Mobile Safari (565 s) somam 50% do tempo.

**Velocidade fica como está**, entre 21 e 28 min de `test:e2e`. A opção que sobra para baixar mais
é dividir o E2E em jobs paralelos (sharding), e ela foi rejeitada agora: muda o nome do job, que é
contrato do ruleset (cada nome novo exige rodar o `setup-github.mjs` de novo); repete o build e a
instalação dos navegadores em cada máquina; e o tempo atual não atrapalha o trabalho.

---

## 2026-11-26 — Limites de tempo dos testes unitários

**Contexto**: dois testes de formulário falharam por tempo com a máquina ocupada, sem defeito na
aplicação (ver TROUBLESHOOTING, 2026-11-26). Valiam os padrões: 1 s para `waitFor`/`findBy` e 5 s
por teste.

**Decisão**: `asyncUtilTimeout: 3000` (`src/test/setup.ts`), `testTimeout: 10_000` e
`slowTestThreshold: 1000` (`vitest.config.ts`).

**Alternativas rejeitadas**:

- Aumentar o tempo só dos dois testes (`it(..., 10_000)`): remendo pontual; o próximo teste
  instável apareceria em outro arquivo.
- Não mudar nada: falha falsa no pre-push e, no CI, uma nova rodada inteira (o E2E leva ~45 min).

**Raciocínio**: os limites dizem quando desistir, não quanto o teste deve demorar. Desempenho é
medido pelo Lighthouse CI e pelo web-vitals, no navegador real. O `slowTestThreshold` mantém a
lentidão visível no relatório sem transformá-la em falha.

---

## 2026-11-25 — Hooks, commitlint e template de PR no padrão do react-vite-template

**Contexto**: depois do CI (#91), sobravam diferenças de padrão fora dos workflows: o pre-push
rodava a suíte inteira até num push que só apaga branches, o commitlint estava em `.cjs`, o
template de PR tinha divergido do canônico e o VS Code não recomendava as extensões de revisão.

**Decisão**: os mesmos arquivos do template.

- `pre-push` pula os testes quando o push só apaga branches (`scripts/push-only-deletes.sh`, com 7
  testes). Branch nova, push misto ou entrada estranha continuam rodando a suíte.
- `pre-commit` com `gitleaks git --staged`, no lugar de `gitleaks protect --staged`, descontinuado
  desde o gitleaks 8.19. Só que até a 8.19 o `git --staged` ignora o `--staged` e varre só o
  histórico: um segredo novo passaria como "tudo limpo" (achado pelo CodeRabbit neste PR). O hook
  exige um release 8.20 ou mais novo, com a checagem em `scripts/gitleaks-version-ok.sh`, com
  testes, criada primeiro no template (react-vite-template #33). Sai o fallback que procurava o
  binário em `~/.local/bin` fora do PATH: os
  commits são feitos pelo terminal, onde `~/.local/bin` já está no PATH, e nenhum registro dizia
  que o fallback corrigia um problema real.
- `commitlint.config.js` (`export default`, já que o `package.json` é `"type": "module"`), com o
  limite de 72 do #91.
- `.github/pull_request_template.md` canônico (o do `~/.claude/CLAUDE.md`): sai o tipo `security`,
  que o commitlint recusa (o certo é `fix(security)`), entra `chore / build / ci`, e volta a linha
  "Migração de banco", que se marca N/A em vez de apagar.
- `.vscode/extensions.json` recomenda CodeRabbit e SonarLint.

**Alternativas rejeitadas**: manter o fallback do gitleaks "por garantia" — sem um caso real, é
código que ninguém sabe se ainda serve.

**Raciocínio**: cada diferença de padrão sem motivo registrado é uma cópia que diverge em silêncio,
como o template de PR já tinha divergido.

---

## 2026-11-24 — CI no padrão do react-vite-template

**Contexto**: o CI tinha dois jobs (`quality`, com Lighthouse dentro, e `e2e`), Node 22 escrito no
YAML e actions v4. Cada repositório tinha jobs com nomes diferentes, e o `setup-github.mjs`
precisava de uma lista de `--check` diferente para cada um.

**Decisão**: o mesmo `ci.yml` do template, com os mesmos `name:` de job:

```
Lint, tipos, testes e build                  format · lint · tipos · cobertura · SonarCloud · build
Dependências e segredos                      pnpm audit · gitleaks (binário com sha256 fixo)
E2E (chromium, firefox, webkit)              Playwright nos cinco projetos
Lighthouse (perf, a11y, boas práticas, SEO)  com os limites do lighthouserc.cjs deste projeto
Título do PR (Conventional Commits)          workflow pr-title.yml
```

- Node vem do `.nvmrc` (24); actions v7; `permissions: contents: read`; `concurrency` cancela a
  execução obsoleta; `persist-credentials: false`.
- O job de E2E não roda `pnpm run build`: o `webServer` do `playwright.config.ts` já faz build +
  preview, e o template, que não faz, precisa do passo. Copiar o passo faria dois builds.
- SonarCloud: organização e chave derivadas do nome do repositório no CI; os marcadores
  `REPLACE_WITH_...` saíram do `sonar-project.properties`. O quality gate passa a ser esperado
  pelo próprio scanner (`sonar.qualitygate.wait=true`), sem a `sonarqube-quality-gate-action`.
- Lighthouse: `upload.target` de `temporary-public-storage` para `filesystem`. O relatório vira
  artefato do GitHub, em vez de ir para um servidor público com link aberto.
- Gitleaks: binário com versão e sha256 fixos, em vez da `gitleaks-action`, que pedia
  `pull-requests: read` para listar os commits do PR. Ele roda antes do `pnpm audit`, e o audit
  tem `if: !cancelled()`: um alerta de dependência não pode pular a busca por segredos (achado
  pelo CodeRabbit neste PR; corrigido primeiro no template, react-vite-template #32).

**Alternativas rejeitadas**: manter os dois jobs e alinhar só as práticas (cada repositório
continuaria com checks de nomes diferentes).

**Raciocínio**: o que é do projeto (limites do Lighthouse, deploy na Vercel, a branch
`feat/dashboard`) muda o conteúdo do job, nunca o nome. Com os mesmos nomes, os checks exigidos são
os mesmos em todo repositório, e o CI fica mais rápido com os jobs em paralelo.

**Proteção da `main`**: além do ruleset, a `main` tinha uma proteção de branch clássica, anterior a
ele, que também exigia `quality` e `e2e`. O `setup-github.mjs` só mexe no ruleset, então a troca dos
nomes deixaria a `main` esperando checks que não existem mais. O ruleset recebeu os seis checks
novos (os cinco do template + `Vercel`, na branch padrão e na `feat/dashboard`) e só depois a
proteção clássica foi removida. Ela tinha uma regra que o ruleset não tem, a branch atualizada com
a base antes do merge (`strict`); nenhum outro repositório do padrão usa, e duas configurações para
a mesma proteção foi o que causou o problema.

**Observação**: o Lighthouse local deu performance entre 54 e 82 na mesma página, com a máquina em
load average 12; no CI (PR #90) o mesmo código passou. Performance local não é medida confiável.

---

## 2026-11-22 — Revisão do PR de integração do fichário (#89)

**Contexto**: o CodeRabbit revisou a `feat/dashboard-layout` inteira ao entrar na `feat/dashboard`
e achou sete pontos que as revisões por branch não tinham visto. As correções vieram numa branch
própria (`fix/dashboard-layout-review`).

**Decisão**:

- **A pasta continua aberta com um drawer por cima.** O `end` (casamento exato de endereço) valia
  para as três pastas, e com `/dashboard/equipe/usr_ana` nenhuma aparecia aberta. Agora só
  Reclamações usa `end`, porque o endereço dela, `/dashboard`, é a raiz de todas as outras.
- **As senhas temporárias ficam numa fila.** Uma criação podia terminar com outra senha ainda na
  tela, e a segunda apagava a primeira, que nunca mais apareceria. Cada senha aparece na sua vez.
- **A criação só fecha o drawer que a começou.** As duas pastas de contas são rotas com `key` no
  `<Route>`, mas a `key` não chega ao elemento desenhado: o React reaproveita a mesma instância de
  `TeamRoute`, e o drawer de conta nova continua montado ao trocar de pasta. Uma criação iniciada na
  Equipe, terminada com o drawer de Gestores aberto, voltava um passo e reabria o da Equipe. Cada
  troca de pasta começa um formulário novo, com um número próprio (que também serve de `key`), e a
  criação só fecha o drawer se o formulário aberto ainda for o dela. A primeira versão comparava a
  pasta, e falhava numa ida e volta (Equipe → Gestores → Equipe): achado na segunda rodada (#90).
  Na terceira rodada (#90), as duas guardas (`isOpen` e o formulário aberto) passaram a ser
  atualizadas em `useLayoutEffect`. O `useEffect` roda depois da pintura, e numa navegação (uma
  transition) o React não tem pressa: uma resposta de rede que chegasse nessa brecha leria o drawer
  ou o formulário que acabou de sair da tela. Não há teste para isso: o `act()` dos testes roda o
  commit e os efeitos juntos, a brecha não existe ali, e a prova inversa (voltar ao `useEffect`)
  passa em todos. O que garante é o contrato do React: efeito de layout roda dentro do commit.
- **O redirecionamento de pasta leva os filtros.** Um link colado com filtros, de uma conta que
  mudou de pasta, chega à pasta certa com a mesma busca; o filtro ignora sozinho um lugar que não
  exista lá.
- **Última página vazia: o foco vai para "Não há ações mais antigas."** Quando o total é múltiplo
  de 20, a última página pode vir sem nenhuma ação, e o botão some sem uma linha nova para receber
  o foco.
- **O foco do "carregar mais" só é resgatado, nunca puxado** (segunda rodada, #90). Se a pessoa foi
  para outro controle enquanto a página carregava, o foco fica lá. A pergunta "o foco se perdeu?"
  (no `<body>` ou ainda no botão que disparou a carga) virou `isFocusLost`, em `shared/utils`,
  usada também pelo `useRecoveryFocus`: uma regra, um lugar.
- **As teclas das abas num `switch`**, numa função pura fora do componente, em vez de uma busca num
  objeto literal.
- **O teste "sem número quando falha" espera as consultas terminarem**, e não o nome da pasta, que
  é o mesmo enquanto carrega.

**Alternativas rejeitadas**:

- **Bloquear uma nova conta enquanto a senha anterior não foi anotada**: a janela da senha já é
  modal; o caso só existe quando a criação termina depois de o drawer fechar, e a fila resolve sem
  mudar o fluxo.
- **Remontar a pasta a cada troca (`key` no elemento)**: resolveria a criação, mas perderia o estado
  da lista (filtros digitados, a fila de senhas) ao trocar de pasta.

---

## 2026-11-22 — Histórico de ações na aba Acesso, numa feature própria

**Contexto**: quinta branch do fichário (`feat/dashboard-layout-access-log`). A aba Acesso do drawer
da conta mostrava senha e desativação, mas não o que a pessoa faz no painel. O backend já registra
toda ação de quem está logado (`GET /api/staff-actions`, só admin), paginado por cursor, filtrável
por pessoa (`actorId`) ou por alvo (`targetId`), mas não por tipo de ação.

**Decisão** (produto, aprovada pela Leidejane):

- **O histórico mostra o que a pessoa fez** (`?actorId=`): entradas, saídas, troca de senha, o que
  ela fez nos casos, e as tentativas recusadas de entrar na conta dela (o backend registra o login
  recusado sob a conta tentada). Responde "essa pessoa usa o painel? alguém tentou entrar na conta
  dela?". Mostrar só entradas e saídas não dá: sem filtro por tipo na API, o filtro no navegador
  sobre páginas de 20 deixaria páginas vazias (o mesmo problema do F269).
- **Agrupado por dia, no horário de Brasília**: "Hoje", "Ontem", "19 de novembro de 2026", com a
  hora em cada linha. Auditoria precisa da hora exata; tempo relativo ("há 2 horas") foi
  rejeitado por isso.
- **Selos em palavra e cor**: "Recusada" no login recusado, "Não concluída" em outra recusa da API,
  "Sem permissão" no 403 (que também registra leituras barradas: "Tentou abrir uma área do
  painel").
- **Contas e cidades com nome; casos genéricos.** A API manda só o id do alvo. O drawer entrega um
  dicionário `id → nome` com as contas e as cidades atendidas, ativas **e removidas** (remover uma
  cidade é das ações mais sensíveis, e é justamente quando o nome some da lista ativa). Caso fica
  "Assumiu um caso": a tela não tem nome de caso para dar. Ação que o painel ainda não conhece vira
  "Fez uma ação no painel", nunca a rota crua.
- **"Carregar ações mais antigas"**, não rolagem infinita: o fim da página continua alcançável, e o
  teclado controla quando carregar. Na última página o botão some; o foco vai para a primeira ação
  carregada, num efeito depois da renderização (a Promise do `fetchNextPage` resolve antes de a
  tela mostrar a página).
- **Feature própria, `features/staff-actions`**, porque é outro domínio da API e vai reaparecer no
  histórico do caso (F275). Ela não importa `users`: quem a usa entrega o dicionário de nomes
  (inversão de dependência). `users` importa `staff-actions`, e o contrário criaria um ciclo.
- **`LoadError` foi para `shared/ui`**, com "Tentar de novo" em `UI_CONTENT`: duas features passaram
  a usá-lo (critério de divisão do projeto).
- **O histórico é buscado ao abrir o drawer**, mesmo se a admin só olhar Dados: as abas ficam
  montadas (decisão do drawer). Um pedido pequeno por conta aberta, e a aba já abre pronta.

**Correções pós-review (CodeRabbit, #88)**:

- **O estado vazio também é alvo de foco.** Depois de "Tentar de novo", se o histórico viesse vazio,
  o botão sumia sem um lugar para o foco ir, e ele caía no `<body>`. A mensagem "Nenhuma ação
  registrada ainda." agora fica numa `div` com `tabIndex={-1}`, ligada ao `useRecoveryFocus`, como a
  lista.
- **A linha que recebe o foco depois de "carregar mais" mostra o contorno**, uma exceção à regra de
  2026-11-21 ("tabindex -1 sem contorno"), decidida pela Leidejane. O título do drawer e o conteúdo
  depois de "Tentar de novo" são começos óbvios. A linha nova fica no meio de uma lista longa, e o
  contorno é a única pista de onde o próximo Tab sai (WCAG 2.4.7). Usa `focus-visible`, com o
  contorno por fora da linha: aparece para quem chegou pelo teclado, não para quem clicou.

**Alternativas rejeitadas**:

- **O que fizeram na conta (`?targetId=`)**: responde "quem mexeu nesta conta?", mas não mostra se
  a pessoa usa o painel. Pode virar uma segunda lista depois, se fizer falta.
- **As duas listas na aba**: a aba Acesso ficaria longa no celular, com dois "Carregar mais".
- **Nomes sempre genéricos**: a admin não saberia qual conta ou cidade foi alterada.
- **Buscar o histórico só quando a aba Acesso abre**: economiza um pedido, mas a aba abriria com o
  carregamento, e exigiria montar a aba sob demanda, ao contrário das outras.

---

## 2026-11-21 — Filtros da lista de contas: Estado → Cidade → Busca, na URL

**Contexto**: quarta branch do fichário (`feat/dashboard-layout-filters`). As pastas Equipe e
Gestores listavam todas as contas, sem como achar "quem atende Varginha?" ou a conta de um e-mail.
`GET /api/users` devolve todas as contas numa resposta só, sem paginação. Ela aceita `?role=` e
`?city=&state=` (sempre juntos), mas não filtra só por estado nem busca por texto. (Corrigido em
2026-11-22: a primeira versão desta entrada dizia que a API não filtrava nada.)

**Decisão** (produto, aprovada pela Leidejane):

- **O filtro roda no navegador.** Com dezenas de contas, a lista responde na hora, sem nenhum
  pedido a mais, sobre a lista que a pasta já carregou. O filtro da API não cobre a regra: não tem
  estado sozinho nem busca, e deixa as admins de fora de uma cidade (elas não têm cidades
  marcadas). E nem seria mais leve: o backend (`ListUsersInteractor`) carrega todas as contas e
  filtra na memória do servidor.
- **Os filtros ficam na URL** (`?estado=MG&cidade=Varginha&busca=ana`), como em Cidades atendidas
  (`?situacao=removidas`). Recarregar e compartilhar mantêm o filtro. Os links do drawer (conta e
  conta nova) levam a query junto, e fechar o drawer volta para a mesma lista filtrada.
- **Cada mudança substitui a entrada do histórico.** Voltar sai da lista, em vez de desfazer o
  filtro letra por letra.
- **A busca tem estado próprio, copiado para a URL.** O React Router 7 aplica as mudanças de
  endereço como _transitions_ (`startTransition`), e um campo de texto controlado por uma
  transition pode perder letras. Estado e Cidade são selects: leem direto da URL. Quando a URL
  muda por outro caminho (o cartão da pasta, Voltar), a busca segue a URL, ajustada durante a
  renderização (ver "Correções pós-review").
- **As opções vêm das contas da pasta**: toda escolha devolve pelo menos uma conta. Um estado ou
  uma cidade da URL que nenhuma conta tem (link antigo, digitação) é ignorado.
- **A admin aparece em qualquer cidade.** O filtro responde "quem atende essa cidade?", e a admin
  atende todas (`assignedCities: []` quer dizer todas, não nenhuma).
- **A busca olha nome e e-mail**, sem diferenciar maiúsculas nem acentos (`normalizeForSearch`).
- **Cidade fica desligada até escolher o estado**, com a dica "Escolha o estado primeiro." ligada
  por `aria-describedby`. Trocar de estado zera a cidade.
- **"Mostrando 2 de 4 contas" numa região de status sempre montada** (fora do layout sem filtro):
  uma região que aparece junto com o texto costuma não ser anunciada. "Limpar filtros" devolve o
  foco ao Estado, porque o botão some junto com os filtros.
- **Sem filtros quando a admin está sozinha na pasta**: não há o que filtrar.
- **Uma conta criada fora do filtro não aparece na lista**, mas o aviso "A conta de X foi criada"
  confirma. Os filtros foram escolha da admin, e limpá-los sozinho mudaria a lista sem ela pedir.

**Correções pós-review (CodeRabbit, #86)**:

- **A busca segue a URL quando ela muda de fora.** O estado local só lia a URL ao montar: clicar no
  cartão da pasta com filtros ativos zerava Estado e Cidade, mas a lista continuava filtrada pelo
  texto antigo. O hook guarda o último valor visto da URL e, quando ele muda, compara com o texto
  digitado sem os espaços das pontas: se for diferente, a mudança não veio da digitação, e o campo
  segue a URL. O ajuste é feito durante a renderização (o padrão do React para "estado que
  acompanha uma prop"), não num `useEffect`, que mostraria antes uma lista filtrada pelo texto
  velho.
- **Cada escrita parte da última URL escrita, não dos params da renderização** (achado pelo e2e
  no Firefox, durante essa correção). `setSearchParams(atual => …)` recebe os params da última
  renderização, e não enfileira como o `setState(prev => …)`: escolher o Estado e digitar logo
  em seguida apagava o Estado. O hook guarda a última URL escrita num ref, que cada renderização
  nova (inclusive uma mudança de fora) atualiza num efeito.

**Alternativas rejeitadas**:

- **Filtros só em memória**: recarregar, compartilhar ou voltar do drawer zerariam o filtro.
- **Usar `?city=&state=` da API**: um pedido a cada escolha, para um resultado que a lista já
  tem; e a cidade deixaria as admins de fora. Estado sozinho e busca continuariam no navegador.
- **Opções de todas as cidades atendidas**: mostraria cidades sem nenhuma conta (resultado vazio)
  e pediria mais uma consulta.
- **A admin só aparece com a cidade marcada na conta**: esconderia quem de fato atende a cidade.
- **Esconder os filtros atrás de um botão "Filtrar" no celular**: um toque a mais sem ganho com
  poucas contas por pasta. Volta à mesa quando as listas crescerem.
- **`useTransitions={false}` no roteador**: resolveria o campo de texto, mas mudaria todas as
  navegações do site por causa de um campo.

---

## 2026-11-21 — Drawer da conta e da conta nova, com endereço por pasta

**Contexto**: terceira branch do fichário (`feat/dashboard-layout-drawer`). A conta abria numa
página própria (`/dashboard/equipe/:userId`, com trilha de navegação), e "Nova conta" abria um
formulário embaixo do título da lista. O protótipo aprovado pede que tudo abra num drawer, com
abas. Quatro escolhas de produto foram feitas pela Leidejane antes do layout: um endereço por
pasta, painel lateral, papel restrito pela pasta e "Nova conta" também no drawer.

**Decisão**:

- **O drawer é uma rota filha da lista.** `/dashboard/equipe/:userId`, `/dashboard/equipe/nova`
  e os mesmos em `/dashboard/gestores`. A `TeamPage` tem um `<Outlet>`, e o drawer é desenhado por
  cima dela. Recarregar mantém o drawer, Voltar fecha, e o link pode ser compartilhado. O segmento
  `nova` é estático, então o React Router o prefere a `:userId`.
- **Uma conta aberta na pasta errada muda de endereço** (`<Navigate replace>`): um link antigo de
  gestor em `/equipe` vai para `/gestores`, e trocar o papel de alguém no drawer leva o drawer
  junto para a outra pasta.
- **Fechar volta um passo quando a lista abriu o drawer, e substitui o endereço quando não.** O
  link da lista passa `state: { fromList: true }`. Sem isso, fechar com `navigate(-1)` um drawer
  aberto por link colado tiraria a pessoa do site, e fechar com `navigate(lista)` deixaria o
  drawer de volta no Voltar.
- **`<dialog>` nativo com `showModal()`**: o navegador deixa a página de trás inerte, prende o Tab
  e trata o Escape. O Tab passa pelos controles do próprio navegador (barra de endereço) ao dar a
  volta, mas nunca chega à lista. Os diálogos de senha e de confirmação abrem por cima, na ordem do
  _top layer_.
- **Ao abrir, o foco vai para o título**, não para o ✕: o conteúdo é longo e é anunciado pelo nome
  (padrão de diálogo do WAI-ARIA). Na conta nova, o formulário toma o foco para o campo Nome: o
  drawer abre num `useLayoutEffect`, antes dos efeitos dos filhos.
- **A barra de rolagem da página some com um diálogo modal aberto** (`html:has(dialog:modal)` com
  `overflow: hidden`, no `index.css`, para todos os modais). Achado no e2e: no WebKit com barra de
  rolagem fixa, a barra da página continuava atrás do drawer e ele ficava 10px mais estreito
  (380px num celular de 390). A roda do mouse não era o problema: nos três motores, ela já não
  rolava a página por trás de um modal nativo (testado sem a regra).
- **Clicar fora não fecha.** Um clique sem querer na área escura apagaria o que foi digitado. Fecha
  pelo ✕, pelo Escape, pelo "Cancelar" e pelo Voltar.
- **Abas Dados / Acesso**, no padrão de abas do WAI-ARIA (setas, Home/End, um só tab na ordem do
  Tab). O painel escondido continua montado (`hidden`), para o formulário de Dados não perder o que
  foi digitado quando a pessoa olha Acesso.
- **O papel vem da pasta.** Equipe oferece só assistente e administração; Gestores cria sempre
  gestão de saúde, mostrada como texto (`FixedRole`, a mesma peça do "você não pode trocar o
  próprio papel"). A conta nova sempre aparece na lista onde foi criada. Editar continua
  oferecendo todos os papéis: promover alguém de uma pasta para outra é uma decisão válida.
- **A senha temporária fica na lista, não no drawer.** A conta é criada, o drawer fecha e a lista
  mostra a senha uma vez. Ela passa por uma função do contexto da pasta (`onAccountCreated`), nunca
  pelo `state` da navegação, que fica guardado no histórico do navegador.
- **`Drawer` e `Tabs` em `shared/ui`**, com uma feature só usando: são peças de interface sem
  domínio, como o `ConfirmDialog`, e o drawer da reclamação (Resumo / Conversa / Tratar) já está
  decidido no protótipo.
- **O contorno de foco global não vale para `tabindex="-1"`.** A regra `*:focus-visible` do
  `index.css` fica fora de qualquer `@layer` e por isso vence o `focus:outline-none` do Tailwind,
  que fica numa camada (ver TROUBLESHOOTING). Elementos com `tabindex="-1"` recebem foco por código,
  para o leitor de tela anunciar onde a pessoa chegou (o título do drawer, o conteúdo depois de
  "Tentar de novo"), e não são controles. Exceção: a linha do histórico depois de "carregar mais"
  (ver 2026-11-22, histórico).

**Correções pós-review (CodeRabbit, #85)**:

- **O redirecionamento de pasta acontece num efeito, com o drawer ainda desenhado.** Devolver
  `<Navigate>` no render tirava o drawer da tela por um instante, e a outra pasta montava um
  formulário novo: a mensagem "salvo" e o aviso de casos fora do alcance se perdiam quando a
  admin trocava o papel de alguém. Com a árvore no lugar, o React reaproveita o formulário e o
  aviso vai junto, já numa região de status existente (que o leitor de tela anuncia).
- **A conta nova usa `mutateAsync`.** Os callbacks passados ao `mutate()` não rodam se o
  formulário sair da tela, e o drawer pode ser fechado enquanto a conta é criada: a conta existiria
  sem a senha temporária ter sido mostrada. A senha chega à lista mesmo com o drawer já fechado; o
  drawer só fecha se ainda estiver aberto (senão voltaria um passo a mais no histórico). Só se perde
  se a admin sair das pastas de contas (para o Início ou Cidades) antes da resposta, e aí "Gerar
  nova senha" resolve. Trocar entre Equipe e Gestores não perde: as duas pastas compartilham a
  mesma instância (corrigido em 2026-11-22; ver a revisão do #89).
- **O título da pasta volta à aba quando o drawer fecha.** O `useDocumentMeta` não restaura nada
  ao desmontar, e o efeito da lista não rodava de novo. A lista põe o título num componente
  (`FolderTitle`) montado só quando não há drawer. Por isso cada drawer dá o próprio título:
  o da conta ("Ana Souza · Equipe") e o da conta nova ("Nova conta · Gestores"), ambos com
  `noindex`. Antes, o drawer da conta nova herdava o da pasta; tirar essa herança deixava
  `/nova` aberto direto com o título de index.html (achado na segunda rodada do review).
- **O formulário da conta nova tem `key={group}`.** Não achei um caminho de navegação que leve de
  uma pasta à outra com o drawer aberto (a página atrás fica inerte), mas, se acontecer, o
  formulário recomeça com o papel da pasta nova em vez de guardar o da anterior.

**Alternativas rejeitadas**:

- **Só `/equipe/:id` para todas as contas**: a URL diria "equipe" enquanto a tela mostra Gestores.
- **Modal centralizado**: cobre a lista inteira e fica apertado para um formulário longo com abas.
- **Drawer só em memória** (já rejeitado no protótipo): recarregar e Voltar não funcionariam.
- **Sugerir o papel, mas deixar trocar**: uma conta de gestor criada na Equipe sumiria da lista
  onde foi criada.
- **Senha temporária no `state` da navegação**: ficaria no histórico do navegador.
- **Prender o Tab também fora da página** (com um `useFocusTrap` além do `<dialog>`): o navegador
  já impede o Tab de chegar à lista, e tirar a barra de endereço de quem usa só teclado é pior.

---

## 2026-11-19 — CodeRabbit: `.coderabbit.yaml` revisa PRs para qualquer branch

**Contexto**: o CodeRabbit pulou o #79 ("Review skipped: auto reviews are disabled on base/target
branches other than the default branch"). O repositório não tinha `.coderabbit.yaml`, e o padrão do
CodeRabbit só revisa PRs para a `main`. Como o painel é feito em branches guarda-chuva
(`feat/dashboard`, `feat/dashboard-layout`), a maior parte dos PRs ficava sem revisão automática.
O padrão de todo repositório já previa a revisão nas branches de integração, mas ninguém tinha
criado o arquivo aqui.

**Decisão**: `.coderabbit.yaml` na raiz, com `reviews.auto_review.base_branches: ['.*']` (regex:
qualquer branch de destino) e `reviews.profile: chill`, o estilo que o próprio CLI do CodeRabbit
gera como base. A linha `$schema` liga a validação e o autocompletar no editor. O arquivo passou
no `coderabbit config validate`.

**De onde o arquivo é lido (achado do CodeRabbit no #81)**: com a _Configuration source_ padrão
(`Auto`), o CodeRabbit lê o `.coderabbit.yaml` da branch de origem do PR, não da `main`, quando o
PR é de uma branch do próprio repositório e de autora confiável (no GitHub: dona, colaboradora ou
quem tem permissão de escrita) ([docs](https://docs.coderabbit.ai/configuration/branch.md)). Um PR
cuja branch não tem o arquivo segue sem revisão para destinos fora da `main`. PRs de fork e de
autores não confiáveis leem do commit base, ou seja, da branch de destino: se ela ainda não tem o
arquivo, a revisão é pulada mesmo que o fork o tenha adicionado; se ela já tem, o PR é revisado
com a configuração dela, e o arquivo do fork, ausente ou alterado, é ignorado. É segurança: um
estranho não escolhe como o repositório é revisado. Como o repositório é público, isso vale para contribuições
externas que apontem para uma guarda-chuva antes de ela ser sincronizada. Fica no `Auto`: o arquivo chega às guarda-chuvas
pelas sincronizações com a `main`, que já acontecem por dependências e CI, e as branches do painel
nascem delas. A opção _Default branch_ (ler sempre da `main`) foi rejeitada pelo mesmo motivo da
interface web: seria uma regra fora do repositório. Até a sincronização, um PR afetado pode pedir
revisão manual (`@coderabbitai review`).

**Alternativas rejeitadas**:

- **Listar as branches (`^feat/dashboard$`, `^feat/dashboard-layout$`)**: cada nova guarda-chuva
  exigiria editar o arquivo, e esquecer significaria PRs sem revisão de novo.
- **`^feat/`**: deixaria de fora PRs para branches `fix/` ou `chore/` de integração.
- **Configurar pela interface web do CodeRabbit**: funciona, mas fica fora do repositório, sem
  histórico nem revisão.
- **`profile: assertive`**: mais comentários, muitos de preferência. Como cada achado passa por
  triagem antes de virar mudança, o volume extra seria ruído.
- **Copiar o `.coderabbit.yaml` do `generate-certificate-frontend`**: as chaves dele
  (`review:`, `coding_guidelines:`, `feedback:`) não existem no schema e são ignoradas em
  silêncio.

---

## 2026-11-14 — Auditoria: Dependabot destravado (`@lhci/cli` 0.16, `markdownlint-cli` removido)

**Contexto**: as execuções do Dependabot na `main` falhavam desde 12/11 com
`security_update_not_possible`. Havia 7 alertas abertos, todos de ferramentas de desenvolvimento
(nada vai para o navegador): `basic-ftp`, `extract-zip` ×2, `minimatch`, `js-yaml`, `smol-toml` e
`katex`. O Dependabot só sabe subir a dependência **direta**; aqui os pacotes vulneráveis estavam
fundo na árvore, presos pela faixa de versão do pacote do meio. Para o `basic-ftp`, ele dizia que a
maior versão possível era a 6.2.3, e a corrigida é a 6.2.4.

**Decisão**:

- **`@lhci/cli` 0.15 → 0.16.1**: traz o Lighthouse 13 e o puppeteer 25, cujo `@puppeteer/browsers`
  trocou o `extract-zip` pelo `modern-tar`. Os dois alertas do `extract-zip`, que não tinham
  correção publicada, somem. Com isso saem também o `auditConfig.ignoreGhsas`, a exceção aceita na
  auditoria de 2026-10-22. O CI não usa esta dependência (roda a `treosh/lighthouse-ci-action`, que
  traz o próprio Lighthouse); ela serve ao `pnpm lighthouse` local, que foi rodado com a
  configuração do projeto: 12 execuções, todas as metas de nota passando.
- **`markdownlint-cli` removido**: não tinha script, passo no CI, hook nem configuração. Entrou num
  "update dependencies" em janeiro e nunca foi usado. Ele trazia o `js-yaml` 5.2, o `smol-toml` 1.7
  e o `katex` 0.16. Se um dia o projeto quiser lint de Markdown, ele volta com configuração e passo
  no CI.
- **Overrides com faixa fechada (`^`)**: `basic-ftp@<6.2.4` → `^6.2.4` (o `proxy-agent` ainda é
  peer do puppeteer) e `minimatch@>=7.0.0 <11.0.1` → `^11.0.1` (o `typescript-eslint`, o Lighthouse e
  o plugin do Sentry pedem a 10, e não existe 10.x corrigida). Os dois overrides antigos, com `>=`
  aberto, saíram: um `>=` deixaria o pnpm pular para uma major nova sem ninguém perceber.
- **Overrides mortos removidos**: `tmp` (o pacote saiu da árvore) e `uuid` (o `@lhci/cli` 0.16 já
  pede `^14.0.3`). O `chromium-bidi>zod` fica: o `chromium-bidi` ainda aceita a 4.6.5.

- **Node 22.19+ (correção pós-review, CodeRabbit)**: o `@lhci/cli` 0.16 e o Lighthouse 13 declaram
  `engines.node: ">=22.19.0"`, e o projeto declarava `>=20.0.0`, com o CI em Node 20. O CI passou
  porque o pnpm não barra `engines` por padrão e porque ele nem usa esse pacote, mas o
  `pnpm lighthouse` quebraria em Node 20. O CodeRabbit sugeriu voltar para o 0.15, o que traria de
  volta os 2 alertas `high` do `extract-zip` (sem correção) e a exceção no `ignoreGhsas`. A escolha
  foi o contrário: **o Node 20 está sem suporte (EOL) desde 30/04/2026**, sem correções de
  segurança. `engines.node` passou para `>=22.19.0`, e os dois jobs do CI para `node-version: 22`.
  Isso também suspende a restrição que travou o `@commitlint/cli` na série 20 e o `lint-staged` no
  16 (entradas de 2026-10-22 e do commitlint). Subir esses dois fica para uma branch própria (o
  `lint-staged` 17 ainda pede Node 22.22.1).

**Resultado**: `pnpm audit` com 1 aviso, contra 8 antes. ESLint (com o `minimatch` 11 por
baixo), tipos, testes e build verdes.

**Fica para outra branch**: o `glob` 13 (moderado), via `@sentry/vite-plugin` 5.4.1. A correção
pede o plugin 11, um salto de major. Esse plugin só roda no build de produção, quando há
`SENTRY_AUTH_TOKEN`, e um erro nele derrubaria o deploy de produção. Por isso precisa de uma branch
própria, com validação controlada antes do merge. O CI só barra a partir de `high`, e o
Dependabot não listou esse aviso.

**Validação do plugin 11 (correção pós-review, CodeRabbit)**: o plano anterior era testar num
deploy de preview com o token. Isso não exercita o plugin: no preview, `VERCEL_ENV === 'preview'`
faz `resolveSentryBuild` devolver `null` (entrada de 2026-11-05), o plugin fica fora do build e o
deploy passa sem ter testado nada. A validação é um build local de produção, fora da Vercel:

1. `NODE_ENV=production`, com `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` e `SENTRY_PROJECT` reais e
   `VITE_APP_VERSION=validation-<sha curto>`, para a release de teste não se confundir com as
   reais;
2. `pnpm build` e conferir: o log do plugin mostra a release criada e o upload dos source maps; a
   release `validation-…` aparece no Sentry com os arquivos; nenhum `.map` sobra em `dist/`;
3. apagar a release `validation-…` no Sentry.

Os previews continuam sem release, como decidido em 2026-11-05.

**Alternativas rejeitadas**:

- **Override também para o `katex`, o `js-yaml` e o `smol-toml`**: manteria uma ferramenta que
  ninguém usa só para remendar as dependências dela.
- **Dispensar os alertas no GitHub como "risco tolerável"**: havia correção para todos.

---

## 2026-11-12 — Pastas da admin: Reclamações, Equipe e Gestores como rotas

**Contexto**: segunda branch do fichário (`feat/dashboard-layout-folders`). A admin passa a ver
três pastas no topo das páginas de trabalho. A lista de contas, que juntava equipe e gestores, é
dividida em duas.

**Decisão** (aprovada pela Leidejane):

- **Cada pasta é uma rota**: Reclamações em `/dashboard`, Equipe em `/dashboard/equipe` e Gestores
  em `/dashboard/gestores` (nova). Pela mesma razão do drawer com URL: recarregar mantém a pasta,
  Voltar funciona, e o link de cada uma pode ser compartilhado. As pastas são links num `<nav>`
  ("Pastas do painel"), com `aria-current="page"` na aberta.
- **Rota-layout `PanelFoldersLayout`**: a rota pai desenha as pastas, e o `<Outlet>` desenha a
  página. Nenhuma página sabe que as pastas existem. Ela repassa o contexto do `<Outlet>`, porque
  as páginas leem a pessoa logada dele. A conta (`/dashboard/equipe/:userId`) e as Configurações
  ficam fora dela: são detalhe e cadastro, não pastas.
- **Só a admin vê as pastas.** Assistente e gestor veem a página de reclamações sozinha, e **não
  disparam `GET /api/users`**, que a API recusa para eles (403). O teste confere as requisições.
- **Números que pedem ação**: Reclamações mostra as em aberto. Equipe e Gestores mostram as contas
  **ativas**: desativadas e quem ainda não entrou ficam na lista, mas fora do número.
- **Sem requisição a mais**: as contagens das contas saem de `useActiveAccountCounts`, um `select`
  sobre a mesma query da lista. As das reclamações reaproveitam a query da página inicial. Mesma
  chave, mesmo cache.
- **Quem é Equipe e quem é Gestor mora em `users`** (`data/accountGroups.ts`: `GROUP_ROLES`,
  `GROUP_ROUTES`, `groupOf`). Equipe = administração e assistentes; Gestores = gestores. O painel
  lê as contagens pelo `index.ts` de `users`, criado agora como a API pública da feature.
- **Uma página, dois grupos**: `TeamPage` e `AccountList` recebem o `group`. Título, introdução e
  texto de lista vazia vêm de `USERS_CONTENT.groups`. "Vazia" passou a ser "ninguém além de você",
  regra que serve aos dois grupos: na Equipe a admin sempre aparece; em Gestores, nunca.
- **A trilha da conta volta à pasta certa**: um gestor mostra "Gestores › Bruno Lima".
- **"Equipe" saiu do menu lateral**: as pastas substituem o item. "Início" fica apagado em Equipe
  e em Gestores, porque a pasta aberta já mostra onde a pessoa está.
- **No celular, uma pasta por linha**: nome à esquerda, número à direita, 56px de altura. As três
  lado a lado (o layout aprovado primeiro) não cabiam: "Reclamações" precisa de 101px, e a pasta
  tinha 90px numa tela de 390px e 67px numa de 320px. O defeito só apareceu medindo o texto
  (`scrollWidth` maior que `clientWidth`), e foi mostrado antes de o layout mudar. O e2e confere,
  em 320 e 390px, uma pasta por linha e nenhum texto estourando. Do `sm` em diante, ficam lado a lado.
- **Cores**: roxo da marca (Reclamações), `teal-700` (Equipe) e `amber-700` (Gestores), com texto
  branco na pasta aberta, todos com contraste de 5,0:1 ou mais. As classes são escritas por
  inteiro numa tabela, porque o Tailwind só gera as classes que encontra literalmente no código.

- **Imports pela API pública do `auth`**: `panel` e `users` passaram a importar de `@features/auth`
  (`AUTH_ROUTES`, `useSignOut`, `RequirePanelSession`, `SessionUser`, `UserRole`), nunca das
  pastas internas. `App.tsx` e `main.tsx` continuam apontando para os arquivos: são a raiz de
  composição, já conhecem todas as features, e importar o barril ali poderia levar código do
  painel ao pacote inicial do site público. Os fixtures de teste também ficam como estão.

**Alternativas rejeitadas**:

- **Pastas como botões que trocam o conteúdo**: recarregar voltaria à primeira pasta, e Voltar
  sairia do painel.
- **Criar já o componente de abas em pasta**: sem nenhum uso nesta branch, seria código morto. Ele
  nasce no drawer (branch 3), com o primeiro consumidor. A ordem das branches mudou por isso:
  pastas → drawer → filtros → histórico de acesso.
- **Cada página desenhar as pastas**: repetiria o mesmo bloco em três lugares.
- **No celular, lado a lado só com o número, ou numa faixa com rolagem lateral**: a primeira ainda
  estourava em 320px, a menos que a fonte caísse abaixo de 16px; na segunda, a terceira pasta
  ficaria escondida para quem não desliza.

---

## 2026-11-12 — Casca do painel: sidebar escura, grupo Configurações e pílula da pessoa

**Contexto**: primeira branch do fichário (`feat/dashboard-layout-shell`). Troca só a moldura:
sidebar, cabeçalho e menu do celular. O conteúdo das páginas continua como estava.

**Decisão**:

- **Sidebar no roxo da marca (`purple-deep`)**, arredondada e solta do canto. Ela leva o logo, o
  menu e "Sair" no rodapé. O protótipo usava um azul-marinho, mas o logo tem letras quase brancas e
  foi desenhado para o roxo. Fundo da página: o token novo `panel-canvas` (`#e9edf5`), para os
  cartões brancos se destacarem.
- **Um `PanelSidebar` para os dois lugares**: a sidebar do desktop e o menu do celular usam o mesmo
  componente. Um item novo de menu entra num lugar só. No menu do celular o logo fica escondido,
  porque a barra de cima já mostra um.
- **Grupo "Configurações"**: cada item de `PANEL_NAV_ITEMS` tem um `group` (`main` | `settings`), e
  `navItemsFor(role, group)` filtra pelos dois. O rótulo dá nome à lista por `aria-labelledby`. O
  grupo some quando o papel não tem nenhum item nele (assistente e gestor).
- **Id do rótulo com `useId`**: o menu é desenhado duas vezes. Com um id fixo, as duas listas
  apontariam para o rótulo da primeira cópia. O nome lido continuaria certo, mas o HTML ficaria
  inválido. A prova inversa mostrou que o teste antigo não pegava isso, e o teste passou a exigir
  que cada lista aponte para um rótulo único, dentro da própria cópia.
- **Um só `<header>` (banner)**: no celular, é a barra escura com ☰, logo e iniciais. No desktop,
  é só a pílula da pessoa no canto direito, numa linha própria, acima do título da página. Assim
  ela não disputa espaço com botões como "Nova conta".
- **Iniciais (`initialsOf`) com `aria-hidden`**: o leitor de tela lê o nome completo, ao lado.
- **Tamanhos**: os itens de menu têm 40px e 14px a partir de `lg`, onde se usa mouse. No celular,
  continuam com 48px e 16px. Ajuste da Leidejane na branch das pastas: os textos pequenos da casca
  (nome e papel na pílula e no menu, rótulo "Configurações") também passaram a ter 16px no celular
  (`text-base`) e só diminuem a partir de `lg`, seguindo a regra de 16px mínimos no celular.

**Alternativas rejeitadas**:

- **Pílula na linha do título** (como no protótipo): economiza uns 60px, mas cada página precisaria
  reservar espaço para ela ao lado dos próprios botões.
- **Deixar as páginas delicadas nesta mesma branch**: misturaria moldura e conteúdo num PR só. Cada
  tela ganha a escala nova na branch dela.

---

## 2026-11-12 — Painel em fichário: protótipo aprovado e divisão em branches

**Contexto**: o painel cresceu tela por tela (início, equipe, conta, cidades), cada uma com o seu
desenho. Antes de construir Reclamações, a Leidejane propôs reorganizar tudo como um fichário. O
protótipo foi feito e iterado no Claude (artifact "Fichário"), com referências visuais do
Pinterest, até ser aprovado.

**Decisão** (produto, aprovada pela Leidejane):

- **A admin trabalha em três pastas**: Reclamações, Equipe e Gestores, cada uma com a sua
  contagem e a sua cor. Assistente e gestor não têm as pastas: veem direto as reclamações das suas
  cidades.
- **Cada situação é uma aba em forma de pasta** ("Em aberto", "Em andamento"...). Só as
  novidades levam a bolinha vermelha com o número. Estar em "Em aberto" já diz que é preciso agir.
- **Filtros dentro do painel da aba**: Estado → Cidade (desligada até escolher o estado) → Pessoa
  → Busca. A lista é uma tabela que vira cartões no celular.
- **Tudo abre num drawer, com uma tarefa por aba**:
  - Reclamação: Resumo / Conversa / Tratar (1. classificar, 2. atualizar a situação) / Histórico
    (só admin).
  - O gestor não vê a conversa do WhatsApp: o Resumo dele mostra só o que a equipe enviou.
  - Pessoa: Dados / Acesso.
- **O drawer tem endereço**: `/dashboard/equipe/:userId` abre a lista com o drawer por cima.
  Recarregar mantém o drawer aberto, Voltar fecha, e o link pode ser compartilhado.
- **Configurações num grupo próprio no menu**: Cidades atendidas, e depois Classificações e
  Locais de ocorrência (por cidade), cadastrados pela admin.
- **Visual delicado**: texto de 14px e controles de 38 a 40px no desktop. No celular, 16px e 48px
  (zoom do iOS e alvo de toque, WCAG 2.2).

**Ordem das branches** (guarda-chuva `feat/dashboard-layout`, a partir de `feat/dashboard`):

1. `feat/dashboard-layout-shell`: a casca.
2. `feat/dashboard-layout-folders`: as três pastas da admin, como rotas.
3. `feat/dashboard-layout-drawer`: o drawer da pessoa com URL e as abas em pasta (Dados / Acesso).
   Reaproveita `AccountDetailsForm`, `PasswordSection` e `AccessSection`.
4. `feat/dashboard-layout-filters`: Estado → Cidade → Busca na lista.
5. `feat/dashboard-layout-access-log`: o histórico na aba Acesso (`GET /api/staff-actions`).

(Ordem revista em 2026-11-12, na entrada "Pastas da admin".)

Reclamações vem depois, noutra guarda-chuva, porque depende do backend: filtro por cidade (F269),
assistente mudando a situação (F273), cadastros de classificação e local (F271, F272), editar a
classificação (F270), registro do que mudou (F275) e novidades do gestor (F274). Os itens estão no
`docs/flows/FINDINGS.md` do faladoria-backend.

**Alternativas rejeitadas**:

- **Terminar o painel no desenho antigo e mudar depois**: cada tela nova seria refeita.
- **Drawer só em memória**: recarregar fecharia o drawer, Voltar sairia da tela, e o link da conta
  (`/dashboard/equipe/:userId`), que já existe, deixaria de funcionar.

---

## 2026-11-06 — Upload de source maps só no build da Vercel

**Contexto**: havia dois caminhos para enviar source maps ao Sentry: o plugin do Sentry no build
da Vercel e um passo do CI (`getsentry/action-release`) que enviava o `dist/` do build do próprio
CI. O passo do CI nunca rodou (o repositório não tem os segredos do Sentry) e, desde a entrada de
2026-11-05, esse build nem gera `.map`.

**Decisão**: removidos do `ci.yml` os passos "Check Sentry configuration" e "Upload source maps to
Sentry". O envio fica só no build de produção da Vercel.

**Por quê**:

- O site no ar é o build da Vercel. O Sentry casa cada erro com o source map pelo debug ID gravado
  no bundle; os mapas de um build do CI, que é descartado, nunca casariam com um erro real.
- Ativar o passo exigiria o `SENTRY_AUTH_TOKEN` também nos segredos do GitHub — a mesma credencial
  guardada em dois lugares sem necessidade.
- Um passo que nunca roda, mas parece fazer o envio, engana quem lê o workflow.

**Quando revisitar**: se o deploy passar a sair do próprio CI (`vercel deploy --prebuilt`), o build
do CI vira o de produção e o envio volta a fazer sentido lá — e sai do build da Vercel.

---

## 2026-11-05 — Release do Sentry: commit real e só em produção

**Contexto**: o Sentry mandava e-mail de "deploy" a cada build de preview da Vercel (inclusive PRs
do Dependabot), com a release chamada literalmente `$VERCEL_GIT_COMMIT_SHA`. A variável
`VITE_APP_VERSION` tinha sido cadastrada na Vercel com esse texto, mas a Vercel não expande
`$VAR` dentro do valor de outra variável — todo build caía na mesma release.

**Decisão**: a regra saiu do `vite.config.ts` para a função pura `resolveSentryBuild`
(`src/shared/lib/sentryBuild.ts`), com testes:

- release = `VITE_APP_VERSION` (se definida) ou `VERCEL_GIT_COMMIT_SHA`, variável de sistema da
  Vercel; sem nenhuma, o plugin detecta o commit pelo git.
- `VITE_APP_VERSION` com uma referência `$VAR`/`${VAR}` não expandida conta como ausente: o
  defeito original volta se alguém cadastrar a variável assim de novo (achado do CodeRabbit no
  PR #71, generalizado para qualquer referência, não só `$VERCEL_GIT_COMMIT_SHA`).
- `VERCEL_ENV === 'preview'` não cria release nem envia source maps.
- source maps só são gerados quando o plugin vai enviá-los (ele apaga os `.map` depois do
  upload; sem ele, o build publicaria esses arquivos).

**Pendência** (resolvida em 2026-11-06, ver entrada "Upload de source maps só no build da Vercel"): o passo "Upload source maps to Sentry" do CI ficava sem `.map` para enviar.

---

## 2026-10-31 — Equipe: nova senha, desativar e reativar na página da conta

**Contexto**: a página da conta (`/dashboard/equipe/:userId`) ganha as ações que faltavam.
`POST /api/users/:id/reset-password` gera uma senha temporária nova, que só vem nessa resposta, e
encerra as sessões abertas da pessoa. `POST /api/users/:id/deactivate` encerra as sessões e bloqueia
o login; os casos em andamento **continuam com a pessoa**. `.../reactivate` devolve o acesso com a
mesma senha. A API recusa desativar a própria conta, mas **aceita** gerar senha para a própria conta
e para uma conta desativada.

**Decisão** (regras e UX aprovadas pela Leidejane):

- **Duas seções novas**, "Senha" e "Acesso ao painel", abaixo de "Dados da conta", cada uma um
  `<section>` com título (`AccountSection`).
- **Gerar nova senha pede confirmação** ("A senha atual deixa de valer, e as sessões abertas da
  pessoa são encerradas na hora."). Depois, o mesmo `TemporaryPasswordDialog` da criação, com o
  título "Nova senha gerada": mostrada uma vez, só no estado da tela, descartada ao fechar.
- **Conta desativada não recebe senha nova**: "Reative a conta para gerar uma nova senha." A API
  aceitaria, mas a senha não serviria, porque o login continua recusado.
- **Na própria conta, nada de gerar senha nem desativar**: gerar derrubaria a própria sessão, e a
  API recusa desativar. A seção Senha leva a "Trocar a minha senha" (`/dashboard/trocar-senha`).
  Para isso, `features/auth/index.ts` passou a exportar `AUTH_ROUTES` (regra de imports entre
  features).
- **Só desativar pede confirmação**, e ela diz quantos casos em andamento continuam com a pessoa.
  Reativar só devolve o acesso e pode ser desfeito: é direto, com anúncio.
- **Senha temporária vencida**: a seção Senha avisa por que gerar outra.
- **Texto do diálogo da senha**: "cria a própria senha no primeiro acesso" virou "ao entrar". O
  texto antigo não valia para uma senha refeita, e o novo serve aos dois casos.
- **"Já estava desativada / ativa"** (outra admin agiu antes): a lista é buscada de novo também no
  erro, e a mensagem diz que a página foi atualizada.
- **`NO_ACTIVE_ADMIN_LEFT` ao desativar** tem texto próprio: a conta continua ativa, **mas as
  sessões dela caíram**. O texto genérico ("Nada foi alterado") seria falso aqui.
- **Foco sem código extra**:
  - as confirmações começam em "Cancelar" (`ConfirmDialog`);
  - ao fechar, o foco volta a quem abriu o diálogo;
  - "Desativar" e "Reativar" são o mesmo `<Button>` nos dois lados de um `? :`. O React reaproveita
    o elemento e só troca o texto, então o foco fica nele. A prova inversa mostrou que um
    `returnFocusRef` e um efeito de foco que eu tinha escrito não mudavam nada. Foram removidos como
    código morto, e o e2e confere o foco nos navegadores reais.
- **Peças**: `storeSavedUser` (a conta salva entra na lista na hora, e a lista é buscada de novo),
  usada pela edição e pelo acesso. No `userErrorMessage`, uma tabela de textos fixos por `code`
  substituiu o `switch`, que tinha passado do limite de complexidade.

**Alternativas rejeitadas**:

- **Gerar senha sem confirmar**: um clique por engano tira alguém do painel no meio do trabalho.
- **Confirmar também o reativar**: um passo a mais numa ação de baixo risco e reversível.
- **Botão de confirmar não vermelho para nova senha**: exigiria uma variante nova no `ConfirmDialog`
  compartilhado. O vermelho cabe, porque a ação derruba as sessões da pessoa.

---

## 2026-10-30 — Equipe: editar uma conta numa página própria

**Contexto**: a administração precisa corrigir uma conta: o nome, o papel e as cidades. A API
(`POST /api/users/:id/update`) recebe só o que muda e **substitui** a lista de cidades. Ela recusa
o e-mail (é o login), recusa que alguém troque o próprio papel (`CANNOT_CHANGE_OWN_ROLE`) e
responde `complaintsOutOfReach`: quantos casos em andamento continuam com a pessoa sem que o novo
papel e as novas cidades permitam tratá-los. A mudança é salva mesmo assim. Não há rota para ler
uma conta só.

**Decisão** (regra de negócio e UX aprovadas pela Leidejane):

- **Regra: uma conta que vira administração perde as cidades.** A tela envia
  `{ role: 'admin', assignedCities: [] }`. A administração vê todas as cidades: as cidades
  guardadas não teriam efeito e poderiam voltar desatualizadas se o papel mudasse de novo (com uma
  cidade que deixou de ser atendida, a API recusaria salvar). **O aviso vem antes de salvar**: ao
  marcar Administração, o campo de cidades dá lugar a "Ao salvar, Varginha/MG, Lavras/MG saem desta
  conta". Questão aberta em 2026-10-28 no BACKLOG.md e fechada aqui.
- **Uma página por conta** (`/dashboard/equipe/:userId`), aberta pelo "Editar" de cada linha da
  lista ("Editar a conta de Ana Souza" para o leitor de tela). A conta tem endereço próprio, o
  Voltar do navegador funciona, e a página tem espaço para "nova senha" e "desativar" no próximo PR
  sem mudar a lista.
- **A conta vem da lista** (`useUser` = a consulta da lista com `select`). Aberta a partir da lista,
  aparece na hora, e a lista é buscada de novo ao mesmo tempo.
- **Só vai para a API o que a pessoa mudou, medido contra a conta como o formulário começou**, não
  contra a cópia mais nova. Comparar com a mais nova faria o valor antigo de um campo que outra
  admin acabou de mudar parecer uma mudança, e salvar desfaria a dela (_lost update_). Uma cópia
  mais nova só substitui o formulário enquanto nada foi digitado. Nada mudou: "Nada foi
  alterado.", sem chamada.
- **E-mail como texto, com o motivo** ("O e-mail é o login e não pode ser trocado. Para corrigir,
  desative esta conta e crie outra."), não um campo desligado.
- **Na própria conta, o papel aparece como texto, com o motivo**, em vez de rádios desligados: um
  controle desligado parece quebrado; o texto explica.
- **Cidade que deixou de ser atendida** continua como etiqueta, marcada "(deixou de ser atendida)"
  em âmbar, e removível: sem tirá-la, a API recusa salvar. O aviso "sem cidades atendidas" só
  aparece quando a conta também não tem cidade, senão ele esconderia as etiquetas.
- **Casos fora do alcance**: depois de salvar, um `StatusMessage` com `tone='warning'`, sempre na
  página, para ser anunciado.
- **Peças divididas entre criar e editar**: `accountFields` (nome, papel, cidades e a regra "pelo
  menos uma cidade, menos para admin"), `fieldOfApiError` (o campo de cada `code`) e `LoadError`
  (erro com "Tentar de novo", da lista e da página).
- **Alvo de toque de 48px** nos links de texto da página (trilha "Equipe" e "Voltar para a
  equipe"), com `::after`, como no × das etiquetas.

**Alternativas rejeitadas**:

- **Guardar as cidades de quem vira admin**: dado sem efeito, que volta desatualizado.
- **Editar dentro da lista** (disclosure no cartão): quebra o alinhamento das colunas no desktop e
  alonga a lista no celular.
- **Diálogo modal**: apertado no celular, e a busca de cidade dentro do modal complica foco e
  rolagem.
- **Enviar todos os campos sempre**: a API aceitaria, mas reenviar o nome antigo também desfaria a
  mudança de outra admin.

---

## 2026-10-28 — Equipe: lista de contas, criação e senha temporária mostrada uma vez

**Contexto**: a tela `/dashboard/equipe` (só `admin`) lista as contas do painel e cria contas
novas. A API (`POST /api/users`) devolve uma senha temporária **só nessa resposta**: ela não guarda
cópia legível, a senha vale 24 horas e a pessoa troca no primeiro acesso. O papel decide o que a
pessoa vê: assistente e gestão só veem as reclamações das cidades da conta. A tela foi dividida
em dois PRs: este (lista + criar) e o próximo (editar, nova senha, desativar/reativar).

**Decisão** (UX aprovada pela Leidejane):

- **Papel em cartões de rádio, com o que cada um permite**, não num `<select>`: a diferença entre
  os papéis precisa estar à vista antes da escolha, não escondida numa lista fechada.
- **Cidades por busca + etiquetas**: a busca só oferece as cidades atendidas (a API recusa outras
  com `ASSIGNED_CITY_NOT_SERVED`); cada escolha vira uma etiqueta com × ("Tirar Varginha/MG"), e a
  busca esvazia para a próxima. Cidade já escolhida aparece marcada ("já escolhida") e não pode
  ser escolhida de novo. Tirar uma etiqueta devolve o foco à busca, não ao `<body>`.
- **Assistente e gestão precisam de pelo menos uma cidade**, embora a API aceite zero: sem cidade
  a pessoa entra e não vê nada. **Administração não escolhe cidade** (vê todas): o campo some, e o
  formulário envia `assignedCities: []` mesmo se cidades tinham sido escolhidas antes de trocar o
  papel.
- **Sem cidades atendidas ainda**: em vez de uma busca vazia, um aviso com link para
  `/dashboard/cidades`.
- **A senha aparece num diálogo modal que só fecha em "Já anotei a senha"**: Escape e clique fora
  não fecham (`onCancel` com `preventDefault`), porque perder a senha obrigaria a gerar outra. Ela
  aparece em fonte monoespaçada e espaçada (vai ser ditada ou digitada), com "Copiar senha" e o
  resultado da cópia numa região `role="status"`; se o navegador recusar, a mensagem diz como
  copiar à mão. O foco começa em "Copiar senha" e, ao fechar, volta para "Nova conta".
- **A senha vive só no estado do fluxo** (`useNewAccountFlow`) e é descartada ao fechar o diálogo:
  nada de cache do TanStack Query, `localStorage` ou log.
- **"Nova conta" é um disclosure** (`aria-expanded` + `aria-controls`): o mesmo botão abre e fecha
  o formulário e continua visível. Ao cancelar, o foco volta a ele.
- **Erros da API no campo certo**: e-mail repetido (`USER_EMAIL_ALREADY_EXISTS`) vai para o campo
  de e-mail, e cidade que deixou de ser atendida (`ASSIGNED_CITY_NOT_SERVED`, com a lista em
  `details.cities`) vai para as cidades, os dois com foco. O resto vai para o alerta acima do
  formulário.
- **Lista: cartão no celular, colunas a partir de `lg`**. Cada valor tem seu rótulo (`<dt>`),
  visível no celular e só para leitores de tela no desktop, onde há um cabeçalho visual
  (`aria-hidden`). As colunas usam `grid-cols-subgrid`, e não `display: contents`, que em alguns
  navegadores tira a `<dl>` da árvore de acessibilidade. A situação é um selo com cor **e** texto
  (WCAG 1.4.1). A conta logada aparece com "(você)".

**Alternativas rejeitadas**:

- **`<select multiple>` ou lista de checkboxes para as cidades**: o primeiro é ruim de usar no
  celular e pelo teclado; o segundo vira uma parede de opções quando há muitas cidades.
- **Senha num aviso na página** (sem diálogo): some com qualquer clique ou navegação.
- **Página separada para criar conta**: o formulário é curto, e voltar para a lista depois da
  senha seria um passo a mais.
- **Mandar a senha por e-mail pelo painel**: depende do backend, e a senha ficaria em mais um lugar.

**Testes**: unitários do esquema (nome no limite da API, e-mail vazio × inválido, cidade por papel,
erros juntos), do mapa de erros, do serviço, dos hooks (recarga de `['users']` só quando cria,
fluxo da senha), dos componentes (lista com rótulos e "Tentar de novo" com foco, etiquetas,
formulário com erros da API no campo, diálogo que ignora Escape e devolve o foco) e da página com
uma API falsa com estado (`src/test/fakeUsersApi.ts`). E2E em `tests/panel/team.spec.ts` nos 5
projetos: axe na lista, com erros e busca aberta, e no diálogo; criar conta só pelo teclado; Escape
não fecha o diálogo e o foco fica preso nele; menu só para a administração; colunas no desktop,
cartões sem rolagem lateral no celular; alvo de toque de 48px no ×.

---

## 2026-10-28 — Peças compartilhadas da equipe: API pública por feature, `StatusMessage`, `clearOnChoose`

**Contexto**: a tela de equipe precisou das cidades atendidas (da feature `service-areas`), da
mesma mensagem de resultado que a tela de cidades já tinha e de um `Combobox` que escolhe várias
opções seguidas.

**Decisão**:

- **Uma feature usa outra só pelo `index.ts` dela**: `features/service-areas/index.ts` exporta
  `useServiceAreas` e o tipo `ServiceArea`, e `users` importa de `@features/service-areas`. As
  pastas internas continuam livres para mudar; o `index.ts` é o contrato. O hook continua em
  `service-areas`, e não em `shared/`, porque é a fonte dos dados dessa feature, que segue dona da
  consulta e do cache.
- **`StatusMessage` foi para `shared/ui`**: era o `Announcement` local da tela de cidades. Com duas
  telas usando, vale o critério do projeto. A região `role="status"` fica sempre na página, vazia
  e `sr-only` até haver mensagem: uma região que aparece junto com o texto muitas vezes não é lida.
- **`Combobox` ganhou `clearOnChoose`**: depois de cada escolha o campo esvazia, para escolher
  várias seguidas. Nesse modo o pai guarda as escolhas em outro lugar (as etiquetas) e passa
  `value=''`.
- **Alvo de toque maior que o desenho**: o × da etiqueta é desenhado com 36px para caber na
  etiqueta, e um `::after` com `-inset-1.5` leva a área de toque a 48px (regra do projeto), sem
  mudar o visual aprovado.

**Alternativas rejeitadas**:

- **Importar `@features/service-areas/hooks/useServiceAreas` direto**: funciona, mas prende a
  equipe à estrutura interna da outra feature.
- **Mover `useServiceAreas` para `shared/`**: tiraria da feature a consulta que ela mesma invalida
  ao adicionar ou remover cidades.
- **Aumentar o × para 48px desenhados**: a etiqueta ficaria mais alta que o texto pede.

---

## 2026-10-27 — Cidades atendidas: lista do IBGE, repetidas bloqueadas e aviso das contas antes de remover

**Contexto**: a tela `/dashboard/cidades` (só `admin`) mantém a lista de cidades em que a
Faladoria atua. O bot do WhatsApp aceita reclamações só dessas cidades, e gestores e assistentes
só podem receber cidades dela. O backend só tira espaços e compara sem maiúsculas e acentos: não
confere se a cidade existe.

**Decisão** (UX aprovada pela Leidejane):

- **Cidade escolhida da lista oficial do IBGE**, depois do estado. Um erro de digitação
  ("Varginah") seria gravado sem aviso, e quem é de Varginha teria a reclamação recusada pelo bot.
  A API de localidades é pública, sem chave, responde com `Access-Control-Allow-Origin: *` e manda
  guardar por 30 dias; Minas Gerais (853 cidades) chega com 19 KB comprimidos. Uma consulta por
  estado na visita (`staleTime: Infinity`). O endereço fica em `VITE_IBGE_API_URL`, como toda URL
  do projeto. A chamada usa `fetch` direto, não o `apiRequest`: é outro serviço, sem o nosso cookie
  nem o nosso formato de erro.
- **IBGE fora do ar: texto livre**, com a regra de grafia escrita no campo. Uma tentativa a mais e,
  se falhar, o formulário segue, em vez de travar a administração.
- **Cidade já atendida aparece marcada ("já atendida") e não pode ser escolhida** (prevenção de
  erro, heurística 5 de Nielsen), comparando como a API compara. Na correção de uma cidade, a
  própria cidade não conta como repetida. A API continua sendo a garantia: se outra pessoa
  adicionar a mesma cidade nesse meio tempo, o `409` aparece no campo.
- **Remover pede confirmação e diz quantas contas atendem a cidade**
  (`GET /api/users?city=&state=`): remover não mexe nas contas, que continuam com uma cidade que o
  bot não atende mais. O diálogo começa em "Cancelar".
- **Depois de adicionar, o estado continua escolhido** e o foco volta à cidade: as cidades costumam
  entrar em grupo, da mesma região.
- **"Corrigir" é na própria linha**, com "Corrigindo Varginha/MG" em cima; ao salvar ou cancelar,
  o foco volta ao botão "Corrigir".
- **Ativas e removidas são dois endereços** (`?situacao=removidas`), não abas: o "voltar" do
  navegador e o link compartilhado funcionam; `aria-current` marca a lista mostrada.
- **Depois de remover ou reativar**, a linha some da lista mostrada, e o foco iria para o
  `<body>`: ele vai para o título "Lista de cidades", e a mensagem aparece numa região
  `role="status"`, sempre presente na página.
- **Conflito ou cidade que mudou** (`SERVICE_AREA_CONCURRENT_CHANGE`, `…_NOT_FOUND`,
  `…_ALREADY_REMOVED`, `…_NOT_REMOVED`): a mensagem explica, e as listas são recarregadas.

**Alternativas rejeitadas**:

- **Texto livre**: menos código e nenhuma dependência, mas a grafia errada só apareceria quando o
  bot recusasse alguém.
- **Lista de cidades embutida no código** (5.570 nomes): 100 KB a mais no painel e uma lista para
  manter quando surgir município novo.
- **Mostrar o erro de repetida só depois de enviar**: deixa a pessoa errar para depois corrigir.
- **Abas ARIA (`role="tablist"`) em vez de links**: o estado ficaria só na memória da tela.

**Testes**: unitários dos serviços (rotas, corpo, IBGE sem cookie, falha), do mapa de erros, do
dia em horário de Brasília, do esquema, dos hooks (recarga das duas listas depois de mudar e
depois de conflito, nenhuma consulta sem estado, uma tentativa a mais no IBGE) e da página inteira
com uma API falsa com estado (adicionar, já atendida, trocar de estado, IBGE fora, corrigir,
remover com aviso e foco, falha no diálogo, reativar). E2E em `tests/panel/service-areas.spec.ts`
nos 5 projetos: axe com a lista, com a busca aberta e com o diálogo; tudo pelo teclado; foco preso
no diálogo e devolvido no Escape; menu só para a administração; botões empilhados e lista dentro da
tela no celular.

---

## 2026-10-27 — Kit do painel: `Combobox`, `SelectField` e `ConfirmDialog` em `shared/ui`

**Contexto**: a tela de cidades precisou de uma busca com lista, de um seletor e de uma
confirmação. A tela de equipe vai precisar dos três (escolher cidades da conta, desativar conta).

**Decisão**:

- **`Combobox`**: padrão WAI-ARIA 1.2 (campo `role="combobox"` + `listbox`). O foco fica no campo;
  as setas movem o destaque (`aria-activedescendant`), Enter escolhe sem enviar o formulário,
  Escape fecha. A lista abre ao digitar, clicar ou apertar ↓, não ao receber o foco (senão abriria
  sozinha depois de cada cidade adicionada). Busca sem acento e sem maiúscula, primeiro o que começa
  com o texto; mostra até 50 e pede para continuar digitando; a quantidade encontrada é anunciada
  numa região `status`. Sair do campo com o nome exato digitado conta como escolher. Aceita opções
  desabilitadas com o motivo ao lado: o componente não sabe o que é cidade; a regra fica na feature
  (aberto/fechado). A lógica fica em `useCombobox`, a ordenação em `rankMatches`.
- **`SelectField`**: `<select>` nativo. No celular abre o seletor do sistema, e teclado e leitor de
  tela funcionam sem código nosso.
- **`ConfirmDialog`**: `<dialog>` nativo com `showModal()`, que prende o foco, deixa a página atrás
  inerte e fecha no Escape, sem script nosso para isso (`useModalDialog` só liga o estado do React
  ao elemento). Fecha só em "Cancelar" e Escape: um clique fora não descarta uma decisão
  destrutiva no meio. Devolve o foco a quem abriu, ou a `returnFocusRef` quando quem abriu some.
- **`Button` ganhou a variante `danger`**, e `FieldMessages` passou a ser a dica e o erro de todo
  campo (`TextField`, `SelectField`, `Combobox`), com `joinIds` para o `aria-describedby`.

**Alternativas rejeitadas**:

- **`<input list>` com `<datalist>`**: suporte desigual entre navegadores e leitores de tela, e sem
  como marcar uma opção como indisponível.
- **Biblioteca de componentes (Headless UI, Radix)**: uma dependência para três peças; as regras
  acima ficariam espalhadas entre a biblioteca e o projeto.
- **Diálogo feito à mão com `useFocusTrap`**: mais código para reproduzir o que o navegador já faz.

**Exceção de lint, com motivo**: na lista do `Combobox`, `jsx-a11y/click-events-have-key-events`
está desligada numa linha. O teclado fica no campo (o padrão ARIA), e a regra não enxerga isso.

---

## 2026-10-27 — Painel: guarda por papel e `Suspense` no layout

**Decisão**:

- **`RequireRole`** esconde uma página dos papéis que não a usam. O menu já não mostra o item;
  a guarda cobre o endereço digitado, com "Acesso restrito" num `<h1>` e o link de volta ao
  início. É orientação, não segurança: a API responde `403` de qualquer jeito. A guarda vai no
  mesmo pedaço `lazy` da página (`ServiceAreasRoute`): importada no `App.tsx`, levaria código do
  painel para o pacote que todo visitante do site baixa.
- **`Suspense` em volta do `<Outlet>`**: com o único `Suspense` no topo do app, ao trocar de página
  do painel tudo virava uma tela branca enquanto o código da página carregava. Agora o cabeçalho e
  o menu ficam, e só o conteúdo mostra "Carregando a página…".

---

## 2026-10-27 — `.d.ts` do `tsconfig.node.json` gravados fora do código (`declarationDir`)

**Contexto**: issue #59. Num clone novo, `pnpm build` seguido de `pnpm lint` falhava num arquivo
gerado, `tests/helpers/publicBoardApi.d.ts` (ver TROUBLESHOOTING).

**Decisão**: o `tsconfig.node.json` ganhou `"declarationDir": "./node_modules/.tmp/node-declarations"`,
como o `tsconfig.app.json` e o `tsconfig.test.json` já tinham. Os três projetos composite agora
gravam as declarações em `node_modules/.tmp/`, e nenhum arquivo gerado chega à árvore do código.
As regras `*.config.d.ts` e `tests/helpers/*.d.ts` saíram do `.gitignore`: não há mais o que
esconder.

**Alternativas rejeitadas**:

- **Ignorar `*.d.ts` no ESLint**: trata o sintoma. Os arquivos continuariam no editor e na busca,
  e cada helper novo importado pelo `playwright.config.ts` pediria outra regra no `.gitignore`.
- **Tirar o `composite` e usar `noEmit`**: o `tsc -b` e as referências entre os tsconfigs
  dependem do projeto composite (ver o `TS6310` neste arquivo); mudança maior, sem ganho aqui.

---

## 2026-10-26 — Layout do painel: menu lateral, página inicial por papel e nada que não exista

**Contexto**: depois do login, `/dashboard` precisava de uma moldura (cabeçalho, menu, conteúdo) e
de uma página inicial. Ainda não existe nenhuma outra página do painel.

**Decisão** (layout aprovado pela Leidejane):

- **Menu lateral fixo no desktop; no celular, um diálogo modal aberto pelo ☰** (o mesmo padrão
  do menu do site público, com `useSidebar`: foco preso dentro, Escape e a camada escura fecham,
  e o foco volta ao ☰). O conteúdo fica centralizado e limitado a `max-w-6xl`: em tela muito larga
  ele não estica de borda a borda.
- **O menu só lista páginas que existem** (`PANEL_NAV_ITEMS`, hoje só "Início"). Cada página nova
  entra na lista na mesma branch em que é criada, com os papéis que podem vê-la
  (`navItemsFor(role)`). Um item que leva a uma página em construção ensina a pessoa a não
  confiar no menu.
- **O papel aparece em português, pelo que a pessoa faz**: `admin` → "Administração",
  `assistant` → "Assistente", `manager` → "Gestão de saúde" (`ROLE_LABELS`).
- **A página inicial mostra o que a API devolve para o papel** (`GET /api/complaints/counts`). A
  equipe vê "O que precisa de você" (aguardando moderação, não lidas, comigo, sem responsável) e o
  total por status; o gestor vê só os quatro status publicados. A tela decide pelo formato da
  resposta (`isTeamCounts`), não pelo papel: quem decide o que cada um pode ver é o backend.
- **Sem cidade atribuída, sem chamada à API**: assistente ou gestor sem cidade veem um aviso que
  explica o motivo e quem resolve. Mostrar "0" em tudo diria "não há reclamações", que é falso.
  A administração vê "todas as cidades".
- **Carregamento e erro na região dos números**, não na página inteira: esqueleto anunciado num
  `<output>`, e no erro um botão "Tentar de novo" que mantém o foco enquanto tenta
  (`useRecoveryFocus`).
- **O SkipLink do site inteiro foi corrigido**: usava `focus:bg-primary focus:text-secondary`,
  cores que não existem no tema. O link aparecia com fundo transparente ao receber o foco. Agora
  usa `focus:bg-purple-dark focus:text-white` (ver TROUBLESHOOTING).

**Alternativas rejeitadas**:

- **Menu com todos os itens futuros, desabilitados ou com "em breve"**: promete o que não existe
  e polui a navegação de quem usa leitor de tela.
- **Página inicial igual para todos, escondendo cartões pelo papel no front**: duplicaria uma
  regra de permissão que já é do backend.
- **Gaveta do celular sem `aria-modal` e sem foco preso**: o Tab sairia para a página escondida
  atrás da camada escura.

**Testes**: unitários do menu (itens por papel, `aria-current`, diálogo, foco, Escape, fechar ao
escolher), da página inicial (primeiro nome, cidades, administração, sem cidade sem chamada, sem
indexação), das contagens (equipe, gestor, carregando, erro com foco) e do botão de sair (sai
mesmo com a API falhando). E2E em `tests/panel/panel-shell.spec.ts` nos 5 projetos: axe na
página da equipe e do gestor, foco preso no menu, menu lateral só no desktop, conteúdo
centralizado em 2560px e a cor do SkipLink com foco, no painel e no site público.

---

## 2026-10-26 — Guarda de rota do painel: declarativa, com retorno seguro e reação à sessão perdida

**Contexto**: todas as páginas do painel exigem sessão, e quem tem senha temporária precisa
trocá-la antes de qualquer outra coisa. Depois do login, a pessoa deve voltar para onde tentou ir.
E a sessão pode acabar no meio do uso (expirou, a administradora desativou a conta).

**Decisão**:

- **Uma guarda só, declarativa** (`RequirePanelSession`, em `features/auth`). A ordem é a regra:
  erro ao checar → aviso com "Tentar de novo"; checando → "Carregando o painel…"; sem sessão →
  `<Navigate>` para o login, guardando `pathname + search` em `state.from`; senha temporária →
  troca de senha; senão, a página. Recebe `render(user)`: o layout recebe a pessoa já garantida, e
  as páginas a leem com `usePanelUser()` (contexto do `<Outlet>`), sem checar `null` de novo.
- **O redirecionamento depois do login também é declarativo**, na `AuthPage`: com sessão no modo
  login, ela renderiza `<Navigate>` para a troca de senha ou para o endereço guardado. Antes, o
  `LoginCard` navegava no `onSuccess` da mutação, e corria com a atualização da sessão. Agora há
  um único lugar que decide, a partir do estado, e quem já está logado e abre `/dashboard/entrar`
  também é levado ao painel.
- **O retorno só aceita endereço do painel** (`returnPathFrom`): `from` precisa passar em
  `isPanelPath` e não pode ser o próprio login ou a troca de senha. Qualquer outra coisa vai para
  `/dashboard`. Assim, um `state` montado por outra página não vira redirecionamento aberto
  (OWASP: Unvalidated Redirects) nem um laço de login.
- **Sessão perdida no meio do uso, pela inversão de dependência**: o `createQueryClient`
  (`shared/lib`) recebe `onSessionLost` e o chama quando uma consulta ou mutação falha com
  `UNAUTHENTICATED` ou `MUST_CHANGE_PASSWORD`. Quem passa a função é o `main.tsx`, que invalida
  a sessão; a guarda, ao reler a sessão vazia, leva ao login. `shared` não conhece `auth`, e a
  regra fica num lugar só, em vez de um `if (401)` em cada tela.
- **A guarda não usa `disabled` no botão de tentar de novo**, e sim `aria-disabled`: um botão
  `disabled` perde o foco, e quem usa teclado ficaria no `<body>`.

**Alternativas rejeitadas**:

- **`loader` do React Router (modo dados)**: o projeto usa o modo declarativo, e a sessão já é
  uma consulta do TanStack Query. Dois caches para a mesma informação.
- **Checar a sessão dentro de cada página**: a primeira página esquecida fica aberta.
- **Redirecionar no `onError` de cada consulta**: espalha a regra e acopla cada feature ao login.
- **Aceitar qualquer `from`**: abre redirecionamento para fora do painel.

**Testes**: `returnPathFrom` (painel, login, troca, site público, endereço externo, sem
`state`), `isSessionLost` e `onSessionLost` em consulta e mutação, a guarda em cada estado
(com foco no "Tentar de novo"), a `AuthPage` (logado vai ao painel, troca voluntária continua
aberta, volta ao endereço guardado). E2E: sem sessão → login → de volta ao painel; senha
temporária → troca; logado em `/dashboard/entrar` → painel; `401` nas contagens → login.

---

## 2026-10-26 — `useRecoveryFocus` vai para `shared/hooks`

**Contexto**: o hook que resgata o foco quando o botão "Tentar de novo" some nasceu no quadro de
transparência (`features/landing/hooks`). A guarda do painel e as contagens precisam dele também.

**Decisão**: mover para `shared/hooks/useRecoveryFocus.ts` com `git mv` (o histórico do arquivo
continua), junto com o teste. É o critério de divisão do projeto: duas features usam, vai para
`shared`.

**Alternativa rejeitada**: o painel importar de `features/landing`, que cria dependência entre
features: uma mudança no quadro público poderia quebrar o painel.

---

## 2026-10-26 — Configuração padrão do GitHub aplicada pelo `setup-github.mjs`

**Contexto**: o PR #61 foi mesclado na branch errada, e as branches mescladas ficavam no remoto.
O padrão da conta (ruleset, apagar branch após o merge, Dependabot, secret scanning) estava só em
parte aplicado.

**Decisão**: rodar o `scripts/setup-github.mjs` do `react-vite-template` com
`--check quality --check e2e --check Vercel`. Resultado conferido pela API:

- **Ruleset "Proteger branches de integração"** na branch padrão e na `feat/dashboard`: sem push
  direto, sem apagar, sem reescrever histórico; merge só por PR e só por "merge commit"; os checks
  `quality`, `e2e` e `Vercel` obrigatórios.
- **`delete_branch_on_merge`**: a branch some do remoto depois do merge.
- **Secret scanning com bloqueio no push** e **Dependabot security updates** ligados.

A proteção antiga da `main` (2026-09-15, com `enforce_admins`) continua ligada junto com o
ruleset; as duas valem ao mesmo tempo, e a mais restrita prevalece. O `e2e`, que era
`continue-on-error`, agora é exigido: a suíte foi saneada desde então.

**Consequência**: os PRs das sub-branches do painel apontam para `feat/dashboard`, que agora
também só recebe código por PR. Job de CI novo ou renomeado exige rodar o script de novo, senão o
merge trava esperando um check que não existe.

---

## 2026-10-25 — Painel: tema claro, endereços em português, uma feature por domínio e formulários com React Hook Form + Zod

**Contexto**: começo do painel (`/dashboard`), usado por horas pela equipe e pelos gestores de
saúde, com muitos formulários.

**Decisão** (da Leidejane):

- **Tema claro, com o roxo da marca** nos botões e destaques. A landing continua roxo-escuro.
  Leitura longa e formulário cansam menos sobre fundo claro, e o contraste WCAG é mais fácil de
  garantir. Separa "site público" de "ferramenta de trabalho".
- **Endereços em português** (`/dashboard/entrar`, `/dashboard/trocar-senha`), como o resto do
  site. A raiz fica em `PANEL_ROUTES` (`shared/data/routes.ts`), e cada feature deriva as suas.
- **Uma feature por domínio da API** (`auth`, depois `complaints`, `users`, `service-areas`,
  `notifications`), em vez de uma pasta `dashboard` com tudo: uma tela de usuários não depende de
  nada de reclamações.
- **React Hook Form + Zod**: a validação fica declarada num esquema, e os limites que vêm da API
  (senha de 8 a 128 caracteres) têm uma fonte só (`features/auth/data/passwordRules.ts`), usada
  pelo esquema e pelo texto de ajuda do campo.

**Alternativas rejeitadas**:

- **Painel escuro, igual à landing**: continuidade visual, ao custo de leitura e contraste.
- **Formulários controlados à mão**: a lógica de erro e de envio se repetiria em cada tela.
- **Uma feature `dashboard`**: tenderia a virar o "arquivo gigante" em forma de pasta.

---

## 2026-10-25 — Login e troca de senha: uma página, um cartão que troca de lado

**Contexto**: a referência visual da Leidejane (pin "Responsive Animated Login and Signup Page",
canal Soodacode) tem um cartão branco sobre uma faixa roxa, com "Sign up" do outro lado; ao
clicar, o cartão desliza. Ela pediu a opção "Trocar a senha" no login, com essa animação.

**Decisão**:

- **Adaptação da referência**: "Sign Up" virou "Trocar a senha" (não há cadastro aberto, por
  decisão do backend); o link "Forgot your password?" virou um texto dizendo que a administradora
  gera uma senha nova (não há "esqueci minha senha", e um link prometeria esse autosserviço); os
  campos têm rótulo visível, não só placeholder (WCAG 3.3.2). O logo, de letras quase brancas,
  fica sempre sobre o roxo.
- **Uma página para os dois endereços** (`AuthPage` com `mode`). Mesmo tipo de componente nas
  duas rotas: o React mantém o cartão montado, e a troca de lado é uma transição de CSS. Cada lado
  tem o seu endereço: o "voltar" do navegador e o link direto funcionam.
- **Trocar a senha sem estar logada**: a API só troca a senha de quem tem sessão
  (`POST /api/auth/change-password`). Sem sessão, o formulário pede e-mail e senha atual, entra e
  troca em seguida (`useChangePassword`). É "trocar a senha que eu sei", não "esqueci a senha".
  Depois do login com senha temporária, o mesmo lado aparece sem o e-mail, com "Crie a sua
  senha", "Sair" e sem o "Entrar" na faixa. A troca pede `revokeOtherSessions`: a senha antiga
  pode ter sido vista por outra pessoa.
- **Acessibilidade da troca de lado**: o foco vai para o título do formulário novo (o botão
  clicado fica na metade escondida); a metade escondida da faixa é `inert` (fora do Tab e do leitor
  de tela, conferido na árvore de acessibilidade do Chrome); a faixa vem **depois** do cartão no
  HTML, para o teclado chegar primeiro ao formulário; com `prefers-reduced-motion`, o cartão troca
  de lado sem deslizar.
- **Fora dos buscadores**: as duas páginas gravam `noindex, nofollow`. `useDocumentMeta` passou a
  gravar o `robots` em toda página, com `index, follow` como padrão, para o `noindex` não ficar
  grudado na próxima página da SPA.
- **Sem gravação de tela no painel**: o Sentry não liga o Session Replay quando o site abre num
  endereço do painel (`isPanelPath`), porque ali aparecem dados de saúde de pessoas reais. O
  painel só é aberto digitando o endereço (recarga completa), então a checagem no início basta.
  `isPanelPath` lê o endereço como o React Router o compara: **decodificado e sem diferenciar
  maiúsculas** (`/Dashboard/Entrar` e `/%64ashboard/entrar` abrem o login, conferido no build de
  produção). Sem isso, esses endereços abririam o painel com a gravação ligada (apontado na revisão
  do CodeRabbit). Endereço que não decodifica conta como painel: na dúvida, não grava.
- **O painel fica em pedaços próprios do JavaScript** (`lazy`): quem visita o site público não
  baixa o painel.

**Adiado para a branch do layout do painel** (`feat/dashboard-shell`, feito: ver "Guarda de rota do painel", 2026-10-26): a guarda de rota do
`/dashboard` (sem sessão → login; senha temporária → troca) e a página inicial. A página inicial é
uma tela nova, que precisa de aprovação de layout; uma página provisória aqui seria código jogado
fora. Pelo mesmo motivo saiu o "voltar para onde a pessoa estava" depois do login: quem preenche
esse endereço é a guarda, que ainda não existe. Até lá, depois do login, `/dashboard` mostra a
página de "não encontrada", dentro da branch guarda-chuva `feat/dashboard`, que não vai para a
`main` sem o resto.

**Alternativas rejeitadas**:

- **Duas páginas separadas**: cada troca de rota desmontaria o cartão, e não haveria deslize.
- **Trocar de lado só com estado local, sem mudar o endereço**: o "voltar" e o link direto para a
  troca de senha deixariam de funcionar.
- **Esconder a metade inativa da faixa só com `opacity: 0`**: o leitor de tela e o Tab ainda
  chegariam ao botão invisível.

**Testes**: unitários do kit, dos esquemas, do mapa de erros, dos quatro hooks, dos dois
formulários e da página (troca de lado, foco, navegação depois do login, troca obrigatória, sair);
`isPanelPath`, o `robots` e o Sentry sem gravação no painel. E2E em `tests/auth/auth-pages.spec.ts`
nos 5 projetos: axe WCAG 2.1 AA nas duas páginas, ordem do Tab sem a metade `inert`, posição do
cartão (48px de cada borda), faixa escondida no celular, alvos de 48px e transição desligada com
movimento reduzido.

---

## 2026-10-25 — Kit de formulário em `shared/components/ui`

**Contexto**: o painel vai ter cerca de dez formulários (login, troca de senha, usuário, cidade,
aprovação, rejeição, mudança de status, nota, mensagem). Usados por duas ou mais features, os
componentes de formulário vão para `shared/`, pelo critério do projeto.

**Decisão**: quatro componentes, cada um garantindo sozinho uma regra que, espalhada pelas telas,
seria esquecida em alguma:

- `Button`: 48px de altura (alvo de toque) e estado de carregamento com `aria-disabled` e texto
  próprio, não `disabled`: um botão desabilitado perde o foco, a lição do "Tentar de novo" do
  quadro. O clique é ignorado durante o carregamento, inclusive o envio do formulário.
- `TextField`: rótulo acima e ligado ao campo, dica e erro em `aria-describedby`, `aria-invalid`,
  fonte de 16px (abaixo disso o iPhone dá zoom no campo).
- `PasswordField`: mostrar/esconder num botão de verdade, com `aria-pressed`.
- `FormAlert`: erro do formulário inteiro, com `role="alert"`.

Os textos do kit ficam em `shared/data/uiContent.ts`, não dentro dos componentes.

**Alternativas rejeitadas**: uma biblioteca de componentes pronta (Radix, shadcn): quatro
componentes simples não justificam a dependência, e as regras acima continuariam sendo do projeto.

**Testes**: `Button`, `TextField`, `PasswordField` e `FormAlert` em
`shared/components/ui/__tests__`, cada um conferindo a regra que promete (foco mantido durante o
carregamento, descrição acessível com dica e erro, `aria-pressed`, `role="alert"`).

---

## 2026-10-25 — Auditoria: `zod` 4 forçado só para o `chromium-bidi` do Lighthouse

**Contexto**: o passo "Security audit (all dependencies)" do CI passou a falhar com um aviso
`high` novo (`GHSA-mrhx-c7xc-m3w5`, "Zod can exhaust memory while validating oversized
constrained collections", versões < 4.6.6). O `zod` afetado é o 3.25.76, que só existe dentro do
Lighthouse CI:

```
@lhci/cli 0.15.1 → lighthouse 12.6.1 → puppeteer-core 24 → chromium-bidi 14 → zod ^3
```

A correção só existe no `zod` 4; o `chromium-bidi` 14 pede `^3`, e o `@lhci/cli` mais novo ainda
usa esse caminho. A `main` inteira falhava no CI, não só um PR.

**Decisão** (da Leidejane, opção "a" com a condição de o Lighthouse continuar rodando):
`pnpm.overrides` `"chromium-bidi>zod": "^4.6.6"`, a forma mais estreita: só o `zod` que o
`chromium-bidi` usa muda.

**O que a verificação mostrou**:

- O `chromium-bidi` 14 **não é totalmente compatível** com o `zod` 4. A validação de um comando
  correto funciona, mas no caminho de erro ele lê `parseResult.error.errors`, campo que o `zod` 4
  renomeou para `issues`: um comando inválido vira `TypeError` em vez do
  `InvalidArgumentException` que o `zod` 3 produzia.
- **O Lighthouse não carrega o `chromium-bidi`**: ele usa o protocolo CDP, e o `chromium-bidi` só
  serve ao protocolo BiDi. A medida usou `module.registerHooks` (Node 24), que vê a resolução tanto
  de `require` quanto de `import` e `import()`, passado aos processos filhos por
  `NODE_OPTIONS=--import`. Durante o `pnpm lighthouse` completo (4 páginas, 12 execuções, todas as
  metas cumpridas), o `chromium-bidi` teve 0 resoluções, enquanto o `puppeteer-core`, que o
  Lighthouse usa, teve 6.606 (pela versão ESM): o rastreador estava ativo onde importa. Controles
  positivos: carregar o pacote de propósito registra 14 arquivos por `require` e 14 por `import()`.
  Uma primeira medida, só com um gancho de `require` (`Module._load`), não via `import` ESM, e o
  Lighthouse 12 é ESM; a revisão do CodeRabbit apontou a lacuna, e a medida foi refeita.

Ou seja: o código vulnerável deixa de estar instalado, e a incompatibilidade fica num caminho que
o nosso uso nunca executa.

**Alternativa rejeitada**: incluir o aviso no `ignoreGhsas`. Funcionaria, mas manteria instalado o
código vulnerável; a allowlist fica para o que não tem saída (`extract-zip`).

**Quando revisitar**: se um dia o projeto usar o Puppeteer com BiDi, ou quando o `@lhci/cli` subir
para um Lighthouse com `puppeteer-core` 25 (que já traz um `chromium-bidi` com `zod` 4). Aí o
`override` sai.

---

## 2026-10-23 — TanStack Query para o estado do servidor

**Contexto**: o quadro de Transparência e, em seguida, o painel passam a ler dados da API. O
painel vai precisar de lista paginada por cursor, de recarregar o detalhe e os números das abas
depois de cada ação (`204`), e de consultar o sino de tempos em tempos (não há tempo real, achado
F80 do backend). A dúvida era entre o TanStack Query e os loaders do React Router, que já está no
projeto.

**Decisão**: cada camada com a sua ferramenta.

```
React Router     "que tela mostro nesta URL?"     rotas e guarda do /dashboard (modo declarativo, sem mudança)
TanStack Query   "que dado tenho, e ainda vale?"  cache, nova tentativa, recarga, paginação, polling
```

- `src/shared/lib/queryClient.ts`: um `QueryClient` com uma regra de nova tentativa própria
  (`shouldRetry`): no máximo 2, e **só** para falha de conexão (`status: 0`) ou erro do servidor
  (`5xx`). O padrão da biblioteca repete 3 vezes qualquer erro, inclusive `400`/`403`/`429`, que
  falham igual em toda tentativa; no `429`, repetir ainda aumenta a punição do limite.
- Provedor em `main.tsx`, por fora do `BrowserRouter`.
- Chaves de cache por feature (`publicComplaintKeys`), com prefixo comum, para invalidar um grupo
  inteiro de uma vez.

**Alternativas rejeitadas**:

- **Loaders do React Router (modo dados)**: buscam o dado antes de abrir a rota, mas não guardam
  entre navegações, não fazem polling nem paginação incremental, e exigiriam migrar o `App.tsx`
  para `createBrowserRouter`.
- **Hooks próprios com `fetch`**: sem dependência nova, mas cache, invalidação, cancelamento e
  paginação escritos e testados à mão, em cerca de 25 telas e ações.
- **TanStack Router**: substituiria o React Router do site inteiro sem ganho para este problema.

**Testes**: `src/shared/lib/__tests__/queryClient.test.ts` (o que repete e o que não repete). Os
testes de hooks e componentes usam um `QueryClient` novo por teste, sem nova tentativa
(`src/test/queryClient.tsx`), e simulam só o `fetch` (`src/test/mockFetch.ts`): o caminho hook →
serviço → `apiRequest` roda de verdade.

---

## 2026-10-23 — Quadro de Transparência ligado à API

**Contexto**: os totais e as "Últimas Interações" da landing eram números e casos inventados. O
backend entregou `GET /api/public/complaints/stats` e `GET /api/public/complaints` (sem login,
`Cache-Control: max-age=60`).

**Decisão**:

- **Camada de dados na própria feature** (`features/landing/services`, `hooks`, `utils`), pelo
  critério do projeto: só a landing usa essas rotas.
- **Status com o nome da API** (`inReview`, `inProgress`, `unresolved`, `resolved`). O status
  `open` saiu da legenda: ele nunca é publicado. `STATUS_CONFIG` é conferido contra o tipo da API
  com `satisfies`, então um status novo no contrato quebra a compilação até ganhar rótulo.
- **"Em Mediação" = `inReview + inProgress`** (`buildTransparencyStats`), como o contrato indica.
- **Dia como texto**: `receivedOn` (`AAAA-MM-DD`, já no dia do Brasil) é rearranjado como texto
  (`formatPublicDay`). `new Date('2026-09-30')` é meia-noite em UTC, que no Brasil ainda é dia 29.
- **`staleTime` de 60s**, igual ao `Cache-Control` da API: pedir antes só traria a cópia do cache
  do navegador.
- **Três estados novos**, aprovados por print: esqueleto com a altura exata dos cartões (medida:
  156px desktop, 148px celular, sem deslocamento de layout), erro com "Tentar de novo" em cada
  bloco, e vazio ("A sua pode ser a primeira"). O aviso de carregamento vai num `<output>` só com
  o texto para leitor de tela; o desenho do esqueleto fica `aria-hidden`.
- **Textos corrigidos** (aprovados): as legendas falavam de "administrador", mas quem move o
  status é o serviço de saúde.
- **Selo do cabeçalho: o horário da leitura, não uma promessa de atualização.** Era "Atualizado
  em tempo real". Duas trocas foram derrubadas na revisão, pelo mesmo motivo: o `staleTime` só
  marca o dado como velho, e nada busca de novo enquanto a página fica em foco.

  ```
  "Atualizado a cada minuto"      ❌ nada recarrega sozinho
  "Dados de até 1 minuto atrás"   ❌ vale ao abrir; 10 min depois, o dado tem 11 min
  "Atualizado às 14:32"           ✅ continua verdadeiro com a aba aberta por horas
  ```

  `DataFreshnessBadge` usa o `dataUpdatedAt` da mesma consulta dos cartões (mesma chave, nenhuma
  chamada a mais), no fuso de quem visita. Existe nos três estados ("Atualizando…", o horário,
  "Não foi possível atualizar") para o cabeçalho manter a altura no celular (medido: 166px nos
  três). Saiu o `aria-live`: com o texto mudando sozinho, o leitor de tela interromperia quem
  está lendo outra parte da página. **Rejeitado**: recarregar a cada 60s (`refetchInterval`),
  que tornaria verdadeiro um texto de prazo ao custo de duas chamadas por minuto por pessoa
  olhando a página.

- **Foco depois de "Tentar de novo"** (`useRecoveryFocus`). O hook conduz a tentativa inteira
  (`retry()`, `isRetrying`). Enquanto ela roda, o bloco de erro continua na tela com o mesmo
  botão, que diz "Tentando de novo…" e usa `aria-disabled` (um botão `disabled` perde o foco no
  Chrome). Sem isso, o TanStack Query 5 devolve para `pending` uma consulta sem dados ao
  recomeçar, o esqueleto toma o lugar do botão e o foco cai no `<body>`, também quando a tentativa
  falha (WCAG 2.4.3 e 4.1.3; apontado na revisão do CodeRabbit). O esqueleto fica só para a
  primeira carga. Quando a tentativa dá certo, o foco vai para o bloco que voltou
  (`tabIndex={-1}`, com o contorno do `focus-visible`), mas só para **resgatar** um foco perdido
  (no botão ou no `<body>`): se a pessoa foi para outro controle enquanto esperava, o foco fica
  onde ela escolheu. Uma recarga ao voltar para a aba nunca o move. O estado da tentativa mora no
  hook, e não em cada componente: separados, o aviso de sucesso do TanStack chegaria antes de o
  conteúdo aparecer, e o foco não teria alvo. **Rejeitado** (revisão do CodeRabbit): anunciar o
  selo de horário numa região `role="status"`. A leitura em segundo plano não é resposta a uma
  ação da pessoa, e o anúncio interromperia quem está lendo outra parte da página a cada
  carregamento; o erro já é anunciado pelo `role="alert"`.

**E2E**: o build do Playwright recebe `VITE_API_URL=https://api.e2e.test`, fixo no `webServer.env`
do `playwright.config.ts`, e não lido do `.env`: o `.env.local` de quem roda não pode mudar o que o
teste chama. Nada responde nesse endereço; a spec do quadro intercepta com `page.route`
(`tests/helpers/publicBoardApi.ts`), e nas demais specs a chamada falha como uma API fora do ar,
sem afetar os testes. Por o `playwright.config.ts` importar o helper, ele entrou no `include` do
`tsconfig.node.json`, e o `.d.ts` que o build gera ao lado foi para o `.gitignore`.

**Alternativas rejeitadas**:

- **Uma só mensagem de erro para o quadro inteiro**, recomendada na revisão de layout; a aprovação
  manteve um aviso por bloco. Pode voltar se a duplicação incomodar.
- **Esconder o percentual quando o total é zero** e **trocar "Total de Demandas" por "Reclamações
  publicadas"** (o total só conta as publicadas): propostos, não adotados nesta entrega.

**Cobertura**: os componentes novos com lógica (`TransparencyStats`, `InteractionsPanel`) têm
teste próprio, mas continuam fora do número de cobertura, porque `components/sections/**` está no
`exclude` do Vitest desde quando as seções eram só apresentação.

**Validação**: 503 testes unitários; E2E da spec do quadro nos 5 projetos (135); suíte E2E inteira
no chromium (371). Conferido também contra o backend real, rodando local, com o build de produção:
CORS liberando a origem e as credenciais, nenhum erro no console, reclamação em moderação fora do
quadro, e uma recebida às 01:30 UTC mostrada no dia anterior, o do Brasil.

---

## 2026-10-22 — Cliente HTTP: chamada direta à API, com cookie, sem proxy do Vite

**Contexto**: primeira integração com o `faladoria-backend` (quadro de Transparência, depois o
painel). A sessão é um cookie `HttpOnly` gravado pela API, e o navegador só o envia quando o site
e a API são o **mesmo site** (mesmo domínio registrável). Em 2026-10-19 a cliente entregou o
domínio, e o backend decidiu (`faladoria-backend/docs/DECISIONS.md`, "Com domínio próprio", achado
F267): site em `faladoria.com.br`, API em `api.faladoria.com.br`, chamada direto pelo navegador.

```
faladoria.com.br  ──fetch(credentials: 'include')──►  api.faladoria.com.br   mesmo site: cookie vai
localhost:5173    ──fetch(credentials: 'include')──►  localhost:3000         mesmo site: cookie vai
```

**Decisão**: `src/shared/lib/api/apiRequest.ts`, um `fetch` fino, usado por todas as features:

- Endereço em `VITE_API_URL`. Sem ela, a chamada falha com erro de configuração, **antes** do
  `try` da rede, para não aparecer ao usuário como "verifique sua conexão".
- `credentials: 'include'` em toda chamada.
- `Content-Type: application/json` **só quando há corpo**: o Fastify recusa com `400` um corpo
  vazio declarado como JSON, e rotas como `reset-password` e `read-all` não têm corpo.
- Toda resposta de erro vira `ApiError` (`status`, `code`, `message`, `details`,
  `retryAfterSeconds`), espelhando o formato único da API (`docs/API.md`, seção 2). Resposta que
  não está nesse formato (HTML de proxy, `502` da plataforma) vira `UNEXPECTED_RESPONSE`; falha de
  conexão vira `NETWORK_ERROR` com `status: 0`. As telas decidem pelo `code`, nunca pelo texto.
- Cancelamento (`AbortError`) passa adiante sem virar `ApiError`, para quem cancelou poder ignorar.
- `204` devolve `undefined`; `202` (mensagem enviada, histórico pendente) devolve o corpo: é
  sucesso, não erro.

**Alternativas rejeitadas**:

- **Proxy do Vite em desenvolvimento** (`/api` → `localhost:3000`, sugestão da seção 2 do
  `docs/API.md` do backend, escrita para o plano antigo do rewrite do Vercel): faria o
  desenvolvimento ser mesma origem e a produção não, e CORS (`CORS_ORIGIN`, `credentials`) só
  seria exercitado no deploy. Chamando a API pelo endereço nos dois ambientes, um erro de CORS
  aparece já na máquina.
- **axios ou ky**: o que eles acrescentam (interceptors, retry) não é necessário aqui, e o retry
  ficará com a biblioteca de dados do servidor. `fetch` nativo não adiciona peso ao bundle.

**Testes**: `src/shared/lib/api/__tests__/apiRequest.test.ts` (18 casos, `fetch` substituído por
um mock): URL e parâmetros repetidos, caminho que já traz `?`, cookie, corpo e cabeçalho,
`204`/`202`, formato de erro, `details`, `Retry-After`, resposta fora do formato, falha de rede,
cancelamento e variável ausente. O comportamento real do cookie entre subdomínios só se confere
no deploy.

---

## 2026-10-22 — Auditoria: 5 avisos `high` novos fechados (`lint-staged` 16, override do `basic-ftp`)

**Contexto**: o passo "Security audit (all dependencies)" do CI (bloqueante desde 2026-09-16)
quebrou no PR #56 com 7 avisos `high`, todos em devDependencies e publicados depois da última
rodada. `pnpm audit --prod` continuava limpo.

**Processo** (o mesmo de 2026-09-16, na mesma ordem):

| Pacote                | Origem                          | Correção                                                                               | Passo                                            |
| --------------------- | ------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `vite` 6.4.3          | direto                          | 6.4.5, dentro de `^6.4.3`                                                              | `pnpm update`                                    |
| `source-map-js` 1.2.1 | `postcss`, `@tailwindcss/node`  | 1.2.2, dentro da faixa                                                                 | `pnpm update`                                    |
| `markdown-it` 14.3.2  | `markdownlint-cli`              | 14.3.3, dentro de `~14.3.0`                                                            | `pnpm update`                                    |
| `braces` 3.0.3        | `lint-staged` 15 → `micromatch` | **sem correção publicada**; o `lint-staged` 16.4.0 trocou `micromatch` por `picomatch` | `lint-staged` `^15` → `^16.4.0`                  |
| `basic-ftp` 5.3.1     | `@lhci/cli` → `get-uri`         | só na 6.2.1; nem o `get-uri` mais novo aceita a 6                                      | `pnpm.overrides` `"basic-ftp@<6.2.1": ">=6.2.1"` |

**Por que o override do `basic-ftp` é seguro**: a única quebra da 6.0.0 é recusar, por padrão,
host de transferência separado (proteção contra FTP bounce); a API que o `get-uri` usa não mudou.
E o caminho só roda para endereços `ftp://` num proxy PAC, que o Lighthouse CI não usa.

**Por que `lint-staged` 16.4.0 e não o 17**: o 17 exige Node 22.22.1; o CI roda Node 20. O 16.4.0
pede Node 20.17. O hook foi exercitado de verdade (`pnpm exec lint-staged` com arquivos em stage).

**Alternativa rejeitada**: incluir `GHSA-vfj7-8cjw-p6xm` (`braces`) e `GHSA-c475-qrg2-pj4r`
(`basic-ftp`) no `ignoreGhsas`. A allowlist fica só para o que não tem saída (`extract-zip`); os
dois tinham.

**Efeito colateral**: o `pnpm update` levou o `@axe-core/playwright` a 4.14, que aplica a regra
`label-content-name-mismatch` (WCAG 2.5.3, "Rótulo no nome"). Ela achou dois links de WhatsApp com
`aria-label` que não contém o texto visível. Corrigidos nesta mesma branch; ver
`TROUBLESHOOTING.md`.

**Resultado**: `pnpm audit --audit-level high` com saída 0 (sobram os dois `extract-zip` já
ignorados, 3 moderados e 1 baixo, abaixo do limite do CI). Tipos, lint, 448 testes unitários,
build e E2E chromium (369 passaram, 4 pulados de propósito) verdes.

---

## 2026-09-16 — E2E roda contra o build de produção real, não o dev server

**Contexto**: `playwright.config.ts` usava `webServer.command: 'pnpm dev'` — a suíte E2E sempre
testou o servidor de desenvolvimento (código não minificado, HMR, sem o code splitting real do
Rollup). Um E2E verde contra o dev server não garantia que o build minificado renderiza de forma
idêntica — risco concreto e já demonstrado nesta mesma rodada de padronização: o bug do
`vendor-react` vazio (ver decisão "DevDependencies atualizadas") só aparece no build de produção,
nunca no dev server.

**Decisão**: `webServer.command: 'pnpm build && pnpm preview'`; `baseURL`/`url` default mudado de
`http://localhost:5173` (porta do `pnpm dev`) para `http://localhost:4173` (porta do `pnpm
preview`, já configurada em `vite.config.ts`); `reuseExistingServer` fixado em `false` (antes era
`!process.env.CI`) — decisão deliberada: reaproveitar um preview já rodando localmente arrisca
servir um build desatualizado sem ninguém perceber, o que anula o propósito de testar contra o
build real. `.env.example`/README atualizados para o novo default de porta.

**Alternativa rejeitada**: manter `reuseExistingServer: !process.env.CI` (permitir reuso local).
Rejeitada — o ganho de velocidade não compensa o risco de dar falso positivo/negativo num E2E
rodando contra código que não é mais o que está em disco.

**Trade-off aceito**: cada rodada de E2E agora builda primeiro — mais lenta que apontar direto
pro `pnpm dev`. Na prática, medido nesta sessão, a suíte rodou **mais rápido** no total mesmo
com o build extra (build de produção + servidor `preview` respondem mais rápido que o dev server
com HMR ativo): ~2.9 min + 2.4 min (chromium, 374 testes) vs. ~6.8 min + 6.1 min medidos
anteriormente contra `pnpm dev` para o mesmo conjunto.

**Validação**: suíte completa (374 testes, chromium) rodada contra o novo fluxo build+preview,
100% verde — nenhum teste dependia de comportamento específico do dev server (HMR, source não
minificado). `pnpm type-check`/`lint`/`format:check` limpos.

---

## 2026-09-16 — Commitlint valida Conventional Commits no hook `commit-msg`

**Contexto**: Conventional Commits era só convenção manual — nada impedia um commit fora do
padrão (`tipo(escopo): mensagem`) de entrar no histórico. Mesmo gap identificado e corrigido no
`faladoria-backend`.

**Decisão**: `@commitlint/cli` + `@commitlint/config-conventional` como devDependency,
`commitlint.config.cjs` estendendo a config padrão, e um novo hook `.husky/commit-msg` rodando
`pnpm exec commitlint --edit "$1"`. README atualizado pra descrever os 3 hooks separadamente
(`pre-commit`/`commit-msg`/`pre-push`) — aproveitando pra corrigir uma imprecisão pré-existente
que dizia que o `pre-push` roda `type-check` (na verdade é o `pre-commit` que roda isso; o
`pre-push` só roda a suíte de testes).

**Validação**: testado empiricamente antes de confiar — `git commit -m "fixed stuff"` foi
rejeitado (`subject may not be empty`, `type may not be empty`), sem criar commit; a mesma
tentativa com uma mensagem no formato correto passou normalmente.

**Correção pós-review (CodeRabbit)**: `@commitlint/cli@21.x` inteiro (a versão instalada
inicialmente, `21.2.2`) declara `engines.node: ">=22.12.0"` — incompatível com o Node 20 que
este projeto usa de propósito (`package.json` e `ci.yml` fixam Node 20, decisão registrada na
entrada do pipeline de CI). O CI passou mesmo assim porque `pnpm` não bloqueia por `engines`
incompatível por padrão (sem `engine-strict` no `.npmrc`) — funcionaria por sorte até uma versão
futura do commitlint realmente depender de uma API exclusiva do Node 22+. Confirmado via `npm
view @commitlint/cli@20.5.3 engines` que a última versão da série `20.x` ainda declara
`>=v18`, compatível. Rebaixado `@commitlint/cli`/`@commitlint/config-conventional` de `21.2.2`
para `20.5.3` (par exato, mesma versão de release) em vez de subir o Node mínimo do projeto
inteiro por causa de uma devDependency — decisão de baseline de Node é maior que o escopo desta
branch. Reteste do hook (commit malformado rejeitado) confirmou que o downgrade não perdeu
funcionalidade.

---

## 2026-09-16 — DevDependencies atualizadas: 83 → 2 vulnerabilidades (residual sem correção)

**Contexto**: `pnpm audit` (total) reportava 83 vulnerabilidades — todas em devDependencies,
nenhuma em produção (`pnpm audit --prod` já estava limpo desde a correção do react-router-dom).
Pendência registrada no `ci.yml` desde o pipeline de CI inicial.

**Processo** (nunca um bump cego de tudo pra latest — o `pnpm outdated` mostrava major bumps
grandes demais para essa rodada, ex.: Vite 6→8, TypeScript 5→7, ESLint 9→10, `@sentry/react` 8→10.
Isso é trabalho de migração dedicado, fora do escopo de "fechar vulnerabilidades"):

1. `pnpm update` (sem `--latest`) — bump só dentro dos ranges semver já aceitos no
   `package.json`. Sozinho, resolveu 83 → 21.
2. As 21 restantes rastreadas via `pnpm why` até a origem: 100% vinham de só 2 pacotes,
   `@lhci/cli@0.14.0` e `markdownlint-cli@0.47.0`, ambos com versão mais nova disponível.
   Atualizados para `0.15.1`/`0.49.1` → 21 → 10.
3. As 10 restantes eram dependências transitivas profundas dentro do próprio `@lhci/cli`
   (`tmp`, `minimatch`, `uuid` — puxadas por `inquirer`/`chrome-launcher`/`lighthouse`), com
   correção publicada mas não adotada ainda pelo `@lhci/cli`. Forçadas via `pnpm.overrides`
   (sintaxe seletiva `"minimatch@>=10.0.0"` para não afetar outras major versions de `minimatch`
   na árvore) → 10 → 2.
4. As 2 finais são `extract-zip@2.0.1` (via `@lhci/cli` → `lighthouse` → `puppeteer-core` →
   `@puppeteer/browsers`) — **sem correção publicada** (`npm view extract-zip versions`
   confirma que 2.0.1 é a versão mais recente que existe). Não há nada a fazer até o
   `@puppeteer/browsers` trocar de dependência ou o `extract-zip` publicar um patch.

**Decisão**: as 2 vulnerabilidades residuais viram allowlist explícita via
`pnpm.auditConfig.ignoreGhsas` (`GHSA-jmr9-qjv8-65gv`, `GHSA-7pqw-9j4j-h8q3`) — permite que
`pnpm audit --audit-level high` volte a ter exit code 0, e o step "Security audit (all
dependencies)" no `ci.yml` volta a ser **bloqueante** (removido o `continue-on-error: true`).

**Por quê allowlist em vez de manter non-blocking pra sempre**: um audit non-blocking não é
monitorado de verdade (ninguém olha um step que nunca bloqueia nada) — vira ruído ignorado. Uma
allowlist explícita, com os IDs nomeados e o motivo documentado aqui, é revisitável: se um dia o
`extract-zip` publicar correção, o próximo `pnpm audit` vai voltar a acusar essas 2 (porque a
versão instalada não muda sozinha) e alguém vai precisar decidir ativamente se atualiza ou
mantém a allowlist — não fica esquecido silenciosamente.

**Efeito colateral encontrado e corrigido**: o bump do Vite/Rollup (`rollup` 4.55→4.63 via
`@sentry/vite-plugin`) quebrou o `manualChunks` de `vite.config.ts` — o chunk `vendor-react`
saiu do build com **0 bytes**, e o código do React inteiro (incluindo `react-dom`) foi parar
dentro do bundle principal (`index.js` cresceu de 282 KB para 311 KB). Investigando o build
anterior à mudança, percebi que esse `manualChunks` no formato de objeto
(`{ 'vendor-react': ['react', 'react-dom'] }`, decisão de 2026-05-22) já era **um bug
pré-existente, não detectado até agora**: o `vendor-react` "funcionando" antes tinha só 11.79 KB
minificado — pequeno demais pra conter `react` + `react-dom` de verdade (a dupla pesa
~140 KB minificados). Ou seja, o `react-dom` provavelmente já vinha vazando pro bundle principal
havia tempo, só que ninguém tinha inspecionado o tamanho dos chunks de perto.

**Correção**: `manualChunks` migrado do formato de objeto pro formato de função (recomendação
atual do Vite/Rollup 4.x — mais robusto pra diferenciar módulos por caminho real dentro de
`node_modules`, em vez de por nome de pacote isolado). Resultado real medido: `vendor-react`
passou a conter 223 KB (69 KB gzip) — `react` + `react-dom` de verdade, pela primeira vez — e
`index.js` caiu pra 100 KB. Total do bundle ficou praticamente igual (~372 KB antes e depois,
só redistribuído entre chunks), então não é regressão de peso — é a otimização de cache que a
decisão original de 2026-05-22 já pretendia, finalmente funcionando de verdade.

**Validação**: `pnpm type-check`/`lint`/`format:check`/`build` limpos. Suíte de 448 testes
unitários (97%+ cobertura) passando. Suíte E2E completa (374 testes) rodada em chromium contra o
build real, sem regressão. Smoke test manual contra `pnpm preview` (home → índice do Guia →
categoria) sem erros de console/página.

---

## 2026-09-16 — Limpeza de variáveis de ambiente mortas + `PLAYWRIGHT_BASE_URL` sincronizada

**Contexto**: `.env.example` tinha `VITE_APP_NAME`, `VITE_APP_ENV`, `VITE_API_URL`,
`VITE_GA_MEASUREMENT_ID`, `VITE_FEATURE_NEW_UI` e `VITE_FEATURE_BETA` — nenhuma delas era lida em
nenhum lugar do código (`grep` confirmou zero ocorrências fora do próprio `.env.example` e, no
caso de `VITE_GA_MEASUREMENT_ID`, da declaração de tipo em `global.d.ts`). São resíduo do template
inicial do Vite: o Google Analytics nunca foi de fato integrado (`index.html` tem até o
`dns-prefetch` do GTM comentado; `reportWebVitals.ts` só checa `window.gtag` defensivamente, nunca
lê a env var pra inicializá-lo). Na direção oposta, `PLAYWRIGHT_BASE_URL` é usada de verdade em
`playwright.config.ts` e já documentada no README, mas nunca esteve no `.env.example`.

**Decisão**: remover as 6 variáveis mortas do `.env.example` (e `VITE_GA_MEASUREMENT_ID` de
`global.d.ts`); adicionar `PLAYWRIGHT_BASE_URL=http://localhost:5173` ao `.env.example`.

**Alternativa rejeitada**: manter `VITE_API_URL` e as feature flags como "placeholder para uso
futuro" do dashboard/auth. Rejeitada — documentar uma variável que não faz nada ainda é mais
confuso do que ajuda; quando o dashboard existir de verdade, a env var certa entra junto com o
código que a consome, no PR que implementa aquela feature.

**Validação**: `grep` confirmou zero ocorrências restantes das 6 variáveis fora deste arquivo.
`pnpm type-check`/`lint`/`build` limpos.

---

## 2026-09-15 — URL do site vira variável de ambiente (`VITE_SITE_URL`)

**Contexto**: `src/shared/data/companyInfo.ts` tinha `url: 'https://faladoria-web.vercel.app'`
hardcoded com um comentário `// TODO: Update with real URL`. É usada em 11 lugares, todos
SEO/JSON-LD (canonical, `og:url`, structured data via `GuideCategoryPage`/`GuideArticlePage`/
`GuidePage`) — nunca em chamada de API. Contraria a regra do projeto de nunca hardcodear URLs.

**Decisão**: `url: import.meta.env.VITE_SITE_URL || 'https://faladoria-web.vercel.app'` — o
hardcoded de antes vira o fallback de **produção** (é a URL real já em uso, não um valor de dev)
para o caso da env var não estar definida no deploy, e permite configurar por ambiente (preview
vs. produção na Vercel) sem editar código. Adicionado `readonly VITE_SITE_URL: string` em
`global.d.ts`, `VITE_SITE_URL=http://localhost:5173` em `.env.example` (esse sim é só valor de
dev local — bem diferente do fallback do código), e documentado no README.

**Nome escolhido**: `VITE_SITE_URL`, não `VITE_APP_URL` (evita confundir com metadata de app tipo
PWA) nem `VITE_API_URL` (semanticamente a base do futuro cliente HTTP do dashboard — algo
completamente diferente da URL pública do próprio site usada em canonical/JSON-LD).

**Correção pós-review (CodeRabbit)**: `url` normaliza barra(s) final(is) antes de armazenar
(`.replace(/\/+$/, '')`). Motivo: o valor é concatenado direto com paths que já começam com `/` em
11 lugares (`${COMPANY_INFO.url}${GUIDE_ROUTES.root}`, `${url}/#website` em
`structuredData.ts`, etc.) — sem a normalização, configurar `VITE_SITE_URL` com barra final (erro
comum ao copiar URL do navegador) geraria barra dupla em toda URL de canonical/JSON-LD gerada.

**Validação**: os 11 usos continuam corretos — cobertos pelos testes E2E de SEO já existentes
(`tests/seo/metadata.spec.ts`, `tests/guide/*.spec.ts`), rodados sem `VITE_SITE_URL` definido
(usa o fallback) e confirmados passando. `pnpm build` limpo.

---

## 2026-09-15 — Triagem completa das falhas pré-existentes da suíte E2E

**Contexto**: pendência aberta na decisão "Job `e2e` do CI marcado non-blocking" (abaixo).
Investigação dedicada, arquivo por arquivo, rodando cada spec completo nos 5 browsers/projetos
localmente para confirmar cada correção antes de seguir para a próxima.

**Correção de rumo importante**: a "pista adicional" registrada na decisão anterior (hipótese de
`workers: 1` do CI causar vazamento de estado do SPA entre `page.goto()` sequenciais) **estava
errada**. Reproduzindo `guide-page.spec.ts` "should navigate back to guide page via breadcrumb"
isoladamente, sem `CI=true`, com workers paralelos padrão, a falha é 100% determinística em todos
os 5 browsers — não é isolamento de teste. Causa real: `GUIDE_CONTENT.seo.title` ("Como conseguir
pelo SUS", usado no `<title>` da página) e `GUIDE_CONTENT.hero.headline` ("Você tem direito à
saúde pública.", o H1 visível) são dois textos propositalmente diferentes (título de busca vs.
manchete persuasiva) — o teste comparava o H1 com o texto errado. Fica registrado aqui para não
repetir a mesma investigação errada numa sessão futura.

**Causas raiz encontradas, por categoria**:

1. **Regex/seletor desatualizado após rename** — `hero-section.spec.ts` esperava
   `faladoria_secundaria` (underscore, português); o asset real é `faladoria-secondary.svg` desde
   o commit `db5a688` ("rename assets... from Portuguese to English"), que não atualizou o teste.
2. **Testes copiados sem adaptar ao componente real** — `guide-category-page.spec.ts` verificava
   `<article>`/`<header>` (padrão do `GuideArticleLayout`, para UMA página de artigo), mas
   `GuideCategoryPage` corretamente usa `<section>` + `<header>` (é uma listagem de vários
   artigos, não um artigo único — `<article>` seria semanticamente errado aqui).
3. **Expectativa não bate com o texto real vigente** — `href="#transparencia"` esperado vs.
   `/#transparencia` real (proposital: `AccessibleLink` é `<a>` pura, sem interceptação do React
   Router, então o `/` garante navegação correta partindo de qualquer rota); CTA do
   `GuideHighlightSection` esperando a rota antiga `/guia-do-sus` em vez de
   `/como-conseguir-pelo-sus` (`GUIDE_ROUTES.root`); H1 comparado com `seo.title` em vez do
   `hero.headline` real (ver acima); FAQ testando um H3 visual duplicado que foi removido de
   propósito no commit `ef65ce6` ("replace aria-hidden h3 with visible h2") sem atualizar o teste.
4. **Seletor amplo demais (strict-mode violation)** — `how-it-works-section.spec.ts` filtrava
   `<p>` contendo "WhatsApp" e batia em 3 elementos (subtítulo + 2 descrições de step), não só o
   subtítulo pretendido.
5. **Tolerância de pixel rígida demais entre browsers** — teste de centralização exigia diferença
   de margem < 5px; WebKit reserva espaço de scrollbar de forma diferente do Chromium/Firefox,
   gerando ~10px de assimetria sem efeito visual real. Tolerância ampliada para 20px.
6. **Seletor não bate com a arquitetura real** — `performance-keywords.spec.ts` verificava
   `touch-friendly` só em `<button>` com texto visível; as CTAs reais do site são `<a>` (correto,
   são navegação) e os únicos `<button>` reais (menu hambúrguer/fechar) só têm ícone, sem texto
   visível (nome acessível via `aria-label`). Teste ampliado para considerar `button, a` e
   `aria-label` como nome acessível válido.

**Bugs reais de produto encontrados e corrigidos (não eram bug de teste)**:

- **`HomePage` removia seu próprio `canonical`/`og:url`**: `useDocumentMeta` só seta
  `canonical`/`og:url` quando um valor é passado; quando ausente, o hook **remove** ativamente
  essas tags do DOM. `HomePage.tsx` chamava `useDocumentMeta` sem `canonical` — o `<link
rel="canonical">` e `<meta property="og:url">` hardcoded no `index.html` para a home eram
  apagados assim que o React montava. Corrigido passando `canonical: COMPANY_INFO.url`.
  **Achado adicional, não corrigido nesta rodada** (fora do escopo dos testes falhando):
  `LegalPageLayout` (política de privacidade, termos de uso) tem a mesma omissão — nenhum teste
  cobre isso hoje, fica como pendência a avaliar.
- **Link de WhatsApp do rodapé sem indicação de nova aba**: todos os outros links externos do
  site incluem "(abre em nova aba)" no `aria-label` (WCAG 2.4.4); só o contato do rodapé
  ("Fale com a gente") não incluía. Corrigido em `footerContent.ts`.
- **5 violações reais de contraste de cor (WCAG 2.1 AA, `serious`)**, confirmadas via
  `@axe-core/playwright`, não hipóteses: `text-purple-dark`/`text-purple-medium` (tons pensados
  para fundo claro) sendo usados como texto sobre `bg-purple-deep`/`bg-purple-deepest` (quase
  preto) no rodapé (`FooterBrand`, `FooterMission`) — ratio medido de 2.52–3.29 contra o mínimo de
  4.5:1. Corrigido trocando para `text-lavender` (`#b3abf2`), que já existe na paleta e mede
  ~7.9–8.8:1 contra os mesmos fundos. Mais 2 casos de `text-gray-500` sobre fundos claros
  (`GuideHighlightSection`) medindo 3.89 e 4.39 — por pouco abaixo do mínimo; trocado para
  `text-gray-600` (~6.1–6.9:1).
- **Meta description das 17 categorias do Guia sem a palavra "SUS"** — decisão da usuária: em vez
  de relaxar o teste, reescrever as 17 descriptions (usadas tanto como meta description quanto
  como texto visível nos cards) incluindo "SUS"/"no SUS"/"pelo SUS" de forma natural, já que o
  produto inteiro é sobre o SUS e a palavra carrega peso de SEO real. Título da página já reforça
  "Guia do SUS" separadamente — sem risco de keyword stuffing.

**Validação**: cada um dos 14 arquivos de teste com falhas (ou tocados por alguma correção) foi
rodado completo nos 5 browsers/projetos localmente, um por um, antes de seguir para o próximo —
não só a suíte inteira no final. Os 4 arquivos de `tests/sections/` não tocados por nenhuma
correção (`about-section`, `problem-section`, `solution-section`, `transparency-section`) — que já
estavam verdes antes desta rodada e continuam sem relação com nenhuma mudança feita — foram
smoke-testados só em `chromium` em vez dos 5 browsers, para poupar a máquina (RAM/swap sob
pressão real durante a sessão — ver `.claude` memory sobre isso). `pnpm
type-check`/`lint`/`format:check`/`test:coverage` limpos (97%+ de cobertura, 448 testes).

**Concluído**: `continue-on-error: true` removido do job `e2e` em `ci.yml` — volta a ser
bloqueante, mesmo nível de garantia do `quality`. Branch protection da `main` atualizada
(`gh api PUT .../branches/main/protection`) para exigir os dois checks:
`required_status_checks.contexts: ["quality", "e2e"]` (antes só `quality`). A pendência registrada
na decisão abaixo está resolvida.

---

## 2026-09-15 — Repositório tornado público + branch protection em `main`

**Contexto**: branch protection com "required status checks" é indisponível em repositório
privado no plano free do GitHub (confirmado via API — 403 "Upgrade to GitHub Pro or make this
repository public"). Sem isso, o merge manual revisado era o único gate real, mesmo já com CI
rodando (ver decisão de 2026-09-14 sobre `.github/workflows/ci.yml`).

**Decisão**: repositório tornado público (`gh repo edit --visibility public`), e `main` protegida
com `required_status_checks` exigindo o job `quality` (não `e2e`, que é `continue-on-error: true`
de propósito — ver decisão anterior) e `enforce_admins: true`. Feito só depois do `ci.yml` já ter
rodado de verdade (branch anterior), pra saber o nome real do job a exigir.

**Por quê publicar em vez de manter privado**: este repositório é só o frontend público (landing
page + conteúdo do Guia do SUS) — sem segredo, sem lógica de negócio sensível ainda (as features
`auth/`/`dashboard/` nem existem no código). Não há risco de segurança real em expor o
código-fonte de uma página pública que qualquer visitante já vê renderizada no navegador.

**`enforce_admins: true`**: a proteção vale até pra quem tem acesso admin (a própria autora) —
sem bypass acidental de "sou admin, posso pular". Decisão deliberada, não um padrão default do
GitHub (que vem `false`).

**Validação**: `gh api repos/.../branches/main/protection` confirma
`required_checks: ["quality"]`, `strict: true`, `enforce_admins: true`. Esta própria branch
(`docs/branch-protection`) serve de teste empírico: se a proteção estiver funcionando, o merge
só deveria ser possível depois do check `quality` passar nela.

**Alternativa rejeitada**: manter privado e aceitar não ter branch protection. Rejeitada porque
o CI sem enforcement automático depende inteiramente de alguém lembrar de olhar a aba Checks
antes de mergear — o mesmo tipo de "confiar na memória" que a auditoria de qualidade já
identificou como frágil em outros pontos deste projeto.

---

## 2026-09-14 — Job `e2e` do CI marcado non-blocking: suíte E2E já tem falhas pré-existentes

**Contexto**: primeira execução real do `ci.yml` (PR #48). O job `quality` passou limpo. O job
`e2e` falhou — 105 testes falharam no ambiente do GitHub Actions, espalhados por
`chromium`/`firefox`/`webkit`/`Mobile Chrome`/`Mobile Safari`. Investigação confirmou que **não
tem relação com o CI em si nem com nenhuma mudança desta rodada de padronização** — nenhum
arquivo de `src/`/`tests/` foi tocado nas branches que levaram até aqui, só ferramental/config.

Pelo menos uma causa raiz concreta foi confirmada, reproduzindo localmente de forma idêntica:
`tests/sections/hero-section.spec.ts:44` espera `toHaveAttribute('src', /faladoria_secundaria/)`
(com underscore) mas o asset real é `faladoria-secondary.svg` (com hífen) — um regex errado que
nunca poderia passar contra `pnpm dev` (que sempre serve o caminho raw do asset, sem hash), em
nenhum ambiente. Rodando localmente a mesma suíte antes desta branch (nas duas comparações
antes/depois do bump do react-router-dom, ver decisão de 2026-09-14 sobre essa branch), 33
falhas já apareciam consistentemente, concentradas em `webkit`/`Mobile Chrome`/`Mobile Safari` —
o número maior no GitHub Actions (105) sugere que o ambiente da CI (CPU mais fraca, sem cache
morno do Vite) expõe timeouts/falhas adicionais em `chromium`/`firefox` que não apareciam nesta
máquina de desenvolvimento.

**Decisão**: `continue-on-error: true` no job `e2e` — continua rodando e reportando (nada fica
escondido, o relatório do Playwright sobe como artefato), mas não bloqueia o pipeline nem o
merge. Mesmo padrão já usado pro step de audit de devDependencies no job `quality`: visibilidade
sem bloqueio, até uma rodada de triagem dedicada resolver as causas.

**Por quê não corrigir agora**: são dezenas de testes com causas potencialmente distintas (pelo
menos um regex errado confirmado, possivelmente mais — não investigado exaustivamente). Corrigir
tudo agora inflaria uma branch que é sobre criar o pipeline de CI, não sobre auditar a suíte E2E
inteira. Fica registrado como pendência real, não escondida.

**Alternativa rejeitada**: não mergear o CI até a suíte E2E estar 100% verde. Rejeitada porque
bloquearia todo o resto da fila de padronização (e os próximos projetos) por um problema que já
existia antes desta rodada e que merece sua própria investigação, não uma correção apressada
só para desbloquear esta branch.

**Pendência**: triar e corrigir as falhas pré-existentes da suíte E2E, numa rodada dedicada fora
da fila de padronização. Processo sugerido: baixar o relatório HTML do Playwright (artefato
`playwright-report` do job `e2e` em qualquer execução do CI), agrupar as falhas por causa raiz
(regex/seletor errado vs. timeout/timing vs. diferença real de comportamento por engine),
corrigir uma causa raiz por vez (não teste por teste), revalidando a suíte completa entre cada
correção. Só depois de zerar as falhas, remover o `continue-on-error: true` do job `e2e`.

**Pista adicional (execução de 2026-09-15)**: várias falhas mostram conteúdo de uma página/
categoria aparecendo onde outra era esperada — ex.: `guide-page.spec.ts` "should navigate back to
guide page via breadcrumb" encontrou o `h1` de "Você tem direito à saúde pública." (categoria
`seus-direitos`) em vez de "Como conseguir pelo SUS" (índice do Guia); `guide-category-page.spec.ts`
"should redirect to guide page for unknown slugs" teve o mesmo sintoma. O CI roda com
`workers: 1` (`playwright.config.ts`, `workers: process.env.CI ? 1 : undefined`) — hipótese a
verificar primeiro na triagem: estado do SPA (React Router client-side) não resetando por
completo entre `page.goto()` sequenciais no mesmo worker, fazendo uma navegação "vazar" conteúdo
da página do teste anterior. Se confirmado, a causa seria estrutural (afeta potencialmente todo
teste que navega entre páginas), não um bug isolado por teste — o que mudaria a ordem de
prioridade da triagem sugerida acima (investigar isso primeiro, antes de ir teste por teste).

**Resolvido em 2026-09-15** — ver decisão "Triagem completa das falhas pré-existentes da suíte
E2E" no topo deste arquivo. A hipótese de `workers: 1`/vazamento de estado acima **não se
confirmou**: a causa real era um teste comparando o H1 com o texto errado (`seo.title` em vez de
`hero.headline`), determinística em qualquer configuração de workers.

---

## 2026-09-14 — Pipeline de CI/CD: `.github/workflows/ci.yml`

**Contexto**: não existia `.github/workflows/` nenhum — nada bloqueava um build quebrado de ir
pro Vercel, que faz auto-deploy a cada push sem gate nenhum. Maior gap da rodada de padronização
deste repositório.

**Decisão**: dois jobs paralelos:

- **`quality`**: secret scan (`gitleaks/gitleaks-action@v2`) → `pnpm audit --prod` (bloqueante)
  → `pnpm audit` total (não-bloqueante — ver decisão de devDependencies, ainda pendente) →
  type-check → lint → format:check → `test:coverage` → SonarCloud (condicionado a
  `SONAR_TOKEN`) → build → **Lighthouse CI** (`treosh/lighthouse-ci-action@v12`, sem gate de
  secret) → upload de source maps pro Sentry (condicionado às 3 env vars **e** só em push pra
  `main` — diferente do `faladoria-backend`: aqui a Vercel faz deploy automático a cada push,
  então subir source map em toda PR poluiria o histórico de releases do Sentry com builds que
  nunca chegam a produção).
- **`e2e`**: instala browsers do Playwright (`--with-deps`) e roda `pnpm test:e2e` — separado do
  `quality` porque o setup de browsers é pesado e não deve atrasar o feedback rápido de
  lint/type-check.

`node-version: 20` (não 24 como o `faladoria-backend`) — bate com o `engines` mínimo já
declarado no `package.json` deste projeto; alinhar as versões de Node entre os dois repositórios
é decisão da usuária, fora do escopo desta rodada.

**Observações registradas, não resolvidas nesta branch**:

- **Sem branch protection disponível** no plano atual do GitHub (privado + free, confirmado via
  API — 403 "Upgrade to GitHub Pro or make this repository public"). O merge manual revisado
  continua sendo o único gate real até o repositório se tornar público ou a conta virar paga.
- **`e2e` roda contra `pnpm dev`** (servidor de desenvolvimento), não contra o build de
  produção — `playwright.config.ts` já define isso, não foi mudado nesta rodada. Um E2E verde
  não garante 100% que o build minificado renderiza de forma idêntica.
- **`pnpm audit` total não-bloqueante** — as 83 vulnerabilidades pré-existentes em
  devDependencies (Vite/Rollup/PostCSS/cadeia do `@lhci/cli`) ficam visíveis no CI, mas não
  travam o build até serem resolvidas numa rodada própria.

**Validação**: `pnpm audit --prod` limpo, `type-check`/`lint`/`format:check` limpos,
`test:coverage` em 97%+ (ver decisão anterior), `pnpm build` ok, `pnpm exec lhci autorun` contra
o build real passou sem nenhuma assertion falhando.

---

## 2026-09-14 — `thresholds` de cobertura do Vitest estava quebrado desde a migração pra v4

**Contexto**: `vitest.config.ts` declarava `coverage.thresholds.global.{branches,functions,lines,statements}`. Rodando `pnpm test:coverage` com a cobertura real em ~72% (bem abaixo dos 80% configurados), o comando saía com exit code 0 — nenhum erro, nenhum aviso. O bug: o tipo `Threshold` do Vitest 4 (`@vitest/coverage-v8@^4.0.0`, já usado neste projeto) é plano —
`branches | functions | lines | statements` direto em `thresholds`, sem wrapper `global`. Essa
sintaxe era válida na v2/v3; na v4 a chave `global` é simplesmente desconhecida e ignorada, então
nenhum threshold real é aplicado, silenciosamente, desde que o projeto migrou pra v4.

**Decisão**: `thresholds: { branches: 80, functions: 80, lines: 80, statements: 80 }`, sem
wrapper. Confirmado empiricamente: antes da correção, `pnpm test:coverage` saía com exit 0
mesmo com ~72% de cobertura real; depois, sai com exit 1 e lista cada métrica que não bate o
threshold — só então foi possível confiar que o gate está funcionando de verdade.

**A cobertura real revelada pela correção** (~63-78% dependendo da métrica) foi tratada em duas
frentes, não escondida atrás de um número mais baixo:

1. **`coverage.exclude` ampliado** para arquivos que o próprio `CLAUDE.md` deste projeto já diz
   que não precisam de teste unitário: "Data constants / static config objects → No" (conteúdo
   estático dos `*Content.ts`, artigos do Guia, categorias) e "Pure presentational components
   (no logic, no hooks, no interactions) → No — prefer E2E" (seções da landing page, subcomponentes
   triviais do footer, ícones puros, páginas finas como `NotFoundPage`/`GuidePage`). Todos esses
   já têm cobertura via `tests/sections/*.spec.ts`/`tests/layout/*.spec.ts` (Playwright) — excluir
   da métrica de cobertura unitária não remove teste nenhum, só para de contar contra um número
   que a própria convenção do projeto diz que não se aplica a eles.
2. **Testes reais novos** para os arquivos que tinham lógica de verdade e zero cobertura:
   `sentry.ts` (branch de `beforeSend` filtrando extensões de browser/scripts externos),
   `reportWebVitals.ts` (branches dev/produção do `sendToAnalytics`), `structuredData.ts`
   (`createBreadcrumb`/`createFaqStructuredData`), `FooterContact.tsx`/`FooterLinks.tsx`
   (renderização condicional de link interno/externo/sem-href), `BreadcrumbSchema.tsx` (mesma
   lógica de `isLastItem` já teorizada em `structuredData.ts`, agora testada na camada de
   componente), `PageShell.tsx` (estado do sidebar mobile e atributo `inert`).

**Resultado**: 97.45% statements / 95.07% branches / 98.68% functions / 97.35% lines — threshold
de 80% batendo de verdade, não por acaso.

**Alternativa rejeitada**: baixar o threshold pra bater com a realidade atual (~70%) sem separar
o que é gap real do que é métrica mal-configurada. Rejeitada porque misturaria dívida técnica de
verdade (`sentry.ts` sem teste) com arquivos que a própria convenção do projeto nunca esperou que
fossem testados no Vitest — um threshold mais baixo escondendo os dois tipos de lacuna igualmente
não ajudaria a saber, no futuro, se uma queda de cobertura é motivo de alerta ou não.

---

## 2026-09-14 — Atualização do react-router-dom: 12 vulnerabilidades reais em produção

**Contexto**: `pnpm audit --prod` reportava 12 advisories, todas em `react-router@7.13.0`
(dependência transitiva de `react-router-dom@7.13.0`, fixada exata no lockfile) — incluindo
achados classificados como RCE ("arbitrary constructor invocation... leading to Unauth RCE") e
DoS. `package.json` já declarava `^7.13.0`, faixa que permite patch/minor.

**Investigação do pin**: `git log` mostra que `react-router-dom` foi adicionado em 2026-02-12
(`feat(routing): add React Router with BrowserRouter setup`) e o lockfile nunca mais foi tocado
especificamente por essa dependência depois disso — não é pin intencional documentado em nenhum
lugar, é lockfile parado há 7 meses.

**Decisão**: `pnpm update react-router-dom` → `7.13.0` para `7.18.3` (dentro do range `^7.13.0`
já declarado, resolveu tanto `react-router-dom` quanto sua dependência transitiva
`react-router`). `pnpm audit --prod` confirmado limpo depois ("No known vulnerabilities found").

**Validação**: `type-check`, `lint`, `build` limpos. `test:coverage` com os 415 testes unitários
passando (a % de cobertura reportada não é confiável neste momento — ver decisão separada sobre o
bug do `thresholds` do Vitest 4, investigado e corrigido em paralelo a esta branch). Suíte E2E
completa (5 browsers/projetos) rodada duas vezes — antes e depois do bump — pra isolar o que era
regressão real do que já existia:

- **1749 passaram, 21 skipped, 33 falharam** — as mesmas 33 falhas ocorrem **de forma idêntica**
  rodando a suíte contra o código original (antes do bump, via `git stash` temporário +
  reinstalação do lockfile antigo). Confirma que nenhuma delas foi causada pelo bump.
- As 33 falhas pré-existentes estão concentradas exclusivamente em `webkit`, `Mobile Chrome` e
  `Mobile Safari` (zero falhas em `chromium`/`firefox` desktop) e cobrem testes sem nenhuma
  relação com roteamento (FAQ, Hero, WCAG/axe, canonical URL) — abrir como investigação própria,
  fora do escopo desta branch (ver pendência abaixo).
- Achado lateral durante a investigação: os browsers Firefox e WebKit do Playwright não estavam
  instalados nesta máquina (`pnpm exec playwright install` resolveu) — a primeira tentativa de
  rodar a suíte completa falhou só por isso, não por causa do código.

**Pendência**: investigar por que 33 testes falham consistentemente em WebKit/viewports mobile,
independente do react-router-dom — provável causa comum (timing de carregamento de imagem,
regra de contraste/touch-target específica de viewport pequeno, ou comportamento de render
específico do motor WebKit). Não é uma regressão desta branch, mas é uma lacuna real de
cross-browser coverage que valeria investigar numa rodada própria.

---

## 2026-09-14 — Lighthouse CI configurado com thresholds derivados empiricamente

**Contexto**: `@lhci/cli` já era devDependency e existia o script `pnpm lighthouse`, mas não
havia `lighthouserc.cjs` nenhum — rodar o script falhava. O padrão global
(`~/.claude/CLAUDE.md`) exige Lighthouse CI rodando a cada push em todo projeto com frontend.

**Processo empírico** (não chutado): `pnpm build`, depois `pnpm exec lhci collect` 3x contra 4
páginas-arquétipo (Home `/`, índice do Guia `/como-conseguir-pelo-sus`, uma categoria
`/como-conseguir-pelo-sus/consulta`, um artigo real
`/como-conseguir-pelo-sus/consulta/como-agendar-consulta`) usando `staticDistDir: './dist'` +
`isSinglePageApplication: true` — **o mesmo modo que vai rodar de verdade no CI**, não um
`pnpm preview` isolado (que mediu números mais otimistas por não competir por CPU com o próprio
processo do LHCI rodando Chrome headless). Medianas observadas por página:

| Página        | Performance | A11y | Best Practices | SEO | LCP (mediana) |
| ------------- | ----------- | ---- | -------------- | --- | ------------- |
| Home          | 0.87        | 0.97 | 0.96           | 1.0 | 2546ms        |
| Guia (índice) | 0.88        | 0.96 | 1.0            | 1.0 | 2788ms        |
| Categoria     | 0.89        | 0.96 | 1.0            | 1.0 | 2955ms        |
| Artigo        | 0.80        | 0.96 | 1.0            | 1.0 | 3782ms        |

**Decisão**: `lighthouserc.cjs` com thresholds `error` para as 4 categorias e para
LCP/CLS, `warn` para TBT/Speed Index (métricas secundárias, mais ruidosas — TBT chegou a 1596ms
numa rodada isolada da Home, Speed Index a 4464ms numa do artigo, ambos outliers de uma única
execução). Threshold de cada categoria fica com margem abaixo da pior mediana observada entre as
4 páginas (ex.: performance pior mediana 0.80 → threshold 0.70), usando
`aggregationMethod: 'median'` em cada assertion — o CI sempre calcula a mediana real das 3
execuções daquele run, o número no config é só o piso de aprovação, não um valor fixo copiado.
Validado rodando `pnpm exec lhci autorun` de ponta a ponta contra o config final antes de
commitar — passou limpo.

**Pendência conhecida, não escondida**: a página de artigo (LCP mediana 3782ms) já está acima da
meta de 2.5s do próprio `CLAUDE.md` deste projeto ("Core Web Vitals: LCP < 2.5s"). O threshold do
Lighthouse CI (4400ms) protege contra regressão _adicional_ a partir de hoje, não substitui a
otimização real da página — suspeita inicial é a imagem de capa/hero do artigo não estar
recebendo o mesmo tratamento de prioridade/otimização das outras páginas. Investigar quando o
Lighthouse CI já estiver rodando em CI real por um tempo (mais dados, menos ruído de máquina
única).

**Alternativa rejeitada**: usar `assertMatrix` para thresholds distintos por página (LCP da Home
mais apertado que o do artigo, por exemplo) em vez de um único threshold uniforme calibrado pela
pior página. Seria mais preciso, mas adicionaria complexidade de configuração desproporcional ao
estágio atual do projeto (4 páginas, ainda sem dashboard) — considerar `assertMatrix` se o
número de páginas/arquétipos crescer o suficiente pra um único piso ficar frouxo demais pras
páginas mais leves.

---

## 2026-09-14 — Remoção de 7 documentos genéricos de template

**Contexto**: Auditoria de padronização (mesma rodada aplicada antes ao `portfolio` e ao
`faladoria-backend`) encontrou 7 arquivos de documentação que descreviam uma stack diferente da
real deste projeto: `docs/ARCHITECTURE.md` (mencionava TanStack Query como "API Client" — o
projeto não tem nenhum cliente de API ainda), `docs/BETTER-AUTH-GUIDE.md` (guia de integração
Better Auth com um backend genérico Hono + Drizzle + Postgres — a integração real será com o
`faladoria-backend`, que é Fastify + MongoDB), `docs/FOLDER-STRUCTURE.md` (estrutura de pastas
genérica, divergente da real já documentada em `CLAUDE.md`), `docs/SETUP-GUIDE.md` (lido por
completo: `.eslintrc.cjs` no formato legado quando o projeto usa flat config, `tailwind.config.js`
quando a v4 real usa `@theme` em `src/index.css`, aliases `@components`/`@utils`/`@hooks` que não
existem — os reais são `@shared`/`@features`/`@assets`, API antiga do Sentry
`Sentry.BrowserTracing()`/`Sentry.Replay()`), `docs/CONTRIBUTING.md` (lido por completo: 100%
genérico, nada que não esteja já e melhor coberto pelo `CLAUDE.md` real), `docs/CHANGELOG.md`
(lido por completo: abre com "mudanças notáveis **neste template**" e lista TanStack Router/Vite
5 no "Core Stack") e `QUICKSTART.md` na raiz (achado durante a implementação desta branch, não
listado na auditoria original — é um checklist de "como iniciar um novo projeto a partir deste
template", com `gh repo create ... --template seu-usuario/react-vite-template` e links pros 6
arquivos acima).

**Decisão**: Deletar os 7 arquivos. Mantidos: `docs/DECISIONS.md`, `docs/TROUBLESHOOTING.md`,
`docs/TESTES.md`, `docs/TESTES-SEO.md` — confirmados como documentação genuína e específica do
projeto real.

**Por quê**: Documentação errada é pior que nenhuma documentação — um guia de auth descrevendo um
backend que não existe (Hono/Drizzle/Postgres) enganaria quem for implementar a integração real
com o `faladoria-backend` quando a feature `auth/` for construída. `README.md` não referenciava
nenhum dos 7 arquivos (confirmado via grep antes de apagar), então a remoção não quebra nenhum
link existente.

**Alternativa rejeitada**: Reescrever os 6 documentos (menos `QUICKSTART.md`, achado depois) para
refletir a stack real, em vez de apagar. Rejeitada porque nenhum descreve nada específico do
projeto que não esteja já coberto, com mais precisão, no `CLAUDE.md` real — manter os arquivos só
para reescrevê-los criaria duas fontes de verdade para a mesma informação.

---

## 2026-06-24 — Headings de seção sem prefixo numérico em `InformationalStepCard`

**Contexto**: `GuideArticleLayout` divide os blocos de conteúdo em dois tipos de seção:

- `ProceduralStepSection` — renderiza quando há `action-step` no grupo. Exibe o título do H2 sem prefixo numérico.
- `InformationalStepCard` — renderiza quando não há `action-step`. Exibia `{stepNumber}. {heading}` no H2.

A primeira seção de qualquer artigo é sempre `ProceduralStepSection` (passo a passo). As seguintes, sendo `InformationalStepCard`, apareciam numeradas a partir de **2**, criando uma sequência visualmente quebrada: passos 1, 2, 3 → "2. Cronograma" → "3. O que é avaliado".

**Decisão**: Remover o prefixo `{stepNumber}.` do `<h2>` em `InformationalStepCard`. Remover também o badge numérico de fallback na caixa de ícone — a caixa só é renderizada quando um ícone for explicitamente definido no heading (`icon: 'syringe'` etc.). O `stepNumber` continua sendo usado exclusivamente no `id` do heading (para `aria-labelledby`).

**Por quê**: A numeração de seções só faz sentido quando todas as seções a exibem. Como `ProceduralStepSection` não exibe — e é sempre a primeira — as seções seguintes aparecem numeradas a partir de 2, o que confunde o leitor. Headings de artigo não são passos de um fluxo sequencial a ser seguido: são âncoras de navegação dentro do conteúdo.

**Alternativas rejeitadas**:

- Adicionar o número também em `ProceduralStepSection` — criaria conflito com a numeração dos `action-steps` internos (que já são numerados 1, 2, 3 dentro da seção).
- Manter o badge mas com um ícone genérico de fallback — um ícone genérico sem significado semântico é ruído visual. Sem ícone explícito, a seção fica mais limpa sem a caixa.

---

## 2026-06-15 — `role='note'` + `aria-label` para callout de emergência estático

**Contexto**: O `EmergencyCallout` usava `role='alert'`, que é uma live region do ARIA projetada para conteúdo que aparece dinamicamente no DOM. Esse callout é conteúdo estático presente na página ao carregar.

**Decisão**: Substituir `role='alert'` por `role='note'` com `aria-label={block.title ?? 'Atenção'}`.

**Por quê**: `role='alert'` em conteúdo estático tem comportamento imprevisível entre leitores de tela — alguns ignoram, outros interrompem a leitura ao carregar a página. `role='note'` é a semântica correta para conteúdo suplementar importante e estático. O `aria-label` garante que o bloco tenha um nome acessível disponível para tecnologias assistivas.

**Alternativa rejeitada**: Manter `role='alert'` — semânticamente incorreto para conteúdo estático segundo a spec WAI-ARIA.

---

## 2026-06-15 — `SimpleCallout` como base compartilhada para callouts

**Contexto**: `TipCallout`, `WarningCallout` e `DefaultCallout` tinham ~85% do código idêntico — mesma estrutura JSX, mesma lógica condicional, mesmas classes base. Apenas ícone e cores variavam.

**Decisão**: Extrair `SimpleCallout` interno que recebe `containerClassName`, `iconClassName` e `icon` como props. As três variantes tornaram-se wrappers de 5 linhas.

**Por quê**: Elimina duplicação concreta (DRY), centraliza qualquer ajuste visual futuro num único lugar e mantém o mapa `CALLOUT_VARIANTS` intacto (OCP — adicionar variante nova não toca no código existente).

**Alternativa rejeitada**: Manter os três componentes separados — mudança visual precisaria ser replicada em três lugares.

---

## 2026-06-15 — Campo `ordered` no tipo `list` de `ArticleBlock`

**Contexto**: Listas de passos numerados ("1. ...", "2. ...") eram renderizadas como `<ul>` com bullet CSS. O resultado era marcador visual + prefixo numérico no texto — semanticamente incorreto (`<ul>` implica itens sem ordem relevante).

**Decisão**: Adicionar `ordered?: boolean` ao tipo `{ type: 'list' }` em `ArticleBlock`. Quando `true`, `StepBlockRenderer` renderiza `<ol>` sem bullet CSS; o prefixo "N." no texto provê a numeração visual. Não usar `list-style` automático do browser para manter controle total de estilo.

**Por quê**: `<ol>` é o elemento HTML semântico correto para sequências ordenadas. Leitores de tela anunciam itens de `<ol>` diferente de `<ul>`, o que importa para instruções passo a passo.

**Alternativa rejeitada**: Auto-detectar listas ordenadas pelo conteúdo (`item.startsWith('1.')`) — frágil e acoplado ao formato do texto.

---

## 2026-01-19 — pnpm como gerenciador de pacotes

**Contexto**: O projeto foi iniciado a partir do `react-vite-template`, que usa `npm`. Na configuração do Faladoria, foi feita a migração.

**Decisão**: `pnpm@9.15.0`, declarado em `package.json` com `"packageManager"` e `"engines"`.

**Por que pnpm e não npm ou yarn:**

| Critério                  | npm                                                   | yarn        | pnpm                                                       |
| ------------------------- | ----------------------------------------------------- | ----------- | ---------------------------------------------------------- |
| Velocidade de install     | Lento                                                 | Médio       | Rápido — reutiliza o store global                          |
| Espaço em disco           | Alto — copia tudo por projeto                         | Alto        | Baixo — content-addressable store compartilhado            |
| Segurança de dependências | Permissivo — acessa qualquer pacote no `node_modules` | Permissivo  | Estrito — só acessa o que está declarado em `package.json` |
| Lockfile                  | `package-lock.json`                                   | `yarn.lock` | `pnpm-lock.yaml` — mais determinístico                     |
| Workspaces (monorepo)     | Funcional                                             | Bom         | Melhor suporte nativo                                      |

O ponto mais crítico é a **segurança de dependências**: o pnpm usa links simbólicos e impede que um pacote acesse dependências de outros pacotes que não declarou explicitamente. Isso previne bugs sutis por phantom dependencies — quando o código funciona localmente mas quebra em CI por depender de um pacote não declarado.

**Alternativas rejeitadas**: `npm` (permissivo, lento, sem as garantias de isolamento) e `yarn` (sem vantagem clara sobre pnpm para este tipo de projeto).

---

## 2026-01-21 — Estrutura feature-based com shared/

**Contexto**: O projeto parte de uma landing page mas está previsto para crescer com auth e dashboard. Era necessário escolher uma estrutura que funcionasse tanto agora quanto na fase seguinte.

**Decisão**: Estrutura `features/` + `shared/` com regra de separação explícita.

**Regra central**: se apenas uma feature usa o código → vai para `features/<nome>/`. Se duas ou mais usam → vai para `shared/`. Sem exceções.

**Por que não uma estrutura por tipo** (`components/`, `hooks/`, `utils/` na raiz):

- A estrutura por tipo escala mal: quando o projeto cresce, `components/` vira um arquivo de 30+ itens sem relação entre si.
- Features grandes (dashboard) se tornam impossíveis de rastrear — tudo está misturado.
- Deletar uma feature exige caçar arquivos espalhados em vários diretórios.

**Pela estrutura feature-based**:

- Cada feature é um módulo autocontido. Deletar a feature `guide/` é deletar uma pasta.
- A API pública de cada feature é exposta exclusivamente via `index.ts` — nenhum módulo externo importa de caminhos internos.
- O `shared/` só cresce quando de fato existe reuso real (regra dos dois usos), não por antecipação.

**Decisão conexa**: a estrutura `features/` foi consolidada antes de iniciar o desenvolvimento de auth/dashboard (conforme CLAUDE.md), para que a base seja consistente desde o início.

---

## 2026-01-21 — Tailwind CSS v4 (novo pipeline)

**Contexto**: A v4 do Tailwind mudou radicalmente a configuração — não usa mais `tailwind.config.js` como arquivo central e o plugin de Vite substitui o PostCSS.

**Decisão**: Tailwind v4 com `@tailwindcss/vite` plugin e configuração em `src/index.css` via diretivas `@theme`.

**Diferenças críticas em relação à v3:**

| Aspecto             | v3                   | v4                                |
| ------------------- | -------------------- | --------------------------------- |
| Configuração        | `tailwind.config.js` | `@theme {}` no CSS                |
| Integração com Vite | PostCSS plugin       | Plugin nativo `@tailwindcss/vite` |
| Gradientes          | `bg-gradient-to-br`  | `bg-linear-to-br`                 |
| Performance         | Boa                  | Melhor — engine em Rust (Oxide)   |

**Atenção**: ao copiar classes de exemplos, snippets ou IA treinados na v3, `bg-gradient-to-*` não funciona. Usar `bg-linear-to-*`. Ver [TROUBLESHOOTING.md](TROUBLESHOOTING.md#classe-bg-gradient-to-br-não-aplica-gradiente).

---

## 2026-01-21 — Sentry como serviço de monitoramento de erros

**Decisão**: `@sentry/react` para monitoramento de erros e `@sentry/vite-plugin` para upload de source maps.

**O que o Sentry monitora neste projeto:**

- Exceções JavaScript não tratadas em produção
- Core Web Vitals (LCP, INP, CLS) via `web-vitals`
- Stack traces legíveis via source maps (arquivos `.map` são removidos do `dist/` após upload)

**Configuração de segurança**: o `sentryVitePlugin` só é ativado quando as três variáveis de ambiente de CI estão presentes (`SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT`). Em builds locais o plugin não é carregado — evita erros de configuração no ambiente de desenvolvimento.

**Fallback seguro**: `src/shared/lib/sentry.ts` emite `console.warn` se o DSN não estiver configurado, sem quebrar a aplicação.

---

## 2026-01-24 — Estrutura do tsconfig em quatro arquivos

**Contexto**: Um único `tsconfig.json` para toda a aplicação gera conflitos entre os tipos do código de produção (sem `vitest/globals`, sem `@testing-library/jest-dom`) e o código de teste.

**Decisão**: Separação em quatro arquivos com responsabilidades distintas.

| Arquivo              | Responsabilidade                                                                         |
| -------------------- | ---------------------------------------------------------------------------------------- |
| `tsconfig.json`      | Arquivo raiz — apenas declara as referências. Usado por editores e pelo `tsc -b`.        |
| `tsconfig.app.json`  | Código de produção (`src/`). `composite: true`, exclui arquivos de teste.                |
| `tsconfig.node.json` | Arquivos de configuração (`vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`). |
| `tsconfig.test.json` | Testes unitários — adiciona tipos `vitest/globals` e `@testing-library/jest-dom`.        |

**Importante**: o `tsconfig.test.json` usa `extends: ./tsconfig.app.json` e `include: ["src", "tests"]` — não usa `references`. Ver [TROUBLESHOOTING.md](TROUBLESHOOTING.md#ts6310-referenced-project-may-not-disable-emit) para o histórico do erro que levou a essa decisão.

---

## 2026-05-22 — TypeScript target ES2022

**Contexto**: O projeto partiu com target `ES2020`. A migração foi feita junto com o reforço da configuração de build.

**Decisão**: `"target": "ES2022"` no `tsconfig.app.json`.

**Por que ES2022 e não ES2020:**

- Suporte nativo a `Array.at()`, `Object.hasOwn()`, top-level `await` e class fields — sem necessidade de polyfill
- O `build.target` no `vite.config.ts` também está em `es2022`, garantindo consistência entre TypeScript e Rollup
- Todos os browsers modernos suportam ES2022. O suporte a browsers legados (IE11, pre-Chromium Edge) não é um requisito deste projeto

---

## 2026-05-22 — Husky: testes unitários no pre-push, não no pre-commit

**Contexto**: Precisávamos definir em qual hook os testes seriam executados automaticamente.

**Decisão**: Testes unitários (`pnpm test`) rodam no `pre-push`. No `pre-commit`, apenas lint-staged (ESLint + Prettier) e `type-check`.

**Raciocínio**:

- O `pre-commit` é executado com muita frequência (a cada `git commit`). Adicionar os testes ali tornaria o fluxo de trabalho lento — um commit de ajuste de texto não precisa rodar 144 testes.
- O `pre-push` é o gate correto: antes de o código ir para o repositório remoto, os testes garantem que nada está quebrado.
- Os testes E2E (Playwright) **não estão em nenhum hook** — são lentos demais e exigem servidor ativo. São executados manualmente antes do deploy.

---

## 2026-05-22 — Code splitting manual no Vite

**Contexto**: Por padrão, o Rollup tenta dividir a bundle automaticamente, mas vendor chunks grandes ficam misturados.

**Decisão**: `manualChunks` no `vite.config.ts` com três chunks nomeados.

```
vendor-react   → react + react-dom
vendor-router  → react-router-dom
vendor-sentry  → @sentry/react
```

**Por que separar esses três:**

- `vendor-react` raramente muda entre deploys — o browser cacheia por muito tempo, evitando re-download desnecessário
- `vendor-sentry` é pesado (~200 KB gzip). Separado, não impacta o cache do bundle principal da aplicação quando o Sentry é atualizado
- `vendor-router` é separado de React para cache granular

---

## 2026-05-23 — `slugify` como utilitário compartilhado

**Contexto**: A função `slugify` foi implementada inline em `structuredData.ts` (2026-01-21) e depois duplicada em `BreadcrumbSchema.tsx` com uma implementação levemente diferente. Um commit de refatoração (09c10fb) declarou ter extraído a função mas não criou o arquivo utilitário — a duplicação persistiu.

**Decisão**: `src/shared/utils/slugify.ts` como única fonte da verdade, com implementação unificada.

**Implementação escolhida:**

```ts
export const slugify = (text: string): string =>
  text
    .trim()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\da-z]+/g, '-')
    .replace(/^-+|-+$/g, '')
```

`\p{Diacritic}/gu` (Unicode property escapes, ES2018+) é mais robusto que o range `[̀-ͯ]` para remoção de diacríticos — cobre mais scripts além do Latin.

---

## 2026-05-25 — Constante `GUIDE_ROUTES` em `shared/data/routes.ts`

**Contexto**: A string `/comoconseguirpelosus` estava duplicada como literal em 9+ arquivos (`App.tsx`, `navigation.ts`, `GuideCategoryCard`, `GuideCategoryLayout`, `GuideCategoryPage`, `guideContent.ts`, `guideHighlightContent.ts` e os respectivos testes). Uma mudança de rota exigiu atualização manual em todos eles — o que já ocorreu uma vez neste projeto.

**Decisão**: `src/shared/data/routes.ts` exporta `GUIDE_ROUTES` com `root` e `category(slug)`. Exportado pelo barrel `shared/data/index.ts`.

```ts
export const GUIDE_ROUTES = {
  root: '/como-conseguir-pelo-sus',
  category: (slug: string) => `/como-conseguir-pelo-sus/${slug}`,
} as const
```

**Por que em `shared/data/` e não em `features/guide/`**:

A rota é consumida por duas features distintas (`guide/` e `landing/`) além de código de nível de aplicação (`App.tsx`, `navigation.ts`). A regra do projeto é clara: se dois ou mais módulos usam → vai para `shared/`. Colocar em `features/guide/` criaria uma dependência `landing → guide` e `shared → guide`, violando o isolamento de features.

**Alternativas rejeitadas**: manter as strings literais (já demonstrou ser um problema de manutenção); colocar em `features/guide/routes.ts` (causaria dependência `shared/ → features/`, proibida pela arquitetura em camadas).

**Padrão para novas features**: ao criar uma feature com rotas próprias, definir as constantes de rota em `shared/data/routes.ts` se a rota for referenciada por mais de uma feature ou por código compartilhado.

---

## 2026-05-27 — Dados estáticos (TypeScript) para o conteúdo do Guide

**Contexto**: O milestone Guide Content exige alimentar a `GuidePage` com categorias e artigos. Três estratégias foram consideradas para armazenar e servir esse conteúdo.

**Decisão**: Dados estáticos em arquivos TypeScript (`guideArticles.ts`, `guideCategories.ts`), sem CMS nem backend.

**Alternativas avaliadas:**

| Opção                                 | Descrição                              | Rejeitada porque                                                  |
| ------------------------------------- | -------------------------------------- | ----------------------------------------------------------------- |
| A — Dados estáticos (escolhida)       | Arrays TypeScript com tipos explícitos | —                                                                 |
| B — CMS headless (Contentful, Sanity) | Conteúdo editável sem deploy           | Custo e dependência externa desnecessários nesta fase             |
| C — Backend próprio                   | API REST com banco de dados            | O backend ainda não existe; bloquearia a entrega do Guide Content |

**Raciocínio**: O Guide Content é conteúdo informativo sobre o SUS — atualizado raramente e sem necessidade de edição por não-desenvolvedores nesta fase. Dados estáticos permitem entregar valor ao usuário público imediatamente, enquanto Auth, Dashboard e Chatbot (que exigem backend) são construídos em paralelo. A migração para backend próprio ou CMS, quando necessária, é direta: os tipos TypeScript já existentes definem o contrato de dados.

**Estrutura adotada:**

```
features/guide/data/
├── guideCategories.ts   → GuideCategory[] (6 categorias)
├── categoryGroups.ts    → CategoryGroup interface e CATEGORY_GROUPS (metadados de grupos de categoria por camada)
├── guideArticles.ts     → tipos ArticleBlock e GuideArticle; re-exporta GUIDE_ARTICLES de articles/
├── articles/            → 17 módulos de artigos individuais + articles/index.ts (barrel export)
├── guideUtils.ts        → getCategoryBySlug, getArticlesByCategory, getArticleBySlug, getCategoriesByGroup
├── guideContent.ts      → GUIDE_CONTENT (conteúdo de UI), createCategoryStructuredData, createArticleStructuredData, GUIDE_COLLECTION_PAGE_STRUCTURED_DATA
└── index.ts             → barrel export da feature
```

**Padrão para slugs repetidos em dados estáticos**: quando um `categorySlug` aparece 4+ vezes no mesmo arquivo, extrair para uma constante interna (`const C = { ... } as const`) para satisfazer a regra `sonarjs/no-duplicate-string` sem exportar a constante (é detalhe de implementação do arquivo).

---

## 2026-05-27 — Rota de artigo individual no Guide

**Contexto**: Extensão da decisão `GUIDE_ROUTES` (2026-05-25). Com artigos individuais, a rota de categoria precisava de um nível adicional.

**Decisão**: `article(categorySlug, articleSlug)` adicionado ao objeto `GUIDE_ROUTES` em `shared/data/routes.ts`.

```ts
article: (categorySlug: string, articleSlug: string) =>
  `/como-conseguir-pelo-sus/${categorySlug}/${articleSlug}`
```

**Por que manter no mesmo objeto**: a rota de artigo é semanticamente parte do namespace do Guide, consumida tanto em `GuideArticleCard` (link) quanto em `App.tsx` (rota) e `GuideArticlePage` (SEO). Manter as três rotas (`root`, `category`, `article`) no mesmo objeto garante que uma mudança de prefixo (`/como-conseguir-pelo-sus`) seja feita em um único lugar.

---

## 2026-05-28 — Breadcrumb passado como prop da page para o layout no Guide

**Contexto**: `GuideCategoryLayout` e `GuideArticleLayout` construíam seus próprios arrays de breadcrumb internamente. As pages (`GuideCategoryPage`, `GuideArticlePage`) também construíam o mesmo array para alimentar o `BreadcrumbSchema` (Schema.org). Os dados eram idênticos, mas produzidos em dois lugares.

**Decisão**: Os layouts recebem `breadcrumbItems: BreadcrumbItem[]` como prop. A page computa o array uma vez e o passa tanto para o `BreadcrumbSchema` (SEO) quanto para o componente visual `GuideBreadcrumb`.

**Por que não manter a construção interna nos layouts:**

- O array é construído com dados da URL (category slug, article slug) que a page já tem. Repassar para o layout via prop é mais barato e explícito do que fazer o layout redescobrir as mesmas informações.
- Qualquer mudança nos itens de breadcrumb (nome, URL, ordem) precisaria ser feita em dois lugares. Com a prop, há uma única fonte da verdade por página.
- O `BreadcrumbItem` de `@shared/data` é o mesmo tipo aceito por `GuideBreadcrumb` — sem conversão necessária.

**Alternativa rejeitada**: extrair um hook `useGuideBreadcrumb(category, article?)` que centralizasse a construção. Descartado porque a lógica é trivial (3–4 linhas) e o hook criaria uma abstração sem ganho real de clareza.

---

## 2026-05-28 — Constantes nomeadas para todos os IDs do Guide

**Contexto**: `GuideArticleLayout` e `GuideCategoryLayout` usavam strings literais `'article-heading'` e `'category-heading'` tanto no atributo `id` quanto em `aria-labelledby`. O projeto já exportava `GUIDE_HEADING_ID`, `GUIDE_CATEGORIES_HEADING_ID` e `GUIDE_CATEGORIES_SECTION_ID` de `guideContent.ts` — mas as novas constantes não foram adicionadas ao arquivo ao ser criado.

**Decisão**: Todos os IDs de DOM do Guide vivem como constantes nomeadas em `guideContent.ts` e são exportados pelo barrel `data/index.ts`.

```ts
export const GUIDE_CATEGORY_HEADING_ID = 'category-heading'
export const GUIDE_ARTICLE_HEADING_ID = 'article-heading'
```

**Por que constantes e não strings literais:**

- Um typo em uma string literal (`'artcle-heading'`) quebra silenciosamente o vínculo `aria-labelledby` sem erro de compilação. Uma constante com typo quebra no build.
- Mudanças de ID — raras mas possíveis — são feitas em um lugar, não em todos os componentes que usam o ID.

**Regra para o Guide**: qualquer `id` referenciado em mais de um atributo (ou mais de um componente) deve ser uma constante em `guideContent.ts`.

---

## 2026-05-28 — `useScrollToTop` move foco para `#main-content` em mudança de rota

**Contexto**: Em SPAs com React Router, a mudança de rota não move o foco do browser automaticamente. O `useScrollToTop` resetava o scroll para o topo, mas o foco permanecia no último elemento interativo da página anterior — invisível e sem feedback para usuários de teclado ou leitor de tela.

**Decisão**: `useScrollToTop` chama `document.getElementById('main-content')?.focus({ preventScroll: true })` imediatamente após o scroll.

**Por que `#main-content` e não `<h1>`:**

- O `MainContent` (`<main id="main-content" tabIndex={-1}>`) já estava preparado para receber foco: tem `tabIndex={-1}` e `id` estáveis em todas as páginas.
- Focar o `<h1>` exigiria adicionar `tabIndex={-1}` em cada layout individualmente, e o ID do `<h1>` varia entre páginas.
- `preventScroll: true` evita que o browser tente rolar o elemento para a área visível — o scroll já foi feito manualmente para `(0, 0)`.

**Comportamento para usuários de tecnologia assistiva**: ao navegar entre páginas, o leitor de tela anuncia o label do `<main>` (`mainContentLabel` passado pelo `PageShell`) em vez de continuar lendo o conteúdo da página anterior.

---

## 2026-05-28 — Schema Article com `datePublished` e `author` estáticos

**Contexto**: O `createArticleStructuredData` gerava um schema `Article` válido mas inelegível para rich results no Google: faltavam `datePublished` e `author`, que o Google exige para o tipo `Article`.

**Decisão**: `datePublished: '2026-05-01'` (data de lançamento da feature Guide Content) e `author: { '@id': '.../#organization' }` (referência ao nó de organização já no grafo) são adicionados ao schema. O campo `image` foi omitido intencionalmente — não há imagens por artigo; inventar uma URL quebraria a semântica.

**Por que data estática em vez de campo por artigo:**

- Os artigos são conteúdo informativo sobre o SUS com baixíssima taxa de atualização. Uma data de publicação por artigo traria overhead de manutenção desproporcionalmente alto para o valor.
- Quando artigos individuais passarem a ter datas de criação/atualização relevantes (ex.: conteúdo com vigência legal), o campo `datePublished` deve ser adicionado à interface `GuideArticle` e passado como parâmetro para `createArticleStructuredData`.

---

## 2026-05-25 — `tsconfig.test.json` sem project references

**Contexto**: Ver [TROUBLESHOOTING.md](TROUBLESHOOTING.md#ts6310-referenced-project-may-not-disable-emit) para o histórico completo do erro.

**Decisão**: `tsconfig.test.json` não usa `references`. O campo `include` cobre `["src", "tests"]` diretamente.

**Por que esta abordagem:**

- O `tsconfig.test.json` já usa `extends: ./tsconfig.app.json` — herda todas as `compilerOptions` do app config
- `references` é para builds compostos independentes (compilados separadamente com `tsc -b`). O config de testes não precisa ser compilado separadamente — o Vitest usa o pipeline do Vite
- A combinação `allowImportingTsExtensions: true` + `emitDeclarationOnly: true` + `composite: true` no config referenciado dispara o `TS6310` quando o config de testes declara uma `reference` para ele

---

## 2026-06-14 — `ArticleStepIconName` na camada de dados, não na camada de componentes

**Contexto**: O tipo `ArticleStepIconName` vivia em `components/guideIconMap.ts` (camada de componentes). A interface `GuideArticle` no arquivo `data/guideArticles.ts` usava `iconName?: string` em vez de `ArticleStepIconName` porque a camada de dados não pode importar da camada de componentes — isso violaria a direção de dependências.

**Decisão**: `ArticleStepIconName` foi movido para `data/guideArticles.ts`. O `guideIconMap.ts` passa a importar e re-exportar o tipo de lá.

**Por que na camada de dados:**

- O tipo é uma restrição sobre um campo de dado (`GuideArticle.iconName`, `ArticleBlock.heading.icon`) — pertence ao contrato de dados, não à implementação visual.
- Com o tipo em `guideIconMap.ts`, o mapa de ícones (componente) definia o que era válido no dado — inversão de dependência errada.
- Agora a camada de dados define o contrato; a camada de componentes consome. Qualquer adição de ícone começa no tipo em `guideArticles.ts` — sem precisar tocar no componente para saber o que é permitido.

**Efeito colateral resolvido**: `GuideArticle.iconName` e `StepGroup.icon` passam a usar `ArticleStepIconName` em vez de `string`, eliminando o `TS7053` que aparecia no `GuideArticleLayout`. Ver [TROUBLESHOOTING.md](#ts7053-stepgroupicon-tipado-como-string-em-vez-de-articlestepiconname).

---

## 2026-06-14 — `fetchPriority='high'` nas imagens hero do Guide

**Contexto**: As imagens de cabeçalho de categoria (`GuideCategoryHeader`) e de artigo (`GuideArticleHeader`) são o maior elemento visual acima da dobra — candidatas diretas ao LCP (Largest Contentful Paint). Já tinham `loading='eager'` para evitar carregamento lazy desnecessário.

**Decisão**: Adicionar `fetchPriority='high'` em ambas as imagens hero.

**Por que `fetchPriority='high'` além de `loading='eager'`:**

- `loading='eager'` desativa o lazy loading, mas não eleva a prioridade de rede da requisição — o browser ainda pode enfileirar a imagem atrás de scripts, stylesheets e outras imagens.
- `fetchPriority='high'` sinaliza ao browser que esta imagem é crítica para a renderização e deve ser carregada com prioridade máxima.
- A combinação dos dois é o padrão recomendado para imagens LCP: `loading='eager' fetchPriority='high'`.

**Regra para o Guide**: toda imagem que é o maior elemento visual acima da dobra em qualquer página deve ter `loading='eager' fetchPriority='high'`.

---

## 2026-06-14 — Tokens de cor `red` e `yellow` no `guideCategoryTheme.ts`

**Contexto**: O `guideCategoryTheme.ts` tinha 14 tokens de cor para 17 categorias — três pares de categorias com cor idêntica. Duas das três colisões eram problemáticas: `judicializacao` (âmbar) e `denuncias` (rose) compartilhavam cores próximas com outras categorias da mesma grade.

**Decisão**: Adicionados dois novos tokens: `red` (para `judicializacao`) e `yellow` (para `denuncias`).

**Por que essas cores:**

- `judicializacao` — vermelho comunica urgência e seriedade legal. A cor âmbar anterior era ambígua (usada também em `saude-mental`).
- `denuncias` — amarelo comunica alertas e avisos. Rose era próximo demais de vermelho, gerando contraste visual fraco entre as duas categorias.

**Colisão restante**: `como-funciona-o-sus` e `transporte-sanitario` mantêm a mesma cor base (`blue`) mas são distinguíveis pelo ícone (`building` vs `location`). Aceito por enquanto — resolver exigiria adicionar um terceiro token azul que seria visualmente redundante.

**Padrão de adição de tokens**: cada novo token deve ter os 7 campos obrigatórios (`iconBg`, `iconBgLight`, `softBg`, `border`, `borderHover`, `text`, `textAccent`) para manter consistência de aplicação nos componentes.

---

## 2026-06-17 — TODOs em `companyInfo.ts`, `privacyPolicyContent.ts` e `termsOfUseContent.ts` são intencionais

**Contexto**: Auditoria de código de junho de 2026 identificou comentários `// TODO` em dados de empresa (CNPJ, endereço, URL real, cor de marca) e conteúdo legal (Política de Privacidade, Termos de Uso).

**Decisão**: Manter todos os TODOs. Não são dívida técnica — são marcações de dados pendentes que dependem do cliente, não do desenvolvedor.

**Por quê**: O projeto está em fase de desenvolvimento sem os dados reais do cliente ainda disponíveis. Remover os TODOs antes de ter os dados preenchidos geraria conteúdo falso em produção (pior que um placeholder visível). Os campos marcados incluem: `legalName`, `url`, `address`, `themeColor`, `cnpj`, e todas as seções da documentação legal.

**Ação futura**: substituir cada TODO pelos dados reais do cliente quando disponíveis. A URL de produção real deve substituir `'https://faladoria-web.vercel.app'` em `COMPANY_INFO.url`. A cor da marca deve substituir `'#3b82f6'` em `COMPANY_INFO.seo.themeColor`.

---

## 2026-06-17 — Repetição estrutural em `guideCategoryTheme.ts` é esperada

**Contexto**: Auditoria identificou que `guideCategoryTheme.ts` repete o mesmo padrão de 7 propriedades por cor (~16 entradas). Foi questionado se isso é uma violação do DRY.

**Decisão**: Não aplicar abstração. O arquivo é um data file — mapeamento de 16 tokens de cor para 7 valores CSS cada. Repetição em dados é estruturalmente diferente de repetição em lógica.

**Por quê**: Uma factory function (ex: `createTheme(base, accent, ...)`) economizaria linhas mas tornaria o arquivo ilegível para quem precisa ajustar uma cor específica — o leitor precisaria entender a factory para saber qual argumento corresponde ao `iconBgLight` de `purple`. O formato atual é autoexplicativo: ver a cor de uma linha, alterar a linha. DRY se aplica à lógica duplicada; dados tabulares são uma exceção deliberada.

---

## 2026-06-17 — Filtragem de blocos no `StepCard` é responsabilidade de view, não violação do SRP

**Contexto**: Auditoria questionou se `StepCard` viola o Princípio de Responsabilidade Única ao filtrar blocos internamente além de renderizar.

**Decisão**: Manter a filtragem dentro do componente. Não é uma violação de SRP.

**Por quê**: A decisão de "quais blocos vão para qual sub-componente" é indissociável do `StepCard` — é uma decisão de layout visual. Extrair isso para um hook `useArticleBlocks()` criaria uma abstração sem propósito: a função de transformação tem uma única chamada, é usada uma única vez, e não tem lógica reutilizável. A separação seria burocracia sem ganho de manutenibilidade.

**Distinção relevante**: SRP no contexto de componentes React significa que um componente não deve misturar responsabilidades de _domínio_ distintas (ex.: buscar dados + renderizar + autenticar). Filtrar dados de layout para decidir onde renderizá-los é parte da responsabilidade de view do componente.

**Nota (2026-06-22)**: após o redesign do Guide, `StepCard` tornou-se um dispatcher de dois caminhos: se o step tem blocos `action-step` → renderiza `ProceduralStepSection`; caso contrário → `InformationalStepCard`. A filtragem `rightBlocks` / `contentBlocks` agora ocorre dentro de `InformationalStepCard` (callouts para a coluna direita, demais para o corpo). O princípio se mantém — filtragem de layout é responsabilidade do componente de view.

---

## 2026-06-17 — Type assertions em `CONTENT_BLOCK_RENDERERS` são limitação do TypeScript, não má prática

**Contexto**: Auditoria identificou 3 type assertions `as Extract<ArticleBlock, { type: 'X' }>` no mapa `CONTENT_BLOCK_RENDERERS` em `GuideArticleLayout.tsx`.

**Decisão**: Manter as assertions. São a solução correta para a limitação conhecida do TypeScript com `Partial<Record>` e discriminated unions.

**Por quê**: O tipo `Partial<Record<ArticleBlock['type'], BlockRenderer>>` declara que cada key do mapa aceita qualquer `ArticleBlock`, mas dentro de cada renderer o bloco é garantidamente do tipo correspondente à key. O TypeScript não consegue estreitar o tipo automaticamente neste padrão. As assertions são localizadas, documentam a invariante (o renderer de `'paragraph'` sempre recebe um bloco do tipo `paragraph`) e não escondem bugs — o mapa garante que apenas o renderer correto é chamado para cada tipo. Alternativa com `if`/`switch` explícito removeria o mapa e o benefício do OCP.

---

## 2026-06-17 — Type assertion em `Object.entries(STATUS_CONFIG)` é limitação conhecida do TypeScript

> **Superada em 2026-10-23**: a legenda passou a percorrer `PUBLIC_COMPLAINT_STATUSES`, uma lista
> tipada, e a assertion deixou de existir. Ver "Quadro de Transparência ligado à API".

**Contexto**: Auditoria identificou `as [InteractionStatus, ...][]` em `StatusLegend.tsx` para narrowing de `Object.entries`.

**Decisão**: Manter a assertion. É a solução canônica para o comportamento deliberado do TypeScript com `Object.entries`.

**Por quê**: O TypeScript infere o retorno de `Object.entries(obj)` como `[string, ValueType][]` mesmo quando as keys do objeto são um union type literal. Isso é intencional — o TypeScript não pode garantir em tempo de compilação que o objeto em runtime não tem keys extras. A assertion `as [InteractionStatus, Config][]` é segura porque `STATUS_CONFIG` é `as const` e o tipo de key é controlado. Alternativas como `Object.keys(STATUS_CONFIG).map(key => [key as InteractionStatus, STATUS_CONFIG[key as InteractionStatus]])` são mais verbosas e não mais seguras.

---

## 2026-06-17 — `cn.ts` e `reportWebVitals.ts` não precisam de testes unitários

**Contexto**: Auditoria sugeriu adicionar testes unitários a `cn.ts` (wrapper de `clsx` + `tailwind-merge`) e `reportWebVitals.ts` (integração com `web-vitals`).

**Decisão**: Não adicionar testes. Ambos estão fora do escopo de cobertura justificável.

**Por quê**:

- **`cn.ts`** tem uma linha de lógica: `return twMerge(clsx(inputs))`. Testar essa função é testar se `clsx` e `tailwind-merge` funcionam — e ambas as libs já têm suítes de testes próprias extensas. O único cenário de bug real seria a dependência quebrar, o que seria detectado instantaneamente ao usar qualquer componente.
- **`reportWebVitals.ts`** é um adaptador de integração pura: chama callbacks de `web-vitals` sem lógica condicional, transformação de dados ou estado. Testar integrações com libs externas exige mockear a lib inteira — o teste verificaria apenas que o mock foi chamado, não que a integração funciona em produção.

**Regra**: testar wrappers de uma linha e adaptadores de integração pura é sobrecarga de manutenção sem ganho de confiança. Focar cobertura em lógica própria do projeto.

---

## 2026-06-22 — Redesign do conteúdo do Guide: modelo "Mostrar primeiro. Explicar depois."

**Contexto**: Os artigos do Guide usavam um modelo expositivo — parágrafos de texto seguidos de callouts e listas. Usuários em situação de stress (aguardando cirurgia, precisando de medicamento) precisam de ação imediata, não de explicação. O modelo anterior priorizava completude sobre utilidade.

**Decisão**: Adotar o modelo "Mostrar primeiro. Explicar depois." — cada seção processual começa com os passos de ação (`action-step`) e depois oferece contexto (callouts, listas) para quem quiser se aprofundar.

**Implementação**:

- Novo tipo `action-step` na union `ArticleBlock` com campos `action` (obrigatório), `detail` (opcional) e `imageKey` (opcional, referência a `SharedStepImageKey`)
- `groupIntoSteps()` segmenta o conteúdo em `preamble` (blocos antes do primeiro `<h2>`) e `steps` (grupos iniciados por `<h2>`)
- `StepCard` é um dispatcher: detecta se o step tem blocos `action-step` → rota para `ProceduralStepSection`; caso contrário → `InformationalStepCard`
- `ProceduralStepSection`: `<section aria-labelledby>` + `<h2>` sem prefixo numérico + `GuideActionStepList` + blocos complementares
- `InformationalStepCard`: `<section aria-labelledby>` + `<h2>` com prefixo `{N}. ` + conteúdo + callouts na coluna direita

**Regra de numeração**: apenas `InformationalStepCard` exibe prefixo numérico. `ProceduralStepSection` não usa número — é auto-explicativa pelo heading e pela lista de passos.

**Alternativa rejeitada**: manter o modelo expositivo com listas ordenadas de ação. O problema não era a ausência de listas — era a hierarquia de informação: contexto antes de ação. O `action-step` força a inversão estrutural.

---

## 2026-06-22 — `ActionStepBlock` exportado pela camada de dados

**Contexto**: Três componentes (`GuideActionStepCard`, `GuideActionStepList`, `GuideArticleLayout`) precisavam do tipo `ActionStepBlock = Extract<ArticleBlock, { type: 'action-step' }>`. Antes da decisão, o tipo estava duplicado nesses três arquivos.

**Decisão**: Exportar `ActionStepBlock` de `data/guideArticles.ts` e re-exportar pelo barrel `data/index.ts`. Os componentes importam de `'../data'`.

**Por quê**: `ActionStepBlock` é uma restrição sobre um campo de dado — pertence ao contrato de dados, não à implementação visual. Além disso, duplicar um tipo derivado por `Extract` é um code smell: qualquer mudança na union `ArticleBlock` precisaria ser propagada manualmente para todos os lugares que repetem o `Extract`.

**Regra**: tipos derivados de `ArticleBlock` por `Extract` devem ser exportados pelo barrel de dados e importados pelos componentes. Não definir o mesmo `Extract` em mais de um arquivo.

---

## 2026-06-22 — Fallback em dois níveis para imagens de artigo

**Contexto**: `GuideArticleCard` e `GuideArticleHeader` precisavam exibir uma imagem para cada artigo. Nem todo artigo tem uma imagem própria — mas toda categoria tem. A ausência de imagem causava um layout vazio para artigos sem imagem específica.

**Decisão**: Lookup em dois níveis: `GUIDE_ARTICLE_IMAGES[slug] ?? GUIDE_CATEGORY_IMAGES[categorySlug]`. Se nenhum dos dois existir, o componente não renderiza a tag `<img>`.

**Por quê**: A imagem de categoria já cumpre a função visual para artigos que não a têm. Adicionar imagem ao `GUIDE_ARTICLE_IMAGES` por artigo seria necessário apenas quando a imagem for semanticamente distinta da categoria — não por ausência de alternativa.

**Alternativa rejeitada**: adicionar manualmente a imagem de categoria ao `GUIDE_ARTICLE_IMAGES` para cada artigo que não tem imagem própria. Além de redundante, cria manutenção duplicada: trocar a imagem da categoria exigiria trocar em dois lugares.

---

## 2026-06-22 — Remoção de tipos mortos da union `ArticleBlock`

**Contexto**: Revisão pós-redesign identificou três tipos na union `ArticleBlock` com zero usos em todos os arquivos de dados de artigos: `image`, `info-panel`, `heading level: 3`. Os componentes correspondentes (`StepImage`, `InfoPanel`) e os renderers no mapa `CONTENT_BLOCK_RENDERERS` também eram código morto.

**Decisão**: Remover `image`, `info-panel` e `heading level: 3` da union `ArticleBlock`. Remover os componentes `StepImage` e `InfoPanel` e seus renderers. Remover a constante `GUIDE_STEP_IMAGES` (usada apenas por `StepImage`, com 2 entradas que duplicavam `SHARED_STEP_IMAGES`).

**Como foi verificado**: `grep -r "type: 'image'" src/features/guide/data/` e equivalentes para `info-panel` e `heading.*level.*3` retornaram zero resultados em todos os arquivos de artigos.

**Alternativa rejeitada**: manter os tipos como "reserva para uso futuro". Código não utilizado tem custo de manutenção real: qualquer desenvolvedor que ler o código vai tentar entender para que serve. Se necessário no futuro, o tipo pode ser reintroduzido — o git preserva o histórico.

---

## 2026-06-22 — Separação de CPAP/BiPAP e aparelho auditivo da categoria Equipamentos

**Contexto**: O artigo inicial `como-solicitar-equipamentos` listava CPAP, BiPAP e aparelhos auditivos junto com cadeiras de rodas, muletas, órteses e próteses em um único callout "O que o SUS fornece". Durante a construção do conteúdo, identificou-se que esses equipamentos têm fluxos de solicitação completamente diferentes.

**Decisão**: Criar artigos próprios para `cpap-bipap-sus` e `aparelho-auditivo-sus`, e removê-los do artigo geral. O artigo `como-solicitar-equipamentos` passou a cobrir exclusivamente OPM (Órteses, Próteses e Meios Auxiliares de Locomoção) via RCPD/CER.

**Por quê**: CPAP/BiPAP exige polissonografia e segue o PCDT de SAOS (Portaria SAS nº 1.274/2013), com dispensação via Central de Regulação. Aparelhos auditivos seguem a Política Nacional de Atenção à Saúde Auditiva (Portaria GM/MS nº 2.073/2004), com atendimento obrigatório via SASA ou CEA. Misturar os três fluxos em um único artigo induziria o usuário ao erro — é o tipo de conteúdo que, se errado, gera dano real para a pessoa.

**Alternativa rejeitada**: manter todos os equipamentos em um único artigo com seções diferenciadas. Rejeitada porque dificulta a leitura e o usuário que precisa de CPAP não precisa ler sobre cadeira de rodas — e vice-versa.

---

## 2026-06-22 — Correção do fluxo de OPM: Secretaria de Saúde → CER

**Contexto**: O artigo original orientava o usuário a "ir à Secretaria de Saúde com o laudo". Esse é o fluxo informal, mas não o fluxo oficial estabelecido pela Portaria GM/MS nº 793/2012 (RCPD).

**Decisão**: Corrigir para o fluxo oficial: UBS/especialista → laudo + encaminhamento → CER (Centro Especializado em Reabilitação) ou serviço de reabilitação física vinculado à RCPD. Também adicionado "encaminhamento" à lista de documentos necessários — era obrigatório mas estava ausente.

**Fonte**: Portaria GM/MS nº 793/2012, Art. 5º — as Oficinas Ortopédicas que realizam dispensação, confecção e adaptação de OPM são "necessariamente vinculadas a serviços de reabilitação física".

---

## 2026-06-23 — `slate` como 17ª cor no sistema de cores do Guide

**Contexto**: Com 17 categorias e apenas 16 cores na union `GuideCategory['color']`, a cor `blue` estava atribuída a duas categorias: `transporte-sanitario` e `como-funciona-o-sus`. Isso não causava erro de compilação, mas significava que as duas categorias seriam indistinguíveis visualmente na grade.

**Decisão**: Adicionar `'slate'` à union de cores em `guideCategories.ts` e ao mapa `CATEGORY_THEME` em `guideCategoryTheme.ts`. Atribuir `color: 'slate'` à categoria `como-funciona-o-sus`.

**Por quê `slate` e não outra cor**: slate é visualmente neutro e adequado para uma categoria informativa/institucional ("como funciona o SUS") — não carrega a carga semântica de urgência (vermelho), cautela (amarelo) ou saúde (verde). A escolha foi deliberada pela natureza do conteúdo.

**Regra de prevenção**: um teste de unicidade de cores (`all category colors are unique`) foi adicionado em `guideUtils.test.ts`. Qualquer adição de categoria que reutilize uma cor existente falhará no pre-push.

---

## 2026-06-23 — `getArticleBySlug` aceita `categorySlug` opcional para validação de rota

**Contexto**: `getArticleBySlug(slug)` buscava apenas pelo `slug`, sem considerar `categorySlug`. Em rotas como `/como-conseguir-pelo-sus/:categorySlug/:articleSlug`, a função poderia retornar um artigo de outra categoria se dois artigos tivessem o mesmo slug (possível futuramente). A `GuideArticlePage` já validava `article.categorySlug !== category.slug` separadamente, mas a validação na própria função é mais segura.

**Decisão**: Adicionar parâmetro opcional `categorySlug?: string` a `getArticleBySlug`. Quando fornecido, a busca exige que `a.categorySlug === categorySlug`. Sem o parâmetro, comportamento idêntico ao anterior (compatibilidade retroativa).

**Por que opcional e não obrigatório**: `getArticleBySlug` também é usado em testes de dados sem contexto de categoria. Tornar obrigatório quebraria esses usos sem ganho real.

**Uso em `GuideArticlePage`**: `getArticleBySlug(articleSlug ?? '', categorySlug)` — o `categorySlug` da URL é passado, eliminando a necessidade de validar `article.categorySlug !== category.slug` após o lookup.

---

## 2026-06-23 — Sentry para tipos de bloco desconhecidos no `GuideArticleLayout`

**Contexto**: O mapa `CONTENT_BLOCK_RENDERERS` em `GuideArticleLayout.tsx` retorna `undefined` para tipos de bloco não registrados. O comportamento silencioso (retornar `null` e não renderizar) é correto para produção, mas mascarava erros de dados — um bloco com `type` inválido passaria despercebido.

**Decisão**: Em desenvolvimento (`import.meta.env.DEV`): `console.warn` com o tipo desconhecido. Em produção: `Sentry.captureMessage(...)` com nível `'warning'`.

**Por que `import.meta.env.DEV` e não `process.env.NODE_ENV`**: este é um projeto Vite. As variáveis de ambiente do Vite são acessadas via `import.meta.env`. `process.env.NODE_ENV` não existe no contexto do browser sem configuração adicional de polyfill.

**Alternativa rejeitada**: lançar exceção. Bloco desconhecido não deve crashar a página — o resto do artigo deve continuar renderizando normalmente.

---

## 2026-06-23 — `aria-label` em `<li>` de action steps para WCAG 1.3.1

**Contexto**: `GuideActionStepCard` renderizava `<li>` para cada passo sem nome acessível. O número do passo era visível apenas visualmente (indicador circular com número). Leitores de tela anunciavam o conteúdo do item sem contexto de sequência.

**Decisão**: Adicionar `aria-label={`Passo ${stepIndex}`}` ao elemento `<li>` em `GuideActionStepCard`.

**Por que no `<li>` e não no indicador visual**: o indicador circular (`<span aria-hidden>`) é decorativo — seu conteúdo já está sendo suprimido de leitores de tela com `aria-hidden`. O `aria-label` no `<li>` fornece o contexto de sequência para todo o item, não apenas para o número.

**Referência WCAG**: 1.3.1 Info and Relationships — informação transmitida visualmente deve ser disponível programaticamente.

---

## 2026-06-23 — Remoção de exports mortos: `GuideActionStepCard`, `GuideActionStepList` e re-export de `ArticleStepIconName`

**Contexto**: O barrel `src/features/guide/components/index.ts` exportava `GuideActionStepCard` e `GuideActionStepList` — componentes internos de implementação do `GuideArticleLayout`, sem uso externo à feature. O arquivo `guideIconMap.ts` re-exportava `ArticleStepIconName`, que já é exportado pelo barrel canônico `data/index.ts`.

**Decisão**: Remover os dois exports do barrel de componentes. Remover o `export type { ArticleStepIconName }` de `guideIconMap.ts`.

**Por que não exportar componentes internos**: a API pública de uma feature é definida pelo barrel `index.ts`. Exportar componentes de implementação cria acoplamento implícito — código externo pode começar a importá-los e qualquer refatoração interna se torna um breaking change. `GuideActionStepCard` e `GuideActionStepList` são detalhes de implementação de `GuideArticleLayout`.

**Por que remover a re-exportação de tipo**: `ArticleStepIconName` tem uma fonte canônica (`data/index.ts`). Uma re-exportação em `guideIconMap.ts` cria dois caminhos de import para o mesmo tipo — confunde sobre qual é o caminho correto e pode gerar inconsistência se a re-exportação ficar desatualizada.

---

## 2026-06-24 — `AccessibleLink` com filhos React complexos exige `aria-label` explícito

**Contexto**: `GuideCategoryFooter` e `GuideArticleFooter` usavam `<a>` nativo para o link do WhatsApp com múltiplos filhos (ícone SVG + texto + chevron). Ao migrar para `AccessibleLink`, o accessible name calculado automaticamente produzia `[object Object] Falar com a equipe (abre em nova aba)` em vez do texto esperado.

**Decisão**: Passar `aria-label` explícito em qualquer `AccessibleLink` cujos filhos incluam nós React não-texto (ícones, elementos aninhados, fragmentos).

**Por quê**: A função `computeAriaLabel` em `AccessibleLink` constrói o nome acessível via interpolação de string sobre `children`. Quando `children` é um React element (ex.: `<PhoneIcon />` + texto), a serialização produz `"[object Object]"`. O `aria-label` explícito contorna isso e é semanticamente mais preciso. Para links externos, incluir `"(abre em nova aba)"` no `aria-label` garante que leitores de tela anunciem o comportamento da nova aba mesmo quando `showExternalIcon={false}`.

**Quando aplicar**:

- Filhos contêm ícones SVG → `aria-label` explícito obrigatório
- Filhos são texto puro → `computeAriaLabel` funciona corretamente; `aria-label` desnecessário
- Links externos com `showExternalIcon={false}` → incluir `"(abre em nova aba)"` no `aria-label`

**Alternativa rejeitada**: Reescrever `computeAriaLabel` para extrair text nodes dos filhos React via `React.Children`. A complexidade adicionada ao componente compartilhado não justifica o ganho — o `aria-label` explícito é mais legível e previsível para quem mantém o código.

---

## 2026-06-24 — Remoção de `GuideCategoryCard`, `GuideArticleCard` e `GuideBreadcrumb` do barrel de componentes

**Contexto**: O barrel `src/features/guide/components/index.ts` exportava `GuideCategoryCard`, `GuideArticleCard` e `GuideBreadcrumb`. Auditoria identificou que os três são componentes internos de implementação — usados exclusivamente dentro de `GuideCategoryLayout` e `GuideArticleLayout`, sem nenhum consumidor externo à feature.

**Decisão**: Remover os três do barrel. A API pública da feature permanece: `GuideCategoryLayout`, `GuideArticleLayout` e as três sections (`GuideCategoriesSection`, `GuideHeroSection`, `GuideWhySection`).

**Por quê**: Exportar componentes de implementação pelo barrel cria acoplamento implícito — qualquer código externo pode começar a importá-los diretamente, tornando refatorações internas breaking changes. Se um componente não tem consumidor externo, não deve estar no barrel.

**Conexão**: segue a mesma decisão de 2026-06-23 que removeu `GuideActionStepCard` e `GuideActionStepList` do barrel pelos mesmos motivos.

---

## 2026-06-24 — `CalloutBlock` como discriminated union com dispatch via `switch`

**Contexto**: O tipo `ArticleBlock` definia callouts com um único membro genérico (`{ type: 'callout'; variant?: string; title?: string; text?: string; highlight?: string; items?: string[] }`). Isso permitia combinações inválidas em tempo de autoria — como `text` em um checklist ou `highlight` em um tip — sem nenhum erro do TypeScript. Ao introduzir o artigo de crise de saúde mental (que usa a variante `emergency` com `highlight`), ficou claro que o tipo precisava ser refinado.

**Decisão**: Extrair `CalloutBlock` como uma discriminated union separada, com cada variante declarando apenas seus campos válidos. No componente `GuideArticleCallouts.tsx`, substituir o lookup table `CALLOUT_VARIANTS` por um `switch` statement.

**Por quê**:

O lookup table `CALLOUT_VARIANTS[variant]` não funcionava com a discriminated union porque TypeScript não conseguia narrar o `block` ao tipo específico da variante dentro de cada entrada da map — cada componente esperava um tipo narrowed (ex.: `TipCalloutData`), mas o lookup passava `CalloutData` completo. O `switch` resolve isso nativamente: TypeScript auto-narro `block` em cada `case` branch via control flow analysis.

Para os type aliases locais (`TipCalloutData`, `DefaultCalloutData`, etc.), foram usados `Extract` e `Exclude` sobre `CalloutData`:

- `Extract<CalloutData, { variant: 'tip' }>` → isola a variante tip
- `Exclude<CalloutData, { variant: string }>` → isola o default (`variant?: never`), porque `Extract<CalloutData, { variant?: never }>` é não confiável: `{ variant?: never }` é satisfeito por qualquer tipo (structural typing), enquanto `Exclude` com `{ variant: string }` remove corretamente os membros com literal string em `variant`

**Benefício**: erros de autoria de conteúdo (campo inválido para a variante) viram erros de TypeScript em `mental-health.ts` em vez de data loss silencioso em runtime.

**Alternativa rejeitada**: Manter o lookup table e adicionar type assertions (`as TipCalloutData`). Rejeitado porque suprime a garantia de tipo — o TypeScript passa a acreditar sem verificar, e erros no mapeamento de componentes ficam invisíveis.

---

## 2026-06-22 — Constantes compartilhadas para strings repetidas em equipment.ts

**Contexto**: Com três artigos no mesmo arquivo (`equipment.ts`), seis strings de conteúdo passaram a aparecer três vezes cada: `'Como solicitar'`, `'Documentos necessários'`, `'Cartão do SUS'`, `'Documento com foto (RG ou CNH)'`, `'CPF'`, `'Comprovante de residência'` e `'doctor-patient'`. A regra `sonarjs/no-duplicate-string` (threshold: 3) bloqueou o pre-commit.

**Decisão**: Extrair as sete strings como constantes no topo do arquivo (`HOW_TO_SECTION`, `REQUIRED_DOCS_TITLE`, `DOC_SUS_CARD`, `DOC_PHOTO_ID`, `DOC_CPF`, `DOC_PROOF_OF_ADDRESS`, `IMG_DOCTOR_PATIENT`), seguindo o mesmo padrão já usado para `CATEGORY_SLUG` e `DATE_PUBLISHED`.

**Regra**: arquivos com múltiplos artigos na mesma categoria devem extrair strings compartilhadas entre artigos como constantes no topo do arquivo. Isso evita retrabalho no pre-commit e mantém o conteúdo de checklist sincronizado entre artigos da mesma família.
