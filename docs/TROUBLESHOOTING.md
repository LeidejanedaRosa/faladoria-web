# Troubleshooting

Log de erros, conflitos e comportamentos inesperados encontrados durante o desenvolvimento, com causa raiz e solução. Consultar antes de depurar um problema — é comum que os mesmos erros se repitam em contextos diferentes.

---

## O select mostra vazio, mas o formulário ainda guarda a opção que sumiu

**Data**: 2026-12-30

**Sintoma**: na Moderação, trocar a cidade deixava o select do Local vazio na tela. O teste que
olhava só a tela passava mesmo sem o código que limpa o local; a prova reversa mostrou que ele não
provava nada.

**Causa raiz**: quando as opções de um `<select>` nativo mudam e a escolhida some, o navegador passa
a mostrar a primeira opção, mas sem evento `change`. O react-hook-form não fica sabendo e continua
com o id do local da cidade anterior. O envio levaria um local de Varginha com a cidade Alfenas, e
a API responderia `400 INVALID_OCCURRENCE_PLACE`.

**Solução**: o `onChange` da cidade limpa o local (`setValue('occurrencePlaceId', '')`). O teste
passou a olhar o que é **enviado**: depois de trocar a cidade, "Publicar" pede o local e não chama
a API.

**O mesmo vale para uma lista que recarrega** (achado do CodeRabbit no #140): a cidade, a
classificação ou o local podem sumir da lista quando ela é buscada de novo (por exemplo, ao voltar
para a janela). No envio, `vanishedChoices` confere as três escolhas contra as listas atuais e pede
de novo a que sumiu, sem chamar a API. Antes, uma cidade que sumiu fazia "Publicar" não fazer nada.

**Também num select controlado** (Responsável, "Passar para"): depois de passar o caso, quem o
recebeu sai da lista e o select mostra vazio, mas o estado ainda guarda o id dela. O teste que
olhava `toHaveValue('')` passava sem o `setChosen('')`. O defeito só aparece quando ela volta à
lista (outra admin devolve o caso): o select voltaria com ela escolhida. O teste reproduz isso.

**Também em radios** (Mudar a situação): quando outra pessoa muda o caso, o radio escolhido some
das opções sem disparar `change`, e o react-hook-form continua com o valor dele. O envio confere a
escolha contra as opções atuais e pede de novo.

**Pegadinha no teste**: o react-hook-form sincroniza o valor no `blur`. Se o foco está num desses
selects quando a opção some, o clique em "Publicar" tira o foco dele e o valor vazio chega ao
formulário: o teste passa até sem a correção. Para reproduzir o defeito, o foco tem que estar em
outro campo durante a recarga.

**E ao contrário: o valor chega antes da opção** (Corrigir a classificação, 2027-01-01): o
formulário de correção começa preenchido, com `categoryId` e `occurrencePlaceId` do caso. O select
é montado antes de as listas chegarem, então o navegador não tem a opção e mostra "Escolha…".
Quando a lista chega, as opções aparecem, mas ninguém devolve o valor ao campo: a tela mostra
vazio, e o react-hook-form mandaria o id do caso. Achado pelos prints, antes de qualquer teste.
`useChoiceInList` (em `useCurationForm`) devolve o valor ao campo quando a lista chega e o limpa
quando a lista não o tem mais (uma classificação removida nesse meio-tempo), e a pessoa escolhe de
novo. O teste confere o campo preenchido depois que a lista chega, e o campo vazio, com o pedido
de escolher de novo, quando a classificação saiu da lista.
---

## O diálogo devolve o foco a quem o abriu e apaga o foco do erro

**Sintoma**: em Mudar a situação, com "Resolvida" e uma mensagem que cita o nome da pessoa, a API
responde `400 PUBLIC_MESSAGE_REVEALS_IDENTITY`. O código fechava a confirmação e punha o foco no
campo da mensagem (`setError(..., { shouldFocus: true })`), mas o foco acabava no botão "Mudar a
situação". O teste que afirmava o foco no campo falhou.

**Causa**: o `ConfirmDialog` fecha num efeito (`useModalDialog`), depois da renderização, e
devolve o foco a quem o abriu. Isso acontece **depois** do `setError`, e o foco do erro é
desfeito. Quem usa leitor de tela ouviria o botão, não o erro.

**Solução**: o `ConfirmDialog` já tem `returnFocusRef` ("para onde o foco vai ao fechar").
`useStatusChangeForm` guarda o campo da mensagem num ref (unido ao do react-hook-form com
`mergeRefs`) e, só quando o erro é de privacidade, aponta o `returnFocusRef` para ele antes de
fechar. Em qualquer outro fechamento, o foco volta ao botão.

---

## O callback do `mutate()` não roda se o formulário sumiu antes

**Data**: 2026-12-30

**Sintoma**: depois de recusar um caso, a aba Tratar dizia "Este caso já foi tratado por outra
pessoa", embora a recusa tivesse sido da própria pessoa (achado do CodeRabbit no #140).

**Causa raiz**: depois do `204`, a mutação espera recarregar tudo sob `['complaints']`. O caso volta
primeiro, já `rejected`, e a aba troca o formulário pela mensagem de "já tratado". O formulário
desmonta, e no TanStack Query v5 os callbacks passados ao `mutate()` só rodam se o componente que o
chamou ainda estiver montado. O `onSuccess` que gravaria "Caso recusado" nunca rodou.

**Solução**: o `useModeration` mora no `ComplaintModeration`, que não desmonta, e o resultado vem do
estado da mutação (`isSuccess`), não do callback. Enquanto a ação está em andamento, a aba não
troca para "já tratado". O teste reproduz a ordem real: o caso recarrega e a contagem demora.

---

## Uma ref para dois elementos de tipos diferentes não compila

**Data**: 2026-12-30

**Sintoma**: o alvo de foco do "Tentar de novo" passou a ser a `<ul>` (lista com linhas) ou o `<p>`
(lista vazia). Com `useRecoveryFocus<HTMLElement>`, o `ref={targetRef}` falhava nos dois:
`Type 'RefObject<HTMLElement | null>' is not assignable to type 'Ref<HTMLUListElement>'`.

**Causa raiz**: um `RefObject` é lido e escrito, então o TypeScript exige o tipo exato do elemento:
um `RefObject<HTMLElement>` poderia guardar um elemento que não é uma `<ul>`.

**Solução**: uma ref em forma de função, que só escreve:
`const focusTarget = (node: HTMLElement | null) => { targetRef.current = node }`. Uma função que
aceita qualquer `HTMLElement` serve onde se espera uma que aceita uma `<ul>` ou um `<p>`.

---

## O select volta a mostrar a opção antiga depois do `reset`

**Data**: 2026-12-29

**Sintoma**: depois de adicionar um local, o campo de texto ficava vazio, mas o Tipo continuava
mostrando "UBS". O teste esperava `toHaveValue('')` no select e recebia `ubs`. O print do layout
não mostrava, porque é tirado antes de qualquer cadastro.

**Causa raiz**: o valor vazio era `type: undefined`. O `reset` do react-hook-form não escreve
`undefined` num campo nativo: o `<select>` mantém a opção que estava. A tela e o valor do formulário
ficam diferentes, e o próximo envio poderia reclamar do tipo com "UBS" na tela.

**Solução**: o vazio é `''`, a opção "Escolha o tipo". O schema aceita texto e converte para os 8
tipos (`z.string().pipe(z.enum(PLACE_TYPES))`), e o `useForm` recebe os dois tipos
(`useForm<PlaceDetailsInput, unknown, PlaceDetailsValues>`): o que o formulário guarda e o que sai
validado.

---

## `setFocus` do react-hook-form não move o foco logo depois do `reset`

**Data**: 2026-12-29

**Sintoma**: depois de adicionar uma classificação, o foco devia voltar para o campo vazio, mas
ficava no botão "Adicionar classificação". O teste `toHaveFocus` falhava, e um `console.log` do
`document.activeElement` logo depois do `setFocus('name')` mostrava o botão.

**Causa raiz**: o `setFocus` foi chamado no mesmo instante do `reset({ name: '' })`, e não teve
efeito. No formulário de renomear, o `setFocus` dentro de um `useEffect`, sem `reset`, funciona.

**Solução**: uma `ref` própria no campo, unida à do `register` com `mergeRefs`, e
`nameRef.current?.focus()`. É o mesmo caminho do formulário de Cidades (`cityInputRef`).

---

## O evento `download` não chega no WebKit do Playwright

**Data**: 2026-12-29

**Sintoma**: o E2E "baixa o documento" esperava `page.waitForEvent('download')` e estourava o tempo
no `webkit` e no `Mobile Safari`. No Chromium, no Firefox e no Mobile Chrome, o download chegava.

**Causa raiz**: o WebKit do Playwright não emite o evento para uma resposta simulada com
`route.fulfill`, mesmo com `Content-Disposition: attachment`. Com um servidor de verdade, emite: um
script isolado baixou `documento.pdf` nos dois motores. O código do painel está certo. Servir o
arquivo de um servidor local não resolve, porque ele seria `http`, e o painel só aceita link `https`.

**Solução**: no WebKit, o teste confere o pedido do arquivo (`waitForRequest`); nos outros
projetos, que o evento de download chegou e o nome do arquivo (`suggestedFilename`).

---

## O foco no `<audio controls>` falha no teste unitário

**Data**: 2026-12-29

**Sintoma**: o teste "a pessoa abre o áudio e o foco vai para o player" falhava no Vitest
(`toHaveFocus`), mas no Chromium o foco estava no `<audio>`.

**Causa raiz**: o jsdom não desenha os controles de mídia, e por isso não considera um `<audio>` ou
`<video>` focável: o `focus()` não faz nada. No navegador, os controles existem e o elemento recebe o
foco.

**Solução**: o teste unitário confere só que o player entrou no lugar do botão. O foco é conferido no
E2E (`tests/panel/complaint-attachments.spec.ts`), nos cinco projetos do Playwright.

---

## Testes de nome acessível quebram ao subir o jsdom de 25 para 31

**Data**: 2026-12-28

**Sintoma**: 15 testes unitários falharam com nomes colados, como `Em aberto2casos`,
`Equipe2contas ativas` e `Varginhajá atendida`. No E2E, nos navegadores, os mesmos nomes saíam com
espaço.

**Causa raiz**: o nome acessível só ganha espaço entre pedaços que são bloco. O jsdom não carrega
CSS. O 25 dizia que todo `span` era bloco, por engano. O 31 diz que é inline, que é o padrão
correto. No navegador, quem transforma o `span` em bloco é o `flex` do Tailwind, que o jsdom não vê.

**Solução**: um espaço real no HTML, como irmão do elemento: `<>{' '}<span>…</span></>`. Um espaço
dentro do `span` (`<span> 2</span>`) não basta, porque o cálculo do nome apara as bordas do texto de
cada filho. Decisão completa no DECISIONS.md, entrada de 2026-12-28.

---

## O selo "Nova" colava no nome da aba ("ConversaNova")

**Data**: 2026-12-21

**Sintoma**: no E2E, `getByRole('tab', { name: 'Conversa Nova' })` não achava a aba no Chromium, mas
o mesmo seletor passava no teste unitário.

**Causa raiz**: o nome acessível junta o texto dos filhos. Entre o texto "Conversa" e o `<span>` do
selo não havia espaço no HTML, só margem no CSS, e o navegador não inventa espaço: o nome ficava
"ConversaNova", e um leitor de tela leria uma palavra só. O jsdom (dom-accessibility-api) junta com
espaço, por isso o unitário não viu.

**Solução**: um `{' '}` antes do selo, no `Tabs`. Nome acessível de elementos lado a lado se confere
no E2E, não só no jsdom.

---

## `scrollIntoView is not a function` nos testes

**Data**: 2026-12-21

**Sintoma**: os testes da gaveta da reclamação quebraram com `TypeError: ... scrollIntoView is not a
function` assim que a conversa passou a abrir rolada até a última mensagem.

**Causa raiz**: o jsdom não tem layout, e por isso não implementa `scrollIntoView`.

**Solução**: uma versão que não faz nada no `src/test/setup.ts`, como já havia para `showModal`. O
teste que confere a rolagem espiona a função (`vi.spyOn`); a rolagem de verdade é conferida no E2E
(`toBeInViewport`).

---

## Uma janela do navegador abre na página inicial a cada E2E

**Data**: 2026-12-21

**Sintoma**: ao rodar o Playwright, o navegador padrão abre a página inicial da Faladoria, mesmo
quando os testes são do `/dashboard`.

**Causa raiz**: a janela não é do teste. O Playwright sobe o site com `pnpm preview`, e o
`vite preview` herda o `server.open: true`, que existe para o `pnpm dev`. Os testes rodam em outro
navegador, sem janela.

**Solução**: `preview.open: false` no `vite.config.ts`. O `pnpm dev` continua abrindo a página.

---

## `toBeHidden()` falha num texto `sr-only`

**Data**: 2026-12-18

**Sintoma**: no E2E da lista de reclamações, `expect(rótulo).toBeHidden()` falhou com "Received:
visible" para um `<dt class="lg:sr-only">` no desktop, onde o texto não aparece na tela.

**Causa raiz**: para o Playwright, visível é ter caixa não vazia e não estar com
`visibility: hidden`. O `sr-only` deixa o elemento com 1×1 px, de propósito, para o leitor de tela
continuar lendo. Para o Playwright, isso é visível.

**Solução**: não usar visibilidade para provar que um texto só existe para leitor de tela. Testar o
que muda para quem enxerga: no desktop, o cabeçalho de colunas (`hidden lg:grid`) aparece acima do
primeiro item; no celular, ele some e o rótulo de cada valor aparece. Para o leitor de tela, usar a
árvore de acessibilidade (`getByRole`, `toHaveAccessibleName`).

---

## Commit levou um arquivo que não estava em stage

**Data**: 2026-12-12

**Sintoma**: `git show --stat` (ou o diff do PR) mostra no commit um arquivo que você não colocou
em stage. O hook passou sem aviso.

**Causa raiz**: o arquivo mudou enquanto o `pre-commit` rodava, quase sempre porque o editor salvou
(salvamento automático ou formatar ao salvar). Desde a 17.6, o `lint-staged` faz `git add` de todo
arquivo rastreado que mudou durante as tarefas, não só dos que estavam em stage. É um risco aceito
de propósito (ver a entrada do `lint-staged` 17 em `DECISIONS.md`).

**Solução**, antes do push. Duas regras valem para as duas receitas abaixo:

- se um comando falhar (o hook recusar o commit, por exemplo), pare e resolva antes de seguir: os
  passos seguintes contam que o anterior deu certo;
- se o próprio intruso tiver mudança sua em andamento, além da que entrou no commit, termine e
  commite essa mudança antes de começar. Senão o `pop` final recusa, porque a receita já mexeu no
  arquivo. Nada se perde (o stash continua guardado), mas desfazer à mão dá mais trabalho.

Quando o intruso está no **último** commit:

```bash
git stash                                                         # guarda o seu trabalho, em stage e fora dele
git restore --source=HEAD~1 --staged --worktree <arquivo-a-mais>  # volta o intruso à versão anterior
git commit --amend --no-edit                                      # refaz o commit sem ele, com o hook
git diff HEAD~1 HEAD -- <arquivo-a-mais>                          # precisa sair vazio: o intruso saiu
git restore --source=HEAD@{1} --worktree <arquivo-a-mais>         # a mudança dele volta, fora do stage
git stash pop --index                                             # devolve o seu trabalho, com o stage como estava
```

- Por que voltar o intruso também no arquivo (`--worktree`) e não só no stage: com a mudança dele
  fora do stage durante o hook, o `lint-staged` pode falhar com "Failed to restore unstaged
  changes" (ver a entrada seguinte). O `HEAD@{1}` é o commit de antes do `--amend`, pelo reflog: é
  de lá que a mudança volta.
- Se o `git stash` disser `No local changes to save`, pule o último passo: o `pop` traria um stash
  antigo. O `git stash` guarda o stage e o resto em separado, e o `--index` devolve cada um ao seu
  lugar. Tirar os arquivos do stage com `git restore --staged` não serve: se a parte de fora mexe
  nas mesmas linhas, a versão que estava em stage se perde.
- Se o `git diff` mostrar só formatação, o hook formatou a versão anterior do intruso, que ainda não
  seguia o Prettier: o `lint-staged` roda em tudo o que está em stage, e o intruso restaurado está.
  É uma mudança só de formato e pode ficar no commit. A outra saída seria pular o hook, e o projeto
  não pula.
- O `--amend` mantém os pais do commit, então serve também para um commit de merge, desde que o
  outro lado do merge não tenha mexido no arquivo intruso (o `HEAD~1` é o lado da sua branch).
- Se o `stash pop` falhar, o stash continua guardado (`git stash list`) e nada se perdeu. Com
  conflito marcado no arquivo, resolva e só rode `git stash drop` depois de conferir, com
  `git diff --cached` e `git diff`, que o stage e o arquivo voltaram como estavam: o `drop` apaga a
  única cópia.
- Se o `pop` falhar sem marcar conflito ("conflicts in index. Try without --index."), quase sempre
  o intruso tinha mudança sua em andamento (a segunda regra do início). Guarde antes uma cópia do
  arquivo (`cp <arquivo-a-mais> <arquivo-a-mais>.bak`): o que você editou nele depois do
  `git stash` não está no stash nem em commit, e o passo seguinte apaga. Volte o arquivo ao commit
  (`git restore --source=HEAD --worktree <arquivo-a-mais>`) e rode
  `git stash branch recupera-trabalho`: ele cria uma branch no commit em que o stash foi feito e
  devolve o stage e o arquivo exatamente como estavam, soltando o stash só se der certo. Dali,
  trazer o trabalho para a sua branch é decisão sua, linha por linha, porque ele foi feito em cima
  do intruso. A cópia `.bak` fica fora do Git: tire dela o que precisar e apague.
- Se o `--amend` recusar porque o commit ficaria vazio (o intruso era a única mudança dele), o commit
  inteiro sobra. Tire-o e devolva a mudança ao arquivo: `git reset --soft HEAD~1`, depois
  `git restore --source=HEAD@{1} --worktree <arquivo-a-mais>` e `git stash pop --index`.

Se já houver commits depois do afetado, a receita acima não serve (ela mexe só no último). Em vez
de reescrever o histórico, faça um commit novo que desfaz só a mudança do intruso:

```bash
git stash                                                                    # guarda o seu trabalho, em stage e fora dele
git diff --binary <afetado>^1 <afetado> -- <arquivo-a-mais> | git apply -R --3way --index   # desfaz a mudança do afetado no arquivo
git diff --cached                                                            # leia: precisa desfazer só o intruso
git commit -m "revert: drop unintended file change" -m "<arquivo-a-mais>"  # o caminho vai no corpo
git restore --source=HEAD~1 --worktree <arquivo-a-mais>                      # a mudança dele volta, fora do stage
git stash pop --index                                                        # devolve o seu trabalho, com o stage como estava
```

- Por que não `rebase -i`: ele refaz os merges do caminho do zero, e o que existia só no commit de
  merge (um arquivo novo, uma resolução de conflito) some, mesmo com `--rebase-merges`. O commit
  novo não reescreve nada: o intruso continua no histórico da branch, mas sai do resultado.
- Por isso esta receita não serve para segredo. O gitleaks roda depois do `lint-staged` e barra os
  segredos que as regras dele reconhecem, mas um formato que ele não conhece passa. Se o intruso
  pode ter levado um segredo, trate a credencial como vazada: revogue e gere outra. Tirar do
  histórico não basta, porque quem já viu o commit (ou o remoto, depois do push) continua com ela.
- O `--binary` faz o `git diff` gerar um patch que o `git apply` consegue desfazer também num
  arquivo binário; sem ele, a receita falha com "cannot apply binary patch".
- O patch desfaz **tudo** o que o afetado mudou no arquivo, não só o intruso. Por isso o
  `git diff --cached` vem antes do commit. Ele pode mostrar mais do que o intruso em dois casos:
  quando o afetado é um merge (o `<afetado>^1` é o primeiro pai, e a diferença inclui o que veio do
  outro lado) e quando um commit seguinte pôs de novo o mesmo valor que o intruso tinha posto. Se
  aparecer algo além do intruso, devolva essa parte no arquivo e no stage (`git add -p`) antes de
  commitar.
- O `--3way` usa as versões inteiras do arquivo, e não só as linhas vizinhas: o patch encaixa mesmo
  que um commit seguinte tenha mexido perto. Se ele parar em conflito (um commit seguinte mexeu nas
  mesmas linhas), resolva no arquivo, rode `git add <arquivo-a-mais>` e siga do `git commit`.
- O `HEAD~1`, depois do commit novo, é o commit de antes da correção: é de lá que a mudança volta.
- O caminho do arquivo vai no corpo da mensagem (`-m` de novo), não no título: o commitlint limita o
  título a 72 caracteres, e muitos caminhos do projeto passam de 40.
- As observações da receita de cima valem aqui: o `git stash` vazio, a formatação e o `pop` que
  falha.

Para não acontecer: não salvar arquivos enquanto o commit roda. Conferir com `git show --stat`
depois de cada commit é o que pega o caso, e a `/revisao-pre-push` também olha os arquivos da
branch.

---

## Commit falha no `pre-commit` com "Failed to restore unstaged changes"

**Data**: 2026-12-12

**Sintoma**: o `lint-staged` roda o ESLint e o Prettier sem erro, mas termina com
`✖ Failed to restore unstaged changes!` e `Reverting to original state because of errors…`. O
commit não é criado. O arquivo volta exatamente como estava antes do `git commit`.

**Causa raiz**: um arquivo com parte em stage e parte fora, com as duas partes a menos de 3 linhas
uma da outra, e uma tarefa (o `eslint --fix` ou o Prettier) mudando a parte em stage. Para rodar as
tarefas só sobre o que vai para o commit, o `lint-staged` esconde a parte de fora num patch e
reaplica esse patch no fim. Desde a 17.7.0, o patch leva 3 linhas de contexto para não voltar no
lugar errado (ver a entrada do `lint-staged` 17 em `DECISIONS.md`). Se uma tarefa mudou essas
linhas de contexto, o patch não encaixa mais.

```
stage:      export const a   =  1   ← o Prettier vira "export const a = 1"
fora:       export const b = 2      ← o contexto deste patch era a linha de cima, que mudou
```

**Solução** (uma das duas):

- colocar o arquivo inteiro no stage (`git add <arquivo>`), se a outra parte também for para o
  commit;
- rodar no arquivo as mesmas correções do hook, na ordem do `.lintstagedrc.json`, e só então
  colocar em stage a parte do commit, para o hook não ter o que mudar:

  ```bash
  pnpm exec eslint --fix <arquivo>     # só para .js, .jsx, .ts e .tsx
  pnpm exec prettier --write <arquivo>
  git add -p <arquivo>                 # escolher de novo só os trechos do commit
  ```

  Só o Prettier não basta: se o ESLint ainda tiver o que corrigir (um `let` que vira `const`, por
  exemplo), o hook muda a linha e o patch volta a não encaixar. As correções valem para o arquivo
  inteiro, mas a parte de fora continua fora do stage.

Não rebaixe o `lint-staged` para fugir do erro: as versões antigas não falham, mas devolvem as
linhas no lugar errado sem avisar.

---

## E2E da meta description do Guia falha de vez em quando no Mobile Safari

**Data**: 2026-12-11

**Sintoma**: `should set the meta description` do Guia (página e categoria) falhava às vezes,
quase sempre no Mobile Safari, recebendo a descrição da home ("Faladoria é um canal de mediação…")
no lugar da do Guia. Rodando de novo, passava.

**Causa raiz**: corrida no teste, não defeito da aplicação. O `index.html` já vem com a descrição
da home, e o `useDocumentMeta` só troca pela da página num `useEffect`, que roda depois de o React
desenhar a tela. O teste esperava o `h1` aparecer e lia o atributo **uma vez** com
`getAttribute('content')`. Entre o `h1` aparecer e o efeito rodar há um intervalo pequeno; num
aparelho lento (o Mobile Safari emulado é o mais lento da suíte), a leitura caía dentro dele.

```
HTML estático ── h1 desenhado ── useEffect troca a meta
 (desc. home)        │                  │
                     └── leitura única ─┘  ← às vezes lia aqui
```

**Solução**: trocar a leitura única por `expect(locator).toHaveAttribute('content', /…/)`, que
tenta de novo até o tempo limite. As expressões (`/Guia completo.*SUS/`, `/direitos.*SUS/`) não
casam com a descrição da home, então o teste continua acusando se a página deixar de trocar a meta.
O teste do artigo já usava essa forma e nunca falhou. Prova inversa: com um atraso temporário de
3 s no `useDocumentMeta`, a forma antiga falhou 4 de 4 vezes (chromium e webkit) e a nova passou
4 de 4. Regra: estado que muda depois da renderização se confere com asserção que espera, nunca
com leitura única.

---

## PR para a `main` fica `BLOCKED` com todos os checks verdes

**Data**: 2026-12-11

**Sintoma**: o #105 tinha `quality`, `e2e`, CodeQL, CodeRabbit e Vercel verdes, nenhum erro, e o
botão de merge continuava bloqueado (`mergeStateStatus: BLOCKED`, `mergeable: MERGEABLE`).

**Causa raiz**: o ruleset exige checks **pelo nome** (o `name:` do job). Ele foi atualizado com os
nomes do template quando o CI da `feat/dashboard` foi alinhado, mas a `main` ainda rodava o
`ci.yml` antigo, com os jobs `quality` e `e2e`. Um check exigido que nunca roda não aparece como
falha: o GitHub só espera por ele, para sempre.

**Solução**: comparar o que o ruleset exige com os jobs que rodaram:

```bash
gh api repos/<dono>/<repo>/rulesets/<id> --jq '.rules[] | select(.type=="required_status_checks") | .parameters.required_status_checks[].context'
gh pr checks <número>
```

Aqui, o CI do template foi trazido para a `main` (ver `DECISIONS.md`, "CI do template na `main`
antes do painel"). Num `pull_request`, o GitHub roda os workflows da branch do PR, então o próprio
PR que traz o CI novo já produz os nomes exigidos. Regra: renomear um job exige atualizar o
ruleset **e** levar o workflow novo a todas as branches que o ruleset protege.

O ruleset se atualiza com o `scripts/setup-github.mjs` do repositório `react-vite-template` (não
existe cópia aqui), rodado de um clone dele. O script regrava o ruleset inteiro, então todo
`--branch` e todo `--check` exigidos hoje precisam ir no comando, não só o que mudou:

```bash
# no clone do react-vite-template; --dry-run mostra o que mudaria sem alterar nada
node scripts/setup-github.mjs LeidejanedaRosa/faladoria-web --dry-run \
  --branch feat/dashboard \
  --check "Lint, tipos, testes e build" \
  --check "Dependências e segredos" \
  --check "E2E (chromium, firefox, webkit)" \
  --check "Lighthouse (perf, a11y, boas práticas, SEO)" \
  --check "Título do PR (Conventional Commits)" \
  --check "Vercel"
```

Conferida a saída, rodar de novo sem o `--dry-run`. Sem o script à mão, o caminho manual é
Settings → Rules → "Proteger branches de integração" → "Require status checks to pass".

---

## `VITE_SENTRY_TRACES_SAMPLE_RATE=0` ligava 100% de tracing

**Data**: 2026-12-11

**Sintoma**: com a taxa configurada em `0`, para poupar a cota do Sentry, o app enviava todos os
traces. Nenhum erro aparecia; só a cota sendo gasta.

**Causa raiz**: a leitura era `Number(env) || 1.0`. O `||` troca qualquer valor _falsy_ pelo da
direita, e `0` é falsy. O operador servia para "valor ausente", mas `Number('')` também é `0`, então
ausente e zero viravam a mesma coisa, e os dois caíam no padrão.

**Solução**: tratar "ausente" (`undefined` ou texto vazio) antes de converter, e validar o número
(finito, entre 0 e 1). Ver DECISIONS (2026-12-11, taxas do Sentry).

**Regra prática**: `x || padrão` só serve quando 0, `''` e `false` também devem cair no padrão.
Para "só quando faltar", use `x ?? padrão`, e trate texto vazio à parte: variável de ambiente
vazia chega como `''`, não como `undefined`.

---

## Teste unitário aceitava "(você)" colado no nome: o jsdom põe espaço onde o navegador não põe

**Data**: 2026-12-11

**Sintoma**: na auditoria do fichário, a árvore de acessibilidade do Chromium mostrava
"Carla Dias(você)", sem espaço. Mas o teste unitário `drawerOf('Carla Dias (você)')`, que procura
o drawer por esse nome, passava. E outro teste afirmava `'Carla Dias(você)'` como texto esperado,
com o defeito gravado como regra.

**Causa raiz**: o espaço vinha só de uma margem (`ml-2`), e no DOM não havia caractere entre o
nome e o `<span>`. O Chrome calcula o nome acessível juntando o texto inline como ele está. A
biblioteca que o Testing Library usa no jsdom (`dom-accessibility-api`) não tem layout e separa os
elementos com espaço por conta própria. O mesmo DOM dava nomes diferentes nos dois ambientes.

**Solução**: um espaço de verdade (`{' '}`) antes do `<span>`. No unitário, a prova é o
`textContent`, que não passa por esse cálculo. No e2e, `toHaveAccessibleName('Carla Dias (você)')`
no navegador real; sem o espaço, ele falha com `Received: "Carla Dias(você)"`. Ver DECISIONS
(2026-12-11, auditoria).

**Regra prática**: nome acessível com mais de um elemento se prova no navegador, e não no jsdom.
Margem e gap são só visuais: separação de palavras precisa ser texto.

---

## e2e de CLS da Transparência falhando 1 vez em 40, só no firefox

**Data**: 2026-11-26

**Sintoma**: `transparency-section.spec.ts > should not shift the layout when the totals arrive`
saiu como "flaky" no relatório do Playwright do CI (#95): falhou na primeira tentativa e passou na
segunda, então o `retries: 2` deixou o CI verde. O erro não fala de layout:

```
TypeError: Cannot read properties of null (reading 'height')
> const loadedHeight = (await firstCard.boundingBox())!.height
```

Reproduzido localmente: 1 falha em 40 rodadas (`--repeat-each 40 --retries 0 --workers 4`, só
firefox). No `error-context.md` da falha, a seção está completa, com os quatro cards e os números.

**Causa raiz**: corrida no teste, não defeito da aplicação. O teste mede a altura no primeiro
instante em que o `<dl>` existe, mas `boundingBox()` devolve `null` quando o elemento ainda não tem
caixa visível. A explicação mais provável, não provada, é que o firefox ainda não tinha calculado o
layout do card recém-inserido. O `!` transformava esse "ainda não" num `TypeError`, que escondia o
motivo.

**Solução**: antes e depois da chegada dos totais, `expect.poll` repete a leitura só até existir
uma altura (`toBeGreaterThan(0)`), guarda essa primeira altura e compara uma vez. Fazer polling até
a altura ficar igual à do skeleton seria errado (apontado pelo CodeRabbit no #96): um card que
aparece maior e depois se ajusta passaria, e o usuário teria visto o pulo. Provas:

- 120 de 120 rodadas no firefox. Com a chance de falha de antes (1/40), passar em todas teria
  ~5% de chance.
- Prova inversa: sem o espaço da porcentagem no `StatsGridSkeleton`, o teste falha com
  `Expected: 128, Received: 156`. O deslocamento real continua sendo pego, agora com uma mensagem
  que diz o que aconteceu.

**Regra prática**: o relatório do Playwright do CI mostra os "flaky" que o `retries` esconde. Vale
olhar a cada PR. Medição de layout em e2e não lê `boundingBox()` uma vez só com `!`: espera até o
valor existir.

---

## Testes de formulário falhando só com a máquina ocupada

**Data**: 2026-11-26

**Sintoma**: o pre-push falhou duas vezes, sem nenhuma mudança em `src/`, com a máquina recém-ligada
(load average 10 a 23):

- `CityTagsField > offers only the served cities`: `expect(element).toBeEnabled()` dentro de um
  `waitFor`, com o campo ainda desabilitado.
- `NewAccountForm > hides the cities for the administration...`: `Test timed out in 5000ms`.

Rodados de novo, ou isolados, passavam.

**Causa raiz**: limites calibrados para uma máquina ociosa. Medidos em 3 rodadas, os testes desses
arquivos levam de 290 a 670 ms. O mais lento é sempre o primeiro do arquivo, que paga o aquecimento
(primeira renderização, primeiro cliente do React Query, código ainda não otimizado), e é justamente
ele que dependia do limite mais curto: o `waitFor` desiste em 1 s por padrão, a ~1,5× do tempo
normal. Com a CPU dividida entre VS Code, Chrome e a atualização do flatpak que roda depois do
boot, a máquina ficou mais de duas vezes mais lenta e o limite estourou. Não é a aplicação: a API
dos testes é falsa e responde na hora, o tempo é todo do jsdom e do `userEvent`.

Hipóteses descartadas, porque não reproduziram: CPU lenta (com 1 núcleo, o Vitest roda um arquivo
por vez e nada falha) e CPU disputada isolada (suíte inteira em 2 núcleos, 4 workers e 2 processos
queimando CPU: 1058 de 1058 nas duas rodadas). O pico real do pós-boot foi maior do que a simulação.

**Solução**: `asyncUtilTimeout: 3000` no `src/test/setup.ts` (folga de ~5× sobre o pior caso
medido) e `testTimeout: 10_000` no `vitest.config.ts`. O limite só diz quando desistir: o `waitFor`
termina assim que a condição vale, então um teste que passa em 400 ms continua levando 400 ms. Prova:
um `waitFor` cuja condição leva 1,5 s passa com o limite novo e falha em 1023 ms com o antigo.

**Regra prática**: tempo limite de teste não mede desempenho; desempenho é do Lighthouse e do
web-vitals. Para a lentidão não sumir de vista, `slowTestThreshold: 1000` destaca no relatório
todo teste acima de 1 s, sem falhar. Na primeira rodada ele apontou dois, ambos de tentativas
repetidas com espera (`useIbgeCities` e `ServiceAreasPage`). Quando um teste instável aparecer,
guardar a saída inteira do hook: no primeiro episódio, só o resumo "1 failed" ficou registrado.

---

## A `key` no `<Route>` não remonta a pasta, e um teste "provou" o contrário

**Data**: 2026-11-22

**Sintoma** (comentário do CodeRabbit no #89): uma criação de conta iniciada na Equipe, terminada
com o drawer de Gestores aberto, fechava esse drawer e reabria o da Equipe. Na triagem, eu afirmei
que não acontecia, porque cada pasta é uma rota com `key` própria e o drawer antigo desmontaria. O
teste que escrevi para provar isso passou.

**Causa raiz**: duas.

1. A `key` está no `<Route>`, e o React Router desenha o `element` dele num lugar fixo da árvore. As
   duas pastas usam o mesmo componente (`TeamRoute`), então o React reaproveita a instância: nada
   desmonta, o `isOpen` do drawer continua `true`, e o `close()` da criação antiga roda.
2. O teste conferia o endereço logo depois de a janela "Conta criada" aparecer, mas o `navigate(-1)`
   que fecha o drawer é aplicado numa transition, depois. Lido cedo, o endereço ainda era o certo. A
   prova inversa denunciou: sem a guarda, o teste continuava passando. Uma sonda (um valor gravado
   no `globalThis` e lido num `expect` que falha de propósito) mostrou `onCreated` rodando com
   `isOpen=true`.

**Solução**: o drawer guarda a pasta aberta e só fecha se for a mesma de quando a criação começou.
O teste espera a criação terminar e chama `await act(async () => {})`, que descarrega o trabalho
pendente do React (inclusive a transition), antes de ler o endereço. Sem a correção, ele falha com
`/dashboard/equipe/nova`. Ver DECISIONS (2026-11-22, revisão do #89).

**Regra prática**: `key` só remonta o componente que a recebe. E um teste que deveria provar que
algo **não** acontece precisa de uma prova inversa: se ele passa com o defeito, não prova nada.

---

## e2e: contorno de foco ausente só no Firefox, com o foco no lugar certo

**Data**: 2026-11-22

**Sintoma**: o teste "a linha nova mostra o contorno depois de carregar mais" passava no Chromium e
no WebKit e falhava no Firefox: a linha tinha o foco, mas `outline-style` vinha `none`.

**Causa raiz**: o contorno usa `:focus-visible`, e cada navegador decide quando um foco movido **por
código** combina com ele. O Firefox olha se a última **mudança de foco** veio do teclado. O teste
chegava ao botão com `locator.focus()` (foco por código) e só então apertava Enter: para o Firefox,
nenhuma navegação pelo teclado tinha acontecido. Não era defeito do produto: chegando ao botão com
Tab, como uma pessoa faz, o contorno aparece.

**Solução**: o teste chega ao botão pelo teclado (`Shift+Tab` e `Tab`) antes do Enter. A prova
inversa (sem o contorno) continua falhando no Chromium e no Firefox.

**Regra prática**: teste de `:focus-visible` precisa reproduzir o caminho do teclado, não só o
estado final. `locator.focus()` é foco por código, e a heurística de cada navegador trata isso de um
jeito.

---

## Foco caía no `<body>` quando "Tentar de novo" trazia um histórico vazio

**Data**: 2026-11-22

**Sintoma** (achado do CodeRabbit no #88): o histórico falhava ao carregar, a pessoa usava "Tentar
de novo" pelo teclado, e a resposta vinha sem nenhuma ação. A mensagem "Nenhuma ação registrada
ainda." aparecia, mas o foco ia para o `<body>`.

**Causa raiz**: o `useRecoveryFocus` leva o foco para o seu `targetRef` quando o retry dá certo. O
`targetRef` só estava na lista; o estado vazio não tinha alvo. O botão de retry some quando a busca
acaba, e o foco fica sem lugar.

**Solução**: o estado vazio também recebe o `targetRef` (uma `div` com `tabIndex={-1}`). Teste:
retry que responde vazio, com o foco conferido na mensagem.

**Regra prática**: com `useRecoveryFocus`, **todo** estado que pode substituir o erro precisa ter o
alvo: lista, vazio, o que mais houver.

---

## Foco no item novo falhava: a Promise do `fetchNextPage` resolve antes da tela

**Data**: 2026-11-22

**Sintoma**: ao escrever o "Carregar ações mais antigas" do histórico, a primeira versão fazia
`await fetchNextPage()` e procurava o item novo logo depois, para dar foco a ele. No teste do hook,
`result.current.data` logo depois do `act` também ainda tinha só a primeira página.

**Causa raiz**: a Promise do `fetchNextPage` resolve quando a página chega ao cache do TanStack
Query, e não quando o React desenha a lista nova. Entre as duas coisas, o item ainda não existe no
DOM.

**Solução**: o clique guarda o índice da primeira ação nova num ref, e um efeito que depende do
total de ações dá o foco quando esse total passa do índice, já com o item na tela. No teste,
`waitFor` em vez de ler o resultado logo depois do `act`. Ver DECISIONS (2026-11-22, histórico).

**Regra prática**: "os dados chegaram" e "a tela mostrou" são momentos diferentes. Mexer no DOM
depois de uma busca é trabalho de efeito, não do `await`.

---

## Testes do drawer quebraram com o histórico: a API falsa não conhecia a rota

**Data**: 2026-11-22

**Sintoma**: com o histórico na aba Acesso, os testes do drawer acusaram
`Cannot read properties of undefined (reading 'length')` dentro do `ActionHistory`.

**Causa raiz**: o `fakeUsersApi` (e um teste com `fetch` programado à mão) respondia rotas
desconhecidas com outra coisa (a lista de cidades), e o componente leu `page.actions` de uma
resposta fora do contrato.

**Solução**: ensinar à API falsa a rota nova (`staffActions`, filtrando por `actorId`) e separar
cidades ativas de removidas por `status`, como a API real. O componente não ganhou defesa contra
uma resposta que a API nunca manda: isso seria código para o teste, não para o produto.

**Regra prática**: quando um componente passa a chamar uma rota nova, toda API falsa que o
renderiza precisa conhecê-la. Melhor ainda: a falsa lança erro em rota desconhecida, como o
`routeApi` faz.

---

## Estado do filtro sumia ao digitar logo depois de escolhê-lo

**Data**: 2026-11-21

**Sintoma**: no e2e, só no Firefox, escolher SP e preencher a busca deixava a URL em
`?busca=jose`, sem `estado=SP`. Nos outros navegadores o mesmo teste passava.

**Causa raiz**: o hook escrevia com `setSearchParams(atual => …)`. No React Router, `atual` são os
params da **última renderização**, e não os da escrita anterior (a documentação do React Router
avisa: a forma com função não enfileira como o `setState`). Como o React Router aplica a URL numa
transition, a renderização com `estado=SP` ainda não tinha acontecido quando a busca foi escrita, e
a busca partiu de uma URL sem o estado. O Firefox só deixou visível uma corrida que existia em todos.

**Solução**: o hook guarda a última URL que escreveu num ref e parte dela em cada escrita. Um efeito
atualiza o ref a cada renderização com params novos, para acompanhar mudanças de fora (o cartão da
pasta, Voltar). Teste unitário: duas escritas no mesmo `act`, sem renderização entre elas.

**Regra prática**: a função de `setSearchParams` não é um `setState`. Duas escritas seguidas, antes
de a tela atualizar, precisam partir de um valor que a própria escrita mantém.

---

## Busca dos filtros continuava filtrando depois de clicar na pasta

**Data**: 2026-11-21

**Sintoma** (achado do CodeRabbit no #86): com `?estado=MG&busca=ana`, clicar no cartão "Equipe"
levava a `/dashboard/equipe`. Estado e Cidade voltavam a "todos", mas o campo de busca continuava
com "ana" e a lista, filtrada, enquanto a URL dizia que não havia filtro. Recarregar mudava o
resultado.

**Causa raiz**: a busca vive num `useState` (para não perder letras com as transitions do React
Router), e o inicializador do `useState` só roda na montagem. A pasta é a mesma rota, então a
lista não remonta: a URL mudou e o estado não soube.

**Solução**: o hook guarda o último valor visto da URL e, quando ele muda, compara com o texto
digitado sem os espaços das pontas. Diferente quer dizer que a mudança veio de fora, e o campo
segue a URL. A comparação com o texto aparado evita que a própria digitação ("ana " na tela,
"ana" na URL) apague o espaço que a pessoa acabou de digitar. Ver DECISIONS (2026-11-21,
filtros).

**Regra prática**: estado local inicializado a partir de algo que pode mudar (prop, URL) precisa
de um caminho para acompanhar a mudança. Quando o componente não remonta, o inicializador não
roda de novo.

---

## Callback do `mutate()` não roda: a senha temporária nunca aparecia

**Data**: 2026-11-21

**Sintoma** (achado do CodeRabbit no #85): fechando o drawer "Nova conta" enquanto aparecia
"Criando…", a conta era criada, mas a senha temporária nunca era mostrada.

**Causa raiz**: no TanStack Query, os callbacks passados a `mutate(variables, { onSuccess })` só
rodam enquanto o componente que chamou continua na tela. Fechado o drawer, o formulário saía, e o
`onSuccess` era descartado em silêncio. Os callbacks do `useMutation({ onSuccess })` (atualizar o
cache) continuam rodando, por isso a conta aparecia na lista.

**Solução**: `await mutateAsync(...)`, que resolve a promessa mesmo depois de o componente sair, e a
senha vai para a lista, que continua na tela. Teste: o `fakeUsersApi` ganhou `holdCreate`, para o
teste fechar o drawer antes de a API responder.

**Regra prática**: resultado que precisa sobreviver ao componente (senha, aviso, navegação) não fica
num callback de `mutate()`.

---

## Aviso de "salvo" sumia quando a conta mudava de pasta

**Data**: 2026-11-21

**Sintoma** (achado do CodeRabbit no #85): ao trocar o papel de alguém de Assistente para Gestão e
salvar, o drawer ia para `/dashboard/gestores/:id`, mas as regiões de status ficavam vazias: sem
"salvo" e sem o aviso de casos fora do alcance.

**Causa raiz**: no render em que a pasta não batia, a página devolvia `<Navigate>` no lugar do
drawer. Isso desmontava o drawer e o formulário, e a outra pasta montava tudo de novo, com o estado
vazio. Um teste com uma asserção feita para falhar mostrou o que estava na tela:
`[ '', '', '' ]`.

**Solução**: a página continua desenhando o drawer e navega num `useEffect`. A árvore tem a mesma
forma nas duas pastas, e o React reaproveita o formulário com a mensagem. Ver DECISIONS
(2026-11-21, drawer).

**Regra prática**: `<Navigate>` no render desmonta tudo o que estava no lugar dele. Se o estado
precisa atravessar a navegação, navegue num efeito.

---

## `/nova` aberto direto ficava com o título de index.html

**Data**: 2026-11-21

**Sintoma** (segunda rodada do CodeRabbit no #85): abrir `/dashboard/gestores/nova` pelo endereço
(ou recarregar ali) deixava a aba com o título inicial, sem o nome da pasta nem `noindex`.

**Causa raiz**: uma regressão da correção do título da pasta. A lista passou a dar o título só
quando não há drawer, mas o drawer da conta nova nunca teve título próprio: ele dependia de a
lista sempre escrever "Equipe" ou "Gestores".

**Solução**: o `NewAccountDrawerPage` chama `useDocumentMeta` ("Nova conta · Gestores",
`noindex, nofollow`), como o drawer da conta já fazia. Ver DECISIONS (2026-11-21, drawer).

**Regra prática**: ao tirar uma responsabilidade de um componente pai, procure os filhos que
dependiam dela sem declarar.

---

## `focus:outline-none` do Tailwind não tira o contorno de foco

**Data**: 2026-11-21

**Sintoma**: o título do drawer, que recebe foco ao abrir (`tabIndex={-1}`), aparecia com o
contorno roxo, mesmo com a classe `focus:outline-none`.

**Causa raiz**: camadas de CSS. A regra `*:focus-visible { outline: … }` do `src/index.css` fica
fora de qualquer `@layer`, e o Tailwind v4 põe as utilidades em `@layer utilities`. Uma regra fora
de camada vence qualquer regra dentro de uma, seja qual for a especificidade. A classe nunca
funcionou: os alvos do `useRecoveryFocus` também ganhavam o contorno.

**Solução**: a regra global passou a `*:focus-visible:not([tabindex='-1'])`. Esses elementos
recebem foco por código, para o leitor de tela anunciar onde a pessoa chegou, e não são controles.
Ver DECISIONS (2026-11-21, drawer).

**Regra prática**: antes de culpar a especificidade, veja se as duas regras estão na mesma camada.

---

## e2e: o Tab "sai" do drawer modal

**Data**: 2026-11-21

**Sintoma**: o teste que apertava Tab 25 vezes esperando o foco sempre dentro do `<dialog>` falhava:
a cada volta completa, `document.activeElement` era o `<body>`.

**Causa raiz**: a premissa do teste estava errada. O `showModal()` deixa a página de trás inerte,
mas não prende o foco dentro da aba: ao passar do último controle, o foco vai para a interface do
próprio navegador (barra de endereço), e a página vê o `<body>`. Depois ele volta ao primeiro
controle do diálogo. Um registro de cada Tab mostrou o ciclo: 9 no drawer, 1 no `<body>`, 9 no
drawer.

**Solução**: o teste afirma a regra que importa, "o foco nunca chega a um elemento da página fora do
drawer", aceitando o `<body>`. A prova inversa (`show()` no lugar de `showModal()`) faz o teste
falhar.

---

## Testes que passariam com o defeito: `accessibleName` e `api.sent`

**Data**: 2026-11-21

**Sintoma**: dois testes novos passaram de primeira, e um deles passaria mesmo se o código estivesse
errado.

**Causa raiz**:

- `screen.getAllByRole('radio').map(radio => radio.accessibleName)`: o jsdom não implementa
  `accessibleName`, e o snapshot gravou `[undefined, undefined]`. Qualquer par de radios passaria.
- No teste do "Cancelar" da conta, `expect(api.sent).toEqual([])`: o `fakeUsersApi` guarda as
  criações em `sent` e as alterações em `changes`. Um "Cancelar" que salvasse não apareceria em
  `sent`.

**Solução**: `getByRole('radio', { name: … })` para cada radio esperado, mais a contagem; e
`api.changes`. A prova inversa (o botão "Cancelar" como `type='submit'`) passou a falhar com
`expected [ { name: 'Ana Lima' } ] to deeply equal []`.

**Regra prática**: um teste novo que passa de primeira ainda não provou nada. Quebre o código de
propósito e veja o teste falhar.

---

## e2e que passa na máquina e falha no CI: duas corridas de tempo

**Data**: 2026-11-14

**Sintoma**: no CI do PR 74 (suíte inteira, 1 worker, ~31 min), dois testes que sempre passavam
localmente falharam ou ficaram instáveis:

- `auth-pages.spec.ts`, "card on the left for login and on the right for the change": esperava
  48px de folga à direita e recebeu 400. Falhou no Mobile Chrome e foi instável no Chromium.
- `team.spec.ts`, "axe with the errors and the city list open": a lista de cidades não apareceu.
  Foi instável no Mobile Chrome.

**Causa raiz** (as duas são do teste, não do app):

1. **O cartão foi medido antes de começar a deslizar.** O `cardAtRest` espera as animações que
   _existem_ no cartão (`getAnimations()`). O React Router 7 renderiza a troca de rota dentro de
   uma transição, então logo depois do clique pode ainda não haver animação nenhuma: a lista vem
   vazia, `Promise.all([])` resolve na hora, e o cartão é medido no lugar do login (400 = a folga
   do lado oposto). Com a CPU 6× mais lenta (DevTools), não havia animação logo após o clique em 8
   de 10 execuções.
2. **O React Hook Form roubou o foco depois que o teste digitou.** Num envio com erro, ele foca o
   primeiro campo inválido duas vezes: na hora e de novo num `setTimeout`. Os erros podem aparecer
   na tela antes desse timer. O teste via "Escreva o nome.", digitava na busca de cidade, a lista
   abria, e então o timer devolvia o foco ao "Nome". A busca perdia o foco e a lista fechava. O
   retrato da página no relatório do CI mostrava exatamente isso: a busca com "a" e sem
   `[expanded]`.

**Solução**:

1. Depois do clique, o teste espera o sinal certo antes de medir: a URL da troca de senha e o
   cartão saindo da posição do login (`expect.poll`). Só então espera a animação acabar.
2. Depois do erro, o teste espera um `setTimeout` vazio (`formFocusSettled`). Timers com o mesmo
   atraso rodam na ordem em que foram agendados, então o do React Hook Form, agendado antes, já
   rodou. É determinístico, sem `waitForTimeout` chutado.

**Como foi provado**: as duas falhas não aparecem numa máquina rápida, então foram provocadas.
Para o cartão, a CPU ficou 6× mais lenta: a espera nova deu 48px nas 10 execuções. Para o foco,
os `setTimeout` de 0ms foram atrasados em 200ms, como num navegador ocupado: sem a correção, o
teste falhou 3 de 3 vezes com o mesmo erro do CI; com ela, passou 3 de 3.

**Regra prática**: "esperar as animações que existem" e "o texto de erro apareceu" não são o
mesmo que "a tela terminou de reagir". Espere o efeito que o teste quer medir.

---

## axe acusa contraste na pasta aberta: `opacity` no texto branco

**Data**: 2026-11-12

**Sintoma**: o e2e do painel passou a falhar no axe (`color-contrast`, `serious`) na página
inicial da admin, apontando a legenda "em aberto" da pasta Reclamações. O título da mesma pasta,
também branco, passava.

**Causa raiz**: a legenda tinha `opacity-90`. Sobre um fundo colorido, branco a 90% vira uma
mistura do branco com o fundo, e o contraste cai. Calculado: o branco puro sobre `purple-medium`
dá 5,03:1, e a 90% dá 4,39:1, abaixo dos 4,5:1 que texto pequeno exige. O âmbar das Gestores
caía igual (5,02 → 4,39). O verde da Equipe passava raspando (4,75). O axe só pegou o roxo porque
nenhum teste abria a pasta Gestores.

**Solução**: tirar a `opacity-90`, e diferenciar a legenda só pelo tamanho. O e2e passou a rodar o
axe com **cada uma** das três pastas aberta. A prova inversa (devolver a `opacity-90`) faz
falhar exatamente as pastas roxa e âmbar.

**Regra prática**: para "suavizar" texto sobre fundo colorido, calcule o contraste da cor
resultante. Não confie no olho, nem em um teste que só cobre uma das cores.

---

## Pre-commit barrado pelo gitleaks: senha inventada de teste tomada por segredo

**Data**: 2026-10-28

**Sintoma**: o commit dos testes da equipe não era criado. O `gitleaks protect --staged`
acusava `generic-api-key` em `src/test/fixtures/users.ts` e `tests/panel/team.spec.ts`.

**Causa raiz**: a regra `generic-api-key` junta duas pistas: uma palavra-chave no nome
(`PASSWORD`) e um valor com **entropia** alta, isto é, caracteres variados como os de uma chave
de verdade. A senha inventada `Xk3q-9fQa-2mPz` imitava bem demais uma senha gerada. O gitleaks
não sabe que o valor é falso; só vê que ele tem cara de real.

**Solução**: trocar o valor por `senha-de-teste`, que é legível e tem entropia baixa. Os testes
só conferem que a senha aparece, não o formato dela. A alternativa de marcar a linha com
`// gitleaks:allow` foi rejeitada: ensina o projeto a silenciar o scanner, e um segredo real
colado ao lado da exceção também passaria.

---

## "Escolha pelo menos uma cidade" não aparecia com os outros erros: causa diagnosticada errado

**Data**: 2026-10-28

**Sintoma**: no print da equipe com o formulário enviado vazio, apareciam os erros de nome,
e-mail e papel, mas não o de cidade.

**Primeiro diagnóstico (errado)**: "o Zod pula o `.refine` enquanto qualquer campo é inválido".
A correção foi a opção `when` do `refine`, que o fazia rodar quando papel e cidades eram válidos.
Um teste com papel "gestão" e nome vazio mostrou os três erros, e a correção pareceu confirmada.

**Como apareceu**: na prova inversa, tirar o `when` não quebrou nenhum teste. Uma sonda no Node
mostrou que, no Zod 4, o `refine` **roda** depois de checagens que falham (`min`, formato de
e-mail). Só um **erro de tipo** o pula, porque sem o tipo certo a regra não tem como confiar nos
dados que recebe:

```
nome "" · e-mail "" · papel "manager" · 0 cidades  →  nome | e-mail | cidade   (sem `when`)
nome "" · e-mail "" · SEM papel       · 0 cidades  →  nome | e-mail | papel    (sem `when`)
```

**Causa raiz**: o formulário vazio não tinha **papel**, e papel ausente é erro de tipo (o `enum`
não aceita `undefined`). O `when` também exigia papel válido, então não mudava nada. E sem papel
o comportamento está certo: não dá para saber se a cidade é obrigatória.

**Solução**: o `when` saiu. Ficou o teste "shows the missing city together with the other errors",
que protege o comportamento caso uma versão do Zod mude essa regra. **Lição**: o teste que
"confirma" uma correção precisa reproduzir o cenário do sintoma (aqui, o formulário sem papel), e
a prova inversa vale também para a correção: se tirá-la não quebra nada, ela não era necessária.

---

## Prova inversa que "pega" pelo motivo errado

**Data**: 2026-10-28

**Sintoma**: para provar que o item "Equipe" do menu é só da administração, a sabotagem apagou a
linha `roles: ['admin']` do item. Os testes quebraram, mas foram os errados: "gives admin the
panel home", "gives assistant the panel home"...

**Causa raiz**: sem `roles`, `item.roles.includes(role)` lança erro para **qualquer** papel. A
sabotagem quebrou o arquivo, não a regra; o teste da regra nem chegou a ser avaliado.

**Solução**: sabotar trocando o valor por outro **válido** (`roles: EVERY_ROLE`). Aí só "shows the
team only to the administration" falha. Regra: a sabotagem tem que deixar o código funcionando
com a regra errada, e o teste que falha tem que ser o da regra, não um vizinho.

---

## Foco cai no `<body>` depois de "Tentar de novo", só quando a consulta vem por prop

**Data**: 2026-10-27

**Sintoma**: na lista de cidades, depois de um "Tentar de novo" que dá certo, o foco ia para o
`<body>`. Nas contagens da página inicial, com o mesmo `useRecoveryFocus`, funcionava.

**Causa raiz**: a página chamava `useServiceAreas` e passava o resultado como prop para a lista,
que chamava o `useRecoveryFocus`. Quando a tentativa termina, o hook encerra o `isRetrying` e, no
efeito seguinte, procura a lista para focar. Mas o TanStack Query avisa os componentes que
observam a consulta com um pequeno atraso (`notifyManager`), e a página só repassa os dados novos
um render depois. Nesse meio, a lista ainda recebia a prop antiga ("erro"), não estava montada, e
o efeito não tinha o que focar.

```
contagens:  [useQuery + useRecoveryFocus]  → o render que encerra a tentativa já tem os dados
cidades:    página [useQuery] → prop → lista [useRecoveryFocus]
            render 1: tentativa encerrada, prop ainda "erro" → efeito: nada a focar
            render 2: a prop chega com os dados              → efeito já rodou
```

**Solução**: a lista chama a própria consulta (a página lê o mesmo cache para as contagens das
abas, sem pedido a mais). Regra: **a consulta e o `useRecoveryFocus` ficam no mesmo componente**.
O teste "keeps the retry button focused while it retries, then focuses the list" falhava antes e
passa depois.

---

## Um teste passa sozinho e falha depois de outro: a API falsa alterava a fixture

**Data**: 2026-10-27

**Sintoma**: os testes de remover "Varginha/MG" não achavam o botão, mas só quando rodavam depois
do teste de correção, que troca Varginha por Vargem Alegre.

**Causa raiz**: a API falsa (`src/test/fakeServiceAreasApi.ts`) copiava as listas
(`[...active]`), mas não as cidades de dentro. A correção (`Object.assign`) mudou o objeto
`VARGINHA` da fixture, e os testes seguintes começaram com "Vargem Alegre".

**Solução**: copiar cada cidade (`active.map(area => ({ ...area }))`). Regra: um dublê com estado
copia **os objetos**, não só o array.

---

## jsdom: `<dialog>` sem `showModal()` nem `close()`

**Data**: 2026-10-27

**Sintoma**: `TypeError: dialog.showModal is not a function` nos testes do `ConfirmDialog`.

**Causa raiz**: o jsdom 25 tem o elemento e a propriedade `open`, mas não os métodos.

**Solução**: em `src/test/setup.ts`, os dois métodos só alternam o atributo `open`. O que o
navegador faz de verdade nesse modo (foco preso, página inerte, Escape) é conferido no E2E. No
teste de unidade, o Escape é simulado com o evento `cancel`.

---

## Playwright não clica numa opção com `aria-disabled`

**Data**: 2026-10-27

**Sintoma**: o teste "should not let an already served city be chosen" estoura o tempo em
`locator.click`.

**Causa raiz**: o Playwright trata `aria-disabled="true"` como desabilitado e espera o elemento
habilitar antes de clicar. O `force: true` resolveria, mas a regra `playwright/no-force-option`
(e o `--max-warnings 0`) não deixa.

**Solução**: `locator.dispatchEvent('click')`, que manda o clique direto, como o de uma pessoa.

---

## axe: contagem das abas com contraste 4,34:1

**Data**: 2026-10-27

**Sintoma**: o axe acusa `color-contrast` no "(1)" ao lado de "Removidas".

**Causa raiz**: `text-slate-500` sobre `bg-slate-100` dá 4,34:1; texto de 14px pede 4,5:1. Sobre
branco, o mesmo cinza passa (4,8:1), por isso não aparecia em outros lugares.

**Solução**: `text-slate-600`. Regra: cinza claro sobre fundo cinza precisa ser conferido; sobre
branco, `slate-500` é o limite.

---

## `pnpm lint` falha num `.d.ts` gerado, só num clone novo

**Data**: 2026-10-27

**Sintoma**: num clone novo, `pnpm build` e depois `pnpm lint` acusam erros do Prettier em
`tests/helpers/publicBoardApi.d.ts`, um arquivo que ninguém escreveu. Na máquina de quem já tinha
o projeto, o mesmo comando passa.

**Causa raiz**: o `tsconfig.node.json` é composite com `emitDeclarationOnly` e não tinha
`declarationDir`, então o `tsc -b` gravava cada `.d.ts` ao lado do `.ts`. O `.gitignore` escondia
esses arquivos do git, mas o ESLint não lê o `.gitignore`. A diferença entre as máquinas vinha do
build incremental: com o `tsconfig.node.tsbuildinfo` em cache, o `tsc -b` considera o projeto
atualizado e não grava de novo o `.d.ts`; só um clone novo (sem cache) o gerava.

**Solução**: `declarationDir` em `node_modules/.tmp/node-declarations`, como os outros dois
tsconfigs (ver DECISIONS, 2026-10-27).

Quem já tinha o projeto ainda tem os `.d.ts` gravados pela configuração antiga. Como eles saíram do
`.gitignore`, aparecem no `git status` e o `pnpm lint` falha neles. Apagar uma vez (não commitar):
`rm -f *.config.d.ts tests/helpers/*.d.ts`.

Para validar a correção como num clone novo, sem o cache incremental:
`rm -f node_modules/.tmp/tsconfig.node.tsbuildinfo && pnpm build && pnpm lint`. Nenhum `.d.ts`
novo deve aparecer no `git status`.

---

## SkipLink sem fundo ao receber o foco, com o teste unitário passando

**Data**: 2026-10-26

**Sintoma**: no site público e no painel, o primeiro Tab mostra "Pular para o conteúdo principal"
sem fundo, com o texto sobre o conteúdo da página. O teste do `SkipLink` passava.

**Causa raiz**: duas, uma escondendo a outra.

1. O componente usava `focus:bg-primary focus:text-secondary`. O tema do Tailwind v4
   (`@theme` em `index.css`) não define `primary` nem `secondary`. **Classe com cor inexistente
   não dá erro**: o Tailwind simplesmente não gera a regra, e o build e o lint passam.
2. O teste afirmava `toHaveClass('focus:bg-primary', ...)`. Ele conferia o **nome** da classe,
   não o efeito, e por isso protegia o defeito: qualquer correção o quebraria. O jsdom não aplica
   CSS, então um teste unitário não tem como ver a cor.

**Solução**: trocar para cores do tema (`focus:bg-purple-dark focus:text-white`) e conferir a
**cor pintada** no navegador real, no E2E (`toHaveCSS('background-color', ...)` com o link
focado, em `tests/panel/panel-shell.spec.ts`). Prova inversa: com as classes antigas de volta, os
dois testes E2E falham com `rgba(0, 0, 0, 0)`.

**Lição**: ao revisar um componente, procurar classes de cor que não estão no `@theme`
(`grep` por `bg-primary`, `text-secondary` e afins). Teste de classe CSS só vale para classes
que mudam comportamento (`sr-only`), não para cores.

---

## "does not provide an export named …" no `pnpm dev`, com o arquivo certo no disco

**Data**: 2026-10-25

**Sintoma**: a página do painel cai no `ErrorBoundary` ("Algo deu errado"), e o console diz que
`AuthLayout.tsx` não exporta `AuthLayout`. O arquivo exporta. O build de produção funciona.

**Causa raiz**: o arquivo foi regravado com o `pnpm dev` aberto e ficou vazio no disco por um
instante. O observador do Vite leu nesse instante e guardou a versão vazia: o módulo servido tinha
171 bytes, só o mapa de código (`sourcesContent: [""]`).

**Solução**: recarregar a página; se continuar, alterar a data do arquivo (`touch`) ou reiniciar o
`pnpm dev`. Para confirmar, baixar o módulo do servidor (`curl
http://localhost:5173/src/.../Arquivo.tsx`) e procurar o `export`.

---

## O teste acha dois botões "Entrar", e o leitor de tela só um

**Data**: 2026-10-25

**Sintoma**: no login, `getByRole('button', { name: 'Entrar' })` falha com "resolved to 2
elements", no Playwright e no Testing Library.

**Causa raiz**: o segundo "Entrar" é o botão de trocar de lado, na metade escondida da faixa, que
está dentro de um elemento `inert`. O navegador tira essa metade da árvore de acessibilidade
(conferido na árvore do Chrome via CDP), mas o seletor por papel do Playwright não consulta o
`inert`, e o jsdom não aplica CSS (os dois lados da faixa e a cópia do celular existem).

**Solução**: procurar o botão dentro do formulário (`form.getByRole(...)`) ou dentro da faixa
(`aside`). Não é defeito da página: quem usa leitor de tela só recebe os botões do lado visível.

---

## axe acusa contraste de 1.1 só no WebKit, em cores que não existem no layout

**Data**: 2026-10-25

**Sintoma**: o teste WCAG das páginas de login falha no WebKit e no Mobile Safari com contraste
de 1.1 e 1.2 (`#ffffff` sobre `#f3f3fe`, `#9694b0` sobre `#8684ae`). No Chromium passa.

**Causa raiz**: o axe rodou no meio da animação de entrada do cartão, com ele ainda
semitransparente. O WebKit carregou mais devagar e pegou esse momento.

**Solução**: esperar o fim das animações do próprio elemento antes de medir
(`element.getAnimations().map(a => a.finished)`), em vez de um tempo fixo. Vale para qualquer
medida de cor ou de posição de um elemento animado.

---

## Teste de Tab no Firefox lê o mesmo botão várias vezes

**Data**: 2026-10-25

**Sintoma**: apertando Tab 8 vezes, o Firefox devolve o último botão da página repetido.

**Causa raiz**: depois do último elemento focável, o Tab do Firefox sai da página para a interface
do navegador, e o `document.activeElement` continua apontando para o último elemento. O Chromium
volta ao `<body>`.

**Solução**: o teste aperta Tab só o número de vezes que a página tem de elementos e compara a
ordem. Foi esse teste que mostrou um defeito real: a faixa vinha antes do cartão no HTML, e o
primeiro Tab ia para "Trocar a senha" em vez do e-mail (corrigido; ver `DECISIONS.md`).

---

## "Tentar de novo" perde o foco no navegador, mas o teste de componente passa

**Data**: 2026-10-23

**Sintoma**: no navegador, depois de "Tentar de novo" pelo teclado, o foco ia para o `<body>` e lá
ficava quando a tentativa falhava. O teste de componente "keeps focus on the retry button when the
retry fails again" passava.

**Causa raiz**: no TanStack Query 5, uma consulta **sem dados** volta para `status: "pending"` ao
recomeçar (função `fetchState` do `@tanstack/query-core`). O componente testava `isPending` antes
de `isError` e mostrava o esqueleto no lugar do botão. No jsdom, o `fetch` simulado responde na
hora, e o React junta as atualizações sem nunca pintar o esqueleto: o teste nunca via o meio da
tentativa.

```
navegador:  clique → pending (esqueleto, botão some, foco no body) → erro (botão novo)
jsdom:      clique → erro                                            (botão nunca saiu)
```

**Solução**: `useRecoveryFocus` passou a conduzir a tentativa (`isRetrying`), e os componentes
testam `isRetrying || isError` antes de `isPending`. Os testes seguram a resposta com
`deferredResponse()` (`src/test/mockFetch.ts`) para olhar a tela durante a tentativa, e o E2E
atrasa a resposta em 800 ms. Conferido com a prova inversa: com a ordem antiga, os três testes
novos falham. Regra: quando o defeito depende de **quanto tempo** algo leva, o teste precisa
controlar esse tempo; um mock instantâneo esconde o meio do caminho. Ver `DECISIONS.md`, "Quadro
de Transparência ligado à API".

---

## O navegador mostra o código antigo depois de `pnpm build && pnpm preview`

**Data**: 2026-10-23

**Sintoma**: depois de mudar o código, a conferência no navegador deu o mesmo resultado de antes
da mudança.

**Causa raiz**: o `pnpm build` falhou (`ELIFECYCLE ... exit code 2`) porque o `tsc -b` também
compila os testes, e um teste ainda usava a assinatura antiga de um hook. O `vite preview`
continuou servindo o `dist/` da execução anterior, sem aviso nenhum na página.

**Solução**: confirmar a linha `✓ built in` antes de confiar no que o navegador mostra. Num
comando encadeado, usar `&&` entre o build e o preview, para o preview não subir depois de um
build que falhou.

---

## Teste de foco passa mesmo com a correção desligada

**Data**: 2026-10-23

**Sintoma**: com a linha que move o foco comentada em `useRecoveryFocus`, o teste do hook falhava,
mas os testes de componente ("moves focus to the totals after a retry that works") continuavam
passando.

**Causa raiz**: a asserção era `expect(document.activeElement).toContainElement(totalLabel)`. Sem
a correção, o botão sai do DOM e o foco cai no `<body>`, e o `<body>` contém a página inteira,
inclusive os cartões. O teste passava com e sem a correção.

```
foco perdido → document.activeElement = <body> → <body> contém os cartões → ✅ (falso positivo)
```

**Solução**: exigir antes que o elemento focado **não** seja o `<body>`, e só depois que ele
contenha o conteúdo. No E2E, o mesmo cuidado vem de `page.locator(':focus')`, que nunca casa com o
`<body>`. Regra: todo teste de uma correção é conferido desligando a correção. Se ele continua
passando, não está testando nada.

---

## `tsc -b` falha com TS6307 depois de o `playwright.config.ts` importar um helper

**Data**: 2026-10-23

**Sintoma**: o `webServer` do Playwright não sobe ("Process from config.webServer was not able to
start. Exit code: 2"). Rodando `pnpm build` sozinho: `TS6307: File
'tests/helpers/publicBoardApi.ts' is not listed within the file list of project
'tsconfig.node.json'`.

**Causa raiz**: o `tsconfig.node.json` é um projeto _composite_ (referenciado pelo `tsc -b`), e
projeto composite só aceita arquivos que estejam no próprio `include`. O `playwright.config.ts`
passou a importar o endereço fixo da API do E2E de um helper fora dessa lista. O sintoma aparece no
Playwright, mas o erro é do build.

**Solução**: o helper entrou no `include` do `tsconfig.node.json`. O build passa a gerar
`tests/helpers/publicBoardApi.d.ts` ao lado do arquivo, como já fazia com os `*.config.d.ts`; a
regra `tests/helpers/*.d.ts` foi para o `.gitignore`. Ver `DECISIONS.md`, "Quadro de Transparência
ligado à API".

---

## E2E do quadro falha só às vezes, só no Mobile Safari, e passa sozinho

**Data**: 2026-10-23

**Sintoma**: "should have screen-reader separators in interaction items" falha numa rodada com os
cinco projetos, só no Mobile Safari, e passa 3 de 3 rodado sozinho.

**Causa raiz**: o `beforeEach` esperava pelo primeiro `ul > li` da seção, mas **o esqueleto de
carregamento também é um `ul > li`**. Num navegador lento, o teste seguia com o esqueleto na tela.
Os outros testes usam `expect(...)` com nova tentativa automática e se recuperavam; este usava
`locator.count()`, que lê uma vez só e encontrava zero.

```
beforeEach espera "ul > li"
   ├─ rápido: dados já chegaram  → li real      → count() = 12 ✅
   └─ lento:  ainda carregando   → li esqueleto → count() = 0  ❌
```

**Solução**: esperar por um elemento que só as linhas reais têm (`ul > li time`) e trocar o
`count()` por `toHaveCount`, que tenta de novo. Regra: com esqueleto na tela, **esperar por algo que
só o estado final tem**, e evitar `count()` solto em E2E.

---

## Uma decisão some do `DECISIONS.md` depois de um merge, sem nenhum teste falhar

**Data**: 2026-10-23

**Sintoma**: a entrada "Auditoria: 5 avisos `high` novos fechados", do PR #57, não estava no
`DECISIONS.md` da `main`, embora o `TROUBLESHOOTING.md` do mesmo PR estivesse.

**Causa raiz**: o PR #56 e o PR #57 escreveram, cada um, uma entrada nova **no topo** do arquivo.
No merge `60d3e90` (`main` → `chore/api-client`), o git marcou conflito nesse trecho, e a
resolução manteve só um dos lados. Documentação não tem teste, então nada acusou.

**Solução**: a entrada foi restaurada com o texto exato do commit do #57 (`git show
dafb656:docs/DECISIONS.md`). Para os próximos conflitos neste arquivo: quando os dois lados
**acrescentam** uma entrada no mesmo lugar, a resolução certa é quase sempre manter as duas, uma
abaixo da outra. Antes de concluir o merge, conferir com `git diff <base>..HEAD -- docs/` que
nenhuma seção sumiu.

---

## E2E inteiro falha com "Executable doesn't exist" depois de `pnpm update`

**Data**: 2026-10-22

**Sintoma**: todos os 374 testes do Playwright falham localmente, no mesmo ponto:
`browserType.launch: Executable doesn't exist at ~/.cache/ms-playwright/chromium_headless_shell-1248/...`.

**Causa raiz**: o `pnpm update` subiu o `@playwright/test` (1.63 → 1.64) dentro da faixa do
`package.json`. Cada versão do Playwright exige o próprio binário do navegador, e o da versão nova
não estava baixado. Não é falha de código, e não acontece no CI, que roda
`playwright install --with-deps` a cada execução.

**Solução**: `pnpm exec playwright install chromium` (ou sem argumento, para os três navegadores).

---

## VS Code acusa "Arquivo `@types/node/index.d.ts` não encontrado" depois de `pnpm update`

**Data**: 2026-10-22

**Sintoma**: o editor marca erro no `tsconfig.test.json`: arquivo
`node_modules/.pnpm/@types+node@22.20.3/node_modules/@types/node/index.d.ts` não encontrado,
"ponto de entrada da biblioteca de tipos 'node' especificado em compilerOptions". No terminal,
`pnpm run type-check` passa sem erros.

**Causa raiz**: o pnpm guarda cada pacote numa pasta com a versão no nome. O `pnpm update` levou o
`@types/node` de 22.20.3 a 22.20.5, e a pasta antiga deixou de existir. O servidor de TypeScript do
VS Code continuou com o caminho antigo em memória. O projeto está correto; só o editor está
desatualizado.

```
antes   node_modules/.pnpm/@types+node@22.20.3/...   ← caminho guardado pelo editor
depois  node_modules/.pnpm/@types+node@22.20.5/...   ← único que existe
```

**Solução**: `Ctrl+Shift+P` → **TypeScript: Restart TS Server**. Se persistir, **Developer: Reload
Window**. Vale para qualquer atualização que mude a versão de um pacote de tipos. Antes de mexer no
`tsconfig`, confirmar com `pnpm run type-check`: se o terminal passa, o problema é do editor.

---

## Axe passa a acusar `label-content-name-mismatch` sem mudança no código

**Data**: 2026-10-22

**Sintoma**: `tests/seo/accessibility.spec.ts`, "should pass WCAG 2.1 Level AA compliance", falha
com `label-content-name-mismatch` em dois links de WhatsApp ("Text inside the element is not
included in the accessible name"), depois de uma atualização de dependências.

**Causa raiz**: o `@axe-core/playwright` 4.14 passou a aplicar a regra do critério WCAG 2.5.3
(Rótulo no nome). Os links tinham um `aria-label` que **substituía** o texto visível:

```
na tela: "Fale com a gente"           aria-label: "Enviar mensagem pelo WhatsApp para …"
na tela: "Compartilhar Experiência"   aria-label: "Compartilhar sua experiência no WhatsApp …"
```

Quem usa controle por voz fala o que vê ("clicar Fale com a gente"), e o comando não acha o link.

**Solução**: o `aria-label` começa pelo texto visível e só depois acrescenta o contexto:
"Fale com a gente pelo WhatsApp: … (abre em nova aba)" (`footerContent.ts`) e "Compartilhar
Experiência pelo WhatsApp (abre em nova aba)" (`problemContent.ts`). Regra para os próximos
`aria-label`: **conter o texto visível, de preferência no começo**.

---

## Seções de artigo com numeração incorreta em `InformationalStepCard`

**Data**: 2026-06-24 (sintoma 1) / 2026-06-24 (sintoma 2)

**Sintoma 1**: Em artigos com mais de uma seção H2, as seções informacionais exibiam prefixo numérico no heading começando do 2 — "2. Cronograma de consultas", "3. O que é avaliado".

**Sintoma 2** (descoberto ao testar a categoria Vacinação): a caixa de ícone à esquerda da `InformationalStepCard` exibia o número "2" quando nenhum ícone era definido no heading — visualmente confuso e acessibilidade incorreta (o `<span>` não tinha `aria-hidden`).

**Causa raiz**: `GuideArticleLayout` tem dois subcomponentes de renderização de seção:

- `ProceduralStepSection`: renderizado quando o grupo tem `action-step`. Não exibia número.
- `InformationalStepCard`: renderizado quando o grupo não tem `action-step`. (1) Exibia `{stepNumber}. {heading}` no `<h2>`. (2) Exibia `{stepNumber}` na caixa de ícone como fallback quando nenhum ícone estava definido.

Como a primeira seção é sempre `ProceduralStepSection`, a segunda seção informacional aparecia numerada a partir de 2 — nos dois pontos.

**Soluções**:

1. Remover `{stepNumber}.` do `<h2>` em `InformationalStepCard`.
2. Substituir `{Icon ? <Icon /> : <span>{stepNumber}</span>}` por `{Icon && <Icon />}` — a caixa de ícone só é renderizada quando um ícone for explicitamente definido no heading.

O `stepNumber` permanece exclusivamente para o `id` do heading (`step-N-heading`), usado pelo `aria-labelledby` da seção.

Ver [DECISIONS.md](DECISIONS.md#2026-06-24--headings-de-seção-sem-prefixo-numérico-em-informationalstepcard) para o raciocínio completo.

---

## `tsc --noEmit` passa mas o erro real existe — cache do build composto

**Data**: 2026-05-25

**Sintoma**:

`tsc --noEmit` retorna saída vazia (zero erros), mas o código tem um `TS2304: Cannot find name 'GUIDE_ROUTES'` real. O import estava faltando em `guideHighlightContent.ts`, mas nenhum alerta aparecia.

**Causa raiz**:

`tsc --noEmit` sem flag `-p` usa o `tsconfig.json` raiz, que declara apenas `references` para os projetos compostos. Neste modo, o TypeScript reutiliza o cache de build anterior (`.tsbuildinfo`) em vez de recompilar os arquivos. Se o arquivo foi editado após o último build bem-sucedido mas o cache não foi invalidado corretamente, o erro fica mascarado.

`tsc -p tsconfig.app.json --noEmit` compila diretamente, sem cache, e expõe o erro real.

**Solução**:

```bash
# NÃO usar para validação — pode usar cache stale:
npx tsc --noEmit

# USAR para validação confiável:
npx tsc -p tsconfig.app.json --noEmit
```

**Regra**: sempre usar `tsc -p tsconfig.app.json --noEmit` para verificar erros de tipo no código da aplicação. O `tsc --noEmit` simples é adequado apenas para validar referências entre projetos compostos, não para checar erros de compilação do código-fonte.

---

## TS6310: Referenced project may not disable emit

**Data**: 2026-05-25
**Commit de resolução**: `c645458`

**Sintoma**:

```
tsconfig.test.json(10,18): error TS6310:
Referenced project '.../tsconfig.app.json' may not disable emit.
```

O erro aparece ao rodar `tsc -b --noEmit`. Os testes continuam passando — o problema é exclusivo do modo de build composto.

**Causa raiz**:

O `tsconfig.test.json` declarava uma `reference` para `tsconfig.app.json`:

```json
"references": [{ "path": "./tsconfig.app.json" }]
```

O `tsconfig.app.json` tem `composite: true` + `allowImportingTsExtensions: true` + `emitDeclarationOnly: true`. A combinação `allowImportingTsExtensions: true` com `emitDeclarationOnly: true` faz o TypeScript tratar esse projeto como "sem emit real" para fins de referência composta — o que dispara o `TS6310`.

**Solução**:

Remover `references` do `tsconfig.test.json` e substituir o `include` granular por uma cobertura ampla:

```json
"include": ["src", "tests"]
```

O `tsconfig.test.json` já usa `extends: ./tsconfig.app.json`, então herda todas as `compilerOptions`. O `references` era redundante e causava o conflito. Ver [DECISIONS.md](DECISIONS.md#2026-05-25--tsconfigtestjson-sem-project-references) para o raciocínio completo.

---

## Classe `bg-gradient-to-br` não aplica gradiente

**Data**: 2026-05-23
**Commit de resolução**: `df972fa`

**Sintoma**: A classe `bg-gradient-to-br` não gera nenhum gradiente visual. O elemento fica com fundo sólido ou transparente.

**Causa raiz**:

O projeto usa **Tailwind CSS v4**, que mudou a nomenclatura das classes de gradiente. A classe `bg-gradient-to-*` é sintaxe do Tailwind v3 e não existe na v4.

**Solução**:

| v3                  | v4                |
| ------------------- | ----------------- |
| `bg-gradient-to-br` | `bg-linear-to-br` |
| `bg-gradient-to-t`  | `bg-linear-to-t`  |
| `bg-gradient-to-r`  | `bg-linear-to-r`  |

**Atenção**: snippets de IA, documentação desatualizada e exemplos da internet costumam usar a sintaxe v3. Ao copiar qualquer classe de gradiente, verificar se usa `bg-linear-to-*`.

---

## Testes de scroll assíncronos falham intermitentemente em jsdom

**Data**: 2026-05-23
**Commit de resolução**: `84f90b1`

**Sintoma**: Testes que verificam comportamento de scroll (`useScrollToTop`, `HomePage — scroll to anchor on mount`) passam às vezes e falham em outras execuções. Os testes usavam `await new Promise(r => setTimeout(r, 50))` para esperar o scroll acontecer.

**Causa raiz**:

O `useScrollToTop` e a lógica de scroll para anchor usam `requestAnimationFrame` internamente. O jsdom não implementa `requestAnimationFrame` de forma assíncrona real — o callback nunca é executado a menos que seja explicitamente stubado.

A solução de `setTimeout(r, 50)` era frágil: dependia de timing, o que gera flakiness em ambientes com carga variável.

**Solução**:

Stubar `requestAnimationFrame` para executar o callback de forma síncrona no `beforeEach` do suite:

```ts
vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
  cb(0)
  return 0
})
```

Com isso, os testes se tornam síncronos — sem `async/await`, sem `setTimeout`. Mais rápidos e determinísticos.

Lembrar de chamar `vi.unstubAllGlobals()` no `afterEach` para não vazar o stub entre testes.

---

## TypeScript não encontra arquivos de teste ao usar `tsc -b`

**Data**: 2026-05-22
**Commit de resolução**: `c9d4df0`

**Sintoma**: `tsc -b` (build composto) reporta erros de tipo em arquivos dentro de `tests/` — tipos do Playwright não reconhecidos, imports não resolvidos.

**Causa raiz**:

O `tsconfig.app.json` exclui explicitamente os arquivos de teste com `"exclude": ["**/*.test.ts", ...]`. Ao rodar `tsc -b`, os arquivos `tests/*.spec.ts` ficavam sem um `tsconfig` que os cobrisse.

**Solução**:

O `tsconfig.node.json` (que cobre arquivos de configuração como `playwright.config.ts`) foi expandido para também incluir `tests/**`. Os arquivos de spec do Playwright recebem os tipos corretos de `@playwright/test`.

---

## `Accessibility.tsx` violava o Single Responsibility Principle

**Data**: 2026-05-23
**Commit de resolução**: `bdba22e`

**Sintoma**: Não era um erro — era um code smell. O arquivo `Accessibility.tsx` continha quatro componentes distintos (`SkipLink`, `MainContent`, `ScreenReaderOnly`, `AccessibleLink`) num único arquivo de ~150 linhas.

**Causa raiz**:

Agrupamento por "tema" (acessibilidade) em vez de por responsabilidade. Cada componente tem um propósito, ciclo de vida e casos de uso completamente independentes.

**Solução**:

Separação em arquivos individuais:

```
shared/components/ui/
├── SkipLink.tsx
├── MainContent.tsx
├── ScreenReaderOnly.tsx
├── AccessibleLink.tsx
└── index.ts  ← re-exporta todos (API pública não mudou)
```

O `index.ts` manteve os mesmos exports — nenhum import externo precisou ser alterado.

---

## `<h3>` oculto com `aria-hidden` na seção FAQ

**Data**: 2026-05-23
**Commit de resolução**: `ef65ce6`

**Sintoma**: Título da seção FAQ não aparecia para leitores de tela. A hierarquia de headings tinha um gap (h2 → h4 sem h3).

**Causa raiz**:

O componente `FaqSection` usava um `<h3>` com `aria-hidden="true"` para o título visual da seção. A intenção provavelmente era decorativa, mas o resultado foi:

1. Leitores de tela não anunciavam o título da seção
2. A hierarquia de headings ficava `h2 → h4`, pulando um nível

**Solução**:

Substituir o `<h3 aria-hidden>` por `<h2>` visível e semântico. O título da seção é conteúdo real, não decoração.

---

## Links nativos `<a>` em vez de `<Link>` do React Router

**Data**: 2026-05-23
**Commit de resolução**: `b7fb4ab`

**Sintoma**: Navegação entre páginas causava reload completo da aplicação em vez de navegação client-side.

**Causa raiz**:

O `Header` e o `LegalPageLayout` usavam `<a href="...">` nativo ao invés do componente `<Link>` do React Router DOM. Tags `<a>` nativas fazem requisição HTTP completa — o React Router não intercepta.

**Solução**:

Substituir `<a href="...">` por `<Link to="...">` (React Router DOM) em todos os componentes de navegação interna. Links externos (fora da aplicação) continuam usando `<a>`.

**Regra**: `<Link>` para rotas internas, `<a>` para URLs externas.

---

## `GuideArticlePage` renderizava artigo com categoria errada

**Data**: 2026-05-28

**Sintoma**: Visitar `/como-conseguir-pelo-sus/consulta/como-solicitar-exames-pelo-sus` (categoria incorreta para o artigo) renderizava a página sem redirecionar. O breadcrumb mostrava "Consulta" e a canonical URL tinha o slug errado, gerando conteúdo duplicado para o Google.

**Causa raiz**:

`getArticleBySlug` busca em todos os artigos independentemente do `categorySlug` da URL. A validação anterior verificava apenas `!article || !category`, não a relação entre os dois:

```ts
// antes
if (!article || !category) {
  return <Navigate to={GUIDE_ROUTES.root} replace />
}
```

Um artigo de exame existia, uma categoria "consulta" existia — a condição passava. O artigo era renderizado sob a categoria errada.

**Solução**:

Adicionar a verificação de propriedade do artigo:

```ts
if (!article || !category || article.categorySlug !== category.slug) {
  return <Navigate to={GUIDE_ROUTES.root} replace />
}
```

**Regra**: em qualquer lookup que envolva dois parâmetros de URL interdependentes (`categorySlug` + `articleSlug`), validar não apenas a existência de cada entidade, mas a relação entre elas.

---

## `GuideCategoryLayout.test.tsx` falhava após adicionar constante ao barrel

**Data**: 2026-05-28

**Sintoma**:

```
Error: [vitest] No "GUIDE_CATEGORY_HEADING_ID" export is defined on the "../../data" mock.
Did you forget to return it from "vi.mock"?
```

Todos os 8 testes do `GuideCategoryLayout.test.tsx` falharam após `GUIDE_CATEGORY_HEADING_ID` ser adicionado a `guideContent.ts`.

**Causa raiz**:

O teste mocava `../../data` com `vi.mock('../../data', async () => { const actual = await vi.importActual(...); return { ...actual, getArticlesByCategory: vi.fn() } })`. O `...actual` deveria incluir a nova constante — mas o barrel `data/index.ts` não re-exportava `GUIDE_CATEGORY_HEADING_ID`. O Vitest tentava acessar a exportação via o módulo mockado e não a encontrava.

A causa real não era o mock em si, mas a constante não estar no barrel.

**Solução**:

Adicionar a constante ao barrel `features/guide/data/index.ts`:

```ts
export {
  GUIDE_HEADING_ID,
  GUIDE_CATEGORIES_HEADING_ID,
  GUIDE_CATEGORIES_SECTION_ID,
  GUIDE_CATEGORY_HEADING_ID,  // ← adicionado
  GUIDE_ARTICLE_HEADING_ID,   // ← adicionado
  ...
} from './guideContent'
```

**Regra**: toda constante, tipo ou função adicionada a um arquivo dentro de `features/guide/data/` deve ser re-exportada pelo barrel `data/index.ts` antes de ser importada por qualquer componente via `'../data'`.

---

## `TS7053: StepGroup.icon` tipado como `string` em vez de `ArticleStepIconName`

**Data**: 2026-06-14

**Sintoma**:

```
src/features/guide/components/GuideArticleLayout.tsx(311,28): error TS7053:
Element implicitly has an 'any' type because expression of type 'string'
can't be used to index type 'Record<ArticleStepIconName, IconComponent>'.
```

**Causa raiz**:

Quando `ArticleStepIconName` foi movido de `components/guideIconMap.ts` para `data/guideArticles.ts`, a interface interna `StepGroup` em `GuideArticleLayout.tsx` não foi atualizada. O campo `icon?: string` ainda usava o tipo primitivo, o que impedia o uso de `step.icon` como chave de `ARTICLE_STEP_ICON_MAP` (que aceita apenas `ArticleStepIconName`).

**Solução**:

1. Importar `ArticleStepIconName` de `'../data'` em `GuideArticleLayout.tsx`
2. Atualizar `StepGroup.icon` de `string` para `ArticleStepIconName`

```ts
// antes
interface StepGroup {
  icon?: string
}

// depois
interface StepGroup {
  icon?: ArticleStepIconName
}
```

**Regra**: ao mover um tipo de uma camada para outra, buscar por todas as interfaces internas que usavam o tipo primitivo correspondente (`string`, `number`) como substituto informal. Esses são os pontos que o compilador não detecta automaticamente durante a refatoração.

---

## Função `slugify` duplicada com implementações divergentes

**Data**: 2026-05-25
**Commit de resolução**: `b100748`

**Sintoma**: A função `slugify` existia em dois arquivos com lógicas levemente diferentes, gerando resultados inconsistentes dependendo de qual era chamada. Um commit anterior (`09c10fb`) afirmava ter extraído a função mas não criou o arquivo utilitário.

**Causa raiz**:

- `BreadcrumbSchema.tsx`: usava `[̀-ͯ]` (range Unicode manual) para remover diacríticos
- `structuredData.ts`: usava `\p{Diacritic}/gu` (Unicode property escapes)

As duas abordagens funcionam para Latin, mas a segunda é mais robusta para outros scripts. Além disso, o `BreadcrumbSchema.tsx` fazia `toLowerCase()` antes do `normalize('NFD')` — a ordem correta é normalizar primeiro, depois converter para minúsculas.

**Solução**:

Criado `src/shared/utils/slugify.ts` com implementação unificada (baseada na versão mais robusta) e 8 testes cobrindo diacríticos, espaços, caracteres especiais, números e strings vazias. As duas implementações inline foram removidas.

Ver [DECISIONS.md](DECISIONS.md#2026-05-23--slugify-como-utilitário-compartilhado) para o raciocínio da implementação escolhida.

---

## `StepRightColumn` filtrava blocos já filtrados — branch de código morto com erro de tipo

**Data**: 2026-06-22

**Sintoma**: Nenhum erro visível em runtime. Identificado em revisão: `StepRightColumn` recebia `blocks: ArticleBlock[]` e fazia `block.type === 'callout'` internamente, com um `else return null`. O branch `null` nunca era atingido porque o caller passava apenas callouts.

**Causa raiz**:

Após refatorações anteriores, `InformationalStepCard` já filtrava `rightBlocks` antes de passar para `StepRightColumn`:

```tsx
// caller já filtrava:
const rightBlocks = step.blocks.filter(b => b.type === 'callout')

// mas StepRightColumn filtrava de novo:
const StepRightColumn = ({ blocks }: { blocks: ArticleBlock[] }) => (
  blocks.map(block => block.type === 'callout'
    ? <Callout key={...} block={block} />
    : null  // nunca atingido
  )
)
```

Além do código morto, o tipo `ArticleBlock[]` estava errado para o prop — `Callout` espera `Extract<ArticleBlock, { type: 'callout' }>`, não `ArticleBlock`.

**Solução**:

1. Definir `type CalloutBlock = Extract<ArticleBlock, { type: 'callout' }>` no escopo do módulo
2. Retipar o prop de `StepRightColumn` para `{ blocks: CalloutBlock[] }`
3. Retirar o check interno — o componente itera e renderiza diretamente
4. Usar type predicate no caller: `step.blocks.filter((b): b is CalloutBlock => b.type === 'callout')`

**Regra**: quando um componente recebe dados já filtrados por tipo, o prop deve refletir o tipo estreitado — não o tipo base. O type predicate no caller é o mecanismo correto para satisfazer o TypeScript sem assertion.

---

## `ActionStepBlock` exportado do módulo mas não adicionado ao barrel

**Data**: 2026-06-22

**Sintoma**: `tsc -p tsconfig.app.json --noEmit` reportou:

```
error TS2305: Module '"../data"' has no exported member 'ActionStepBlock'.
```

Três arquivos afetados: `GuideActionStepCard.tsx`, `GuideActionStepList.tsx`, `GuideArticleLayout.tsx`. O comando `tsc --noEmit` (sem `-p`) não reportou nenhum erro — o cache stale mascarou o problema.

**Causa raiz**:

`ActionStepBlock` foi adicionado como export em `data/guideArticles.ts`:

```ts
export type ActionStepBlock = Extract<ArticleBlock, { type: 'action-step' }>
```

Mas não foi adicionado ao barrel `data/index.ts`. Os componentes importam de `'../data'` (o barrel), não diretamente de `'../data/guideArticles'`.

**Solução**:

Adicionar ao `data/index.ts`:

```ts
export type {
  GuideArticle,
  ArticleBlock,
  ActionStepBlock, // ← adicionado
  ArticleStepIconName,
} from './guideArticles'
```

**Conexão com TROUBLESHOOTING existente**: este é outro caso do problema documentado em ["`tsc --noEmit` passa mas o erro real existe"](#tsc---noemit-passa-mas-o-erro-real-existe--cache-do-build-composto). Usar `tsc -p tsconfig.app.json --noEmit` é obrigatório para validação confiável.

**Regra (reforço)**: toda exportação nova em qualquer arquivo de `features/guide/data/` deve ser adicionada ao barrel `data/index.ts` imediatamente. A ausência não gera erro no arquivo fonte — só no consumidor.

---

## Cor `blue` duplicada em 17 categorias — union type com 16 cores

**Data**: 2026-06-23

**Sintoma**: Sem erro de compilação. Identificado em auditoria de código: `transporte-sanitario` e `como-funciona-o-sus` compartilhavam `color: 'blue'`, tornando-as visualmente idênticas na grade de categorias.

**Causa raiz**: a union `GuideCategory['color']` foi criada com 16 valores para 16 categorias, mas o projeto cresceu para 17 categorias sem a union ser atualizada. O TypeScript não detectou o problema porque `'blue'` é um valor válido — apenas duas categorias o usavam.

**Solução**:

1. Adicionado `'slate'` à union de cores em `guideCategories.ts`
2. Adicionado tema `slate` ao `CATEGORY_THEME` em `guideCategoryTheme.ts` (7 campos obrigatórios)
3. Atribuído `color: 'slate'` à categoria `como-funciona-o-sus`
4. Adicionado teste `'all category colors are unique'` em `guideUtils.test.ts` para prevenção futura

**Regra**: ao adicionar uma nova categoria, verificar se a cor não está em uso por outra categoria. O teste de unicidade de cores detecta a duplicação automaticamente no pre-push.

---

## Testes E2E em `guide-page.spec.ts` com 5 assertivas erradas desde a criação

**Data**: 2026-06-23

**Sintoma**: Os seguintes testes falhavam em runtime mas não haviam sido executados desde a criação do arquivo:

1. `h1.toContainText('Como conseguir pelo SUS')` — o `<h1>` contém `'Você tem direito à'`
2. `getByText('Escolha um tema para começar')` — o texto real é `'Encontre o serviço que você precisa'`
3. `toHaveTitle(/Guia do SUS.*Faladoria/)` — o título real é `'Como conseguir pelo SUS | Faladoria'`
4. `collectionPage.name === 'Guia do SUS'` — o valor real é `'Como conseguir pelo SUS'`
5. `ariaLabel.toContain('Guia do SUS')` — o label real usa `GUIDE_CONTENT.seo.title = 'Como conseguir pelo SUS'`

**Causa raiz**: os testes foram escritos com valores assumidos em vez de valores lidos do código. `GUIDE_CONTENT.hero.headline.base + highlight` gera o texto do `<h1>` — diferente do `seo.title`. O título do documento e os structured data usam `seo.title`, não `hero.headline`.

**Solução**: ler `GUIDE_CONTENT` nos dados reais e corrigir todos os 5 valores. Adicionada constante `const GUIDE_URL = '/como-conseguir-pelo-sus'` para eliminar literais duplicados nos testes.

**Regra**: antes de escrever assertivas de texto em testes E2E, localizar a fonte do dado no código — não assumir que o texto visível é igual ao título SEO ou à constante de rota.

---

## `guide-article-page.spec.ts` CRÍTICO: redirect apontando para CATEGORY_URL em vez de GUIDE_URL

**Data**: 2026-06-23

**Sintoma**: O teste `'should redirect to guide root for unknown article slug'` usava `page.waitForURL(CATEGORY_URL)` e falharia por timeout em execução real.

**Causa raiz**: `GuideArticlePage.tsx` (linha 40-41) redireciona **sempre** para `GUIDE_ROUTES.root` quando o artigo não é encontrado — nunca para a categoria. O teste assumia que o redirect ia para a categoria, mas o código vai para a raiz do Guide.

```tsx
// GuideArticlePage.tsx — comportamento real
if (!article || !category || article.categorySlug !== category.slug) {
  return <Navigate to={GUIDE_ROUTES.root} replace />
}
```

**Solução**: corrigir o teste para `page.waitForURL(GUIDE_URL)` e o `<h1>` esperado para `'Você tem direito à'` (texto da página raiz do Guide). Renomear o teste para `'should redirect to guide root for unknown article slug'`.

---

## `playwright/prefer-web-first-assertions` quebrando assertiva de meta description

**Data**: 2026-06-23

**Sintoma**: `npx eslint --fix` converteu `getAttribute('content')` para `toHaveAttribute('content')`, mas quebrou o código:

```ts
// depois do --fix (quebrado):
const description = page.locator('meta[name="description"]')
await expect(description).toHaveAttribute('content') // sem valor para comparar
expect(description!.length).toBeGreaterThan(10) // description agora é Locator, não string
```

**Causa raiz**: o código original usava `getAttribute` para obter o valor da string e depois verificar seu comprimento. O auto-fix do ESLint substituiu por `toHaveAttribute`, mas não adaptou a lógica que usava o valor retornado.

**Solução**: reescrever a assertiva usando apenas a API web-first do Playwright:

```ts
await expect(page.locator('meta[name="description"]')).toHaveAttribute(
  'content',
  /pré-natal|SUS|gravidez/
)
```

**Regra**: ao aceitar um auto-fix do ESLint que converte `getAttribute` para `toHaveAttribute`, verificar se o código subsequente usava o valor de retorno do `getAttribute`. Se sim, reescrever a assertiva inteira usando `toHaveAttribute` com matcher, em vez de adaptar o código parcialmente.

---

## Teste `renders correctly when detail is omitted` falhando por `<p>` do `GuideArticleFooter`

**Data**: 2026-06-23

**Sintoma**:

```
AssertionError: expected 11 to equal 0
```

O teste verificava `container.querySelectorAll('p').length === 0` após renderizar um `GuideArticleLayout` com apenas um `action-step` sem `detail`.

**Causa raiz**: `GuideArticleLayout` renderiza `GuideArticleFooter` no mesmo tree. O `GuideArticleFooter` contém múltiplos elementos `<p>` (links de rodapé, texto informativo). O count de `<p>` verificava o componente inteiro, não apenas a área do step.

**Solução**: remover a assertiva `querySelectorAll('p').length === 0` — ela não verificava o comportamento pretendido (ausência do bloco de detalhe). Manter apenas a assertiva semântica relevante: verificar que o `<h3>` do action step é renderizado corretamente, o que prova que o componente funciona sem `detail`.

```ts
// assertiva removida (falsa):
expect(container.querySelectorAll('p').length).toBe(0)

// assertiva mantida (real):
expect(
  screen.getByRole('heading', { level: 3, name: 'Vá à UBS' })
).toBeInTheDocument()
```

**Regra**: nunca usar `querySelectorAll` para verificar ausência de um elemento quando o componente renderizado inclui outros componentes que também podem ter esse elemento. Usar seletores mais específicos ou assertivas baseadas em papel (`getByRole`) que refletem o comportamento pretendido.

---

## Imagens com `alt=""` têm role ARIA `"presentation"`, não `"img"`, em testes

**Data**: 2026-06-24

**Sintoma**: `screen.getByRole('img', { hidden: true })` lança `TestingLibraryElementError: Unable to find an accessible element with the role "img"` mesmo quando a imagem está visível no DOM.

**Causa raiz**:

Imagens com `alt=""` recebem role ARIA implícito `"presentation"` (ou `"none"`), não `"img"`. Esse comportamento é especificado pelo WAI-ARIA: `alt` vazio sinaliza que a imagem é decorativa, e o browser a expõe como elemento de apresentação. O `aria-hidden="true"` adicional não é a causa — a causa é o role implícito ser diferente de `"img"`.

**Solução**:

Para imagens decorativas (`alt=""`), usar `container.querySelector('img')` em vez de `getByRole`:

```ts
// NÃO funciona para imagens com alt="":
const img = screen.getByRole('img', { hidden: true }) // TestingLibraryElementError

// CORRETO para imagens decorativas:
const { container } = render(<Component />)
const img = container.querySelector('img')
expect(img).toBeInTheDocument()
expect(img).toHaveAttribute('src', '/expected.webp')
```

**Regra**: `getByRole('img')` consulta elementos expostos com role `img` na árvore de acessibilidade. Imagens decorativas (`alt=""`) são expostas como `presentation`, não como `img` — portanto não são encontradas por `getByRole`. Para esses casos, usar `container.querySelector('img')`.

---

## Callout com `<h3>` quebrava hierarquia de headings no preamble

**Data**: 2026-06-24

**Sintoma**: Auditoria de acessibilidade identificou hierarquia H1 → H3 → H2 no artigo de crise de saúde mental. O artigo usava um callout de emergency logo no início (antes do primeiro H2), e o título do callout era renderizado como `<h3>`.

**Causa raiz**: `GuideArticleCallouts.tsx` usava `<h3>` para títulos de callout em todas as variantes. No layout de artigo, blocos que aparecem antes do primeiro H2 são renderizados como **preamble** — fora de qualquer `<section>` com heading H2. Um callout no preamble com `<h3>` criava a sequência H1 (título do artigo) → H3 (título do callout) → H2 (primeira seção), violando WCAG 1.3.1 (Info and Relationships) e prejudicando navegação por leitores de tela.

**Por que não era óbvio**: O `<h3>` era semanticamente correto em callouts dentro de seções (H2 → H3 é válido). O problema era contextual: o mesmo componente renderizava corretamente dentro de uma seção e incorretamente no preamble, sem nenhum erro em build ou lint.

**Solução**: Substituir `<h3>` por `<p className='text-sm font-semibold'>` em todos os componentes de callout (`SimpleCallout`, `EmergencyCallout`, `ChecklistCallout`). Títulos de callout são rótulos visuais de contexto — não estrutura de documento — e não devem ser headings. O `role='note'` com `aria-label` já provê o contexto semântico necessário para leitores de tela.

**Teste atualizado**: `GuideArticleLayout.test.tsx` tinha um teste que assertava `<h3>` como correto — renomeado e invertido para verificar que o título é um `<p>` e que nenhum heading com aquele nome existe no documento.

**Regra geral**: Componentes de callout ou badge que aparecem em posição variável no documento (preamble, dentro de seção, dentro de lista) não devem usar heading elements — o nível correto é imprevisível em compile time.

---

## ffmpeg in-place falha silenciosamente em assets com permissão somente-leitura

**Data**: 2026-06-24

**Sintoma**: Após `ffmpeg -i input.webp [opções] input.webp.tmp && mv input.webp.tmp input.webp`, o arquivo de destino manteve o tamanho original — sem mensagem de erro visível.

**Causa raiz**:

`mv` entre filesystems diferentes (e.g., `/tmp` numa partição separada e `src/assets/` no disco do projeto) não é um simples `rename(2)` — vira copy + unlink. Nesse caso, o shell cria um novo inode no destino; se o diretório de destino tiver restrições ou o arquivo original tiver sido rastreado pelo git com permissões `644` que o processo não consegue substituir atomicamente, o `mv` falha. A falha era silenciosa porque o `&&` foi satisfeito pelo `ffmpeg`, e o código de saída do `mv` não foi verificado.

**Importante**: `mv` e `cp` têm requisitos de permissão distintos: `mv` numa mesma partição precisa de escrita no _diretório_; `cp` sobrescrevendo um arquivo existente precisa de escrita no _arquivo_. Este workaround funciona porque os assets em `src/assets/guide/` têm `644` com o usuário como dono (escrita no arquivo disponível) e o diretório tem `755`.

**Solução**:

Para este projeto, comprimir para um diretório temporário e usar `cp` para sobrescrever o arquivo de destino:

```bash
# Comprimir para diretório temporário:
ffmpeg -i input.webp -c:v libwebp -quality 80 -compression_level 6 /tmp/out.webp

# Sobrescrever o asset — funciona porque o usuário tem escrita no arquivo 644:
cp /tmp/out.webp src/assets/guide/category/input.webp
```

**Nota sobre a escolha de `cp`**: neste fluxo específico, `cp` é mais seguro porque: (1) o arquivo temporário em `/tmp` pode estar numa partição diferente (tornando `mv` uma operação cross-filesystem sujeita a falhas silenciosas); (2) `cp` preserva o inode original, o que evita que ferramentas que rastreiam inodes (como algumas implementações de `inotify`) percam o arquivo. Em outros contextos, `mv` dentro da mesma partição é perfeitamente válido.

---

## `sonarjs/no-duplicate-string` bloqueando commit em arquivo com múltiplos artigos

**Sintoma**: pre-commit falha com `error  Define a constant instead of duplicating this literal 3 times  sonarjs/no-duplicate-string` ao commitar um arquivo de artigos com 3 ou mais artigos que compartilham strings de checklist.

**Causa raiz**: a regra está configurada com `threshold: 3`. Strings comuns entre artigos da mesma categoria — itens de checklist como `'Cartão do SUS'`, `'CPF'`, `'Comprovante de residência'` e títulos de seção como `'Como solicitar'` — repetem-se exatamente 3 vezes (uma por artigo), disparando a regra.

**Solução**: extrair as strings repetidas como constantes no topo do arquivo, seguindo o padrão de `CATEGORY_SLUG` e `DATE_PUBLISHED`. Ver decisão em DECISIONS.md "Constantes compartilhadas para strings repetidas em equipment.ts".

**Prevenção**: ao criar um segundo artigo em qualquer arquivo de categoria, verificar se strings de checklist ou headings se repetem e extraí-las imediatamente — antes do commit.
