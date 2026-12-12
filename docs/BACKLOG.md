# Backlog

Trabalho planejado e questões de negócio ainda sem resposta. Quando uma questão é decidida, ela
sai daqui e vira uma entrada em [DECISIONS.md](DECISIONS.md).

---

## Questões de negócio em aberto

Nenhuma no momento.

## Trabalho planejado

- **Visual delicado nos controles do painel** (branch própria, depois do drawer). O protótipo
  aprovado pede, no desktop, texto de 14px e controles de 38 a 40px. As abas do drawer já seguem
  isso, mas os campos compartilhados (`TextField`, `PasswordField`, `SelectField`, `Combobox`,
  `Button`, os radios do papel) têm 16px e 48px em todas as telas, e o formulário do drawer fica
  mais pesado que o resto. No celular continuam 16px e 48px (zoom do iOS e alvo de toque, WCAG
  2.2). Afeta todos os formulários do painel, inclusive login e cidades.

- **Filtros das contas quando as listas crescerem** (sem data; gatilho: centenas de contas numa
  pasta). Duas mudanças juntas:
  - **Backend primeiro**: hoje `GET /api/users` carrega todas as contas e filtra na memória do
    servidor, só por papel e cidade. Para escalar, precisaria filtrar no banco, aceitar estado
    sozinho e busca por nome ou e-mail, incluir as admins em qualquer cidade e paginar. Só então o
    painel passa o filtro para a API.
  - **No celular**, os filtros vão para trás de um botão "Filtrar", para a lista não começar 250px
    abaixo.

  Ver DECISIONS (2026-11-21, filtros).

- **Próximo lote de docs** (pequeno). No `TROUBLESHOOTING.md`, entrada "PR para a `main` fica
  `BLOCKED`…": dizer que a branch padrão entra sozinha no ruleset (`~DEFAULT_BRANCH`) e que
  `--branch` do `setup-github.mjs` é só para as branches extras. Origem: comentário do CodeRabbit no
  #108, que pediu `--branch main` por não saber disso.
- **`App.tsx` importa caminhos internos de `auth` e `users`** (pequeno, investigar antes).
  `AUTH_ROUTES` já sai do `index.ts` da `auth`, mas o barrel também reexporta páginas carregadas
  com `lazy()`. Medir os chunks antes e depois, como na troca da landing (ver DECISIONS, 2026-12-11,
  "`App.tsx` fala com a landing pelo `index.ts`").
- **"Tentar de novo" num lugar só** (pequeno, sem data). O `LoadError` de `shared/ui` usa
  `UI_CONTENT.retry`, mas `ComplaintCounts` (painel) e `RequirePanelSession` (login) repetem o mesmo
  texto e o mesmo botão com cópias próprias. Passar os dois para o `LoadError` tira três cópias.
- **Histórico de quem mexeu na conta** (se fizer falta). Hoje a aba Acesso mostra o que a pessoa
  fez (`?actorId=`). "Quem redefiniu a senha dela, quem a desativou" está em `?targetId=`, numa
  segunda lista. Ver DECISIONS (2026-11-22, histórico).
