# Backlog

Trabalho planejado e questões de negócio ainda sem resposta. Quando uma questão é decidida, ela
sai daqui e vira uma entrada em [DECISIONS.md](DECISIONS.md).

---

## Questões de negócio em aberto

Nenhuma no momento.

## Trabalho planejado

- **Reclamações: próximas fatias**, na ordem. A lista por situação (DECISIONS, 2026-12-18), a gaveta
  com o Resumo e a Conversa (DECISIONS, 2026-12-21), os filtros e os anexos (DECISIONS, 2026-12-29)
  já existem. O backend de todas está pronto.
  1. **Catálogo comum às três listas de Configurações** (um PR só de `refactor`). Cidades,
     Classificações e Locais já existem (DECISIONS, 2026-12-29), e os três `use*Actions` são iguais
     linha a linha, menos os textos do anúncio. O mesmo vale para o embrulho das mutações (chave da
     lista + códigos que a deixam velha). Vão para `shared/hooks` com os textos e a chave como
     parâmetro; a linha e o formulário ficam em cada feature, porque os campos mudam.
  2. **Gaveta: aba Tratar**, em 5 fatias, cada uma com seu PR: Moderação (publicar ou rejeitar),
     Responsável (assumir, passar), Mudar a situação (F273, admin e gestor), Nota interna e liberar
     o nome, Corrigir a classificação (só admin).
  3. **Gaveta: aba Histórico**, só para a admin (F275).
  4. **Textos do histórico** para as rotas novas (F283): `/api/complaint-categories/*`,
     `/api/occurrence-places/*`, `/api/complaints/update-curated-data`.
  - **Busca por texto nas reclamações** (depois do MVP, F315 no backend). Não existe na API.
    Filtrar só a página carregada mentiria sobre os casos que ainda não vieram. Para o gestor,
    nunca pelo telefone.
  - **Envio que cai no meio** (decisão pendente). Se a conexão cair depois que o servidor já mandou a
    mensagem, a tela diz "Tente de novo", e um segundo envio duplicaria a mensagem. O backend avisa
    quem enviou quando não consegue confirmar (notificação). A frase da tela pode ficar mais
    cuidadosa ("pode ter sido enviada: confira a conversa antes de repetir").
  - **Total de novidades do gestor** (F274, já na `main` do backend): os números dele passaram a
    trazer `unread`, e o tipo `ManagerComplaintCounts` ainda não tem o campo nem a tela o mostra.
  - **Aba aberta fora da tela quando a largura muda** (achado do CodeRabbit, adiado). As abas só
    recalculam o `scrollLeft` quando a aba aberta ou os números mudam. Exemplo: celular deitado
    com "Encerradas" aberta, depois de pé. Conserto: um `ResizeObserver` na barra, que o jsdom não
    tem (o teste precisa simular). Raro, e a pessoa ainda chega lá arrastando ou pelas setas.

- **CSP do painel com o domínio dos anexos** (junto com a configuração do Nginx no Coolify). Os
  anexos carregam direto do R2 (DECISIONS, 2026-12-29, anexos). Uma CSP sem o domínio dele em
  `img-src` e `media-src` faz as imagens, os áudios e os vídeos pararem de abrir em produção.

- **Notificações do painel (o sino)**. A API já existe (`docs/API.md` do backend, seção 8): lista,
  total de não lidas, marcar uma ou todas como lidas. Falta desenhar a tela.

- **`break-words` → `wrap-break-word`** (chore, sem data). O Tailwind 4 passou a chamar a classe
  assim; o visual é o mesmo. Trocar de uma vez nos quatro usos (`Drawer`, `AccountItem` ×2,
  `ComplaintItem`), para o projeto não ficar com as duas formas.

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
- **Histórico de quem mexeu na conta** (se fizer falta). Hoje a aba Acesso mostra o que a pessoa
  fez (`?actorId=`). "Quem redefiniu a senha dela, quem a desativou" está em `?targetId=`, numa
  segunda lista. Ver DECISIONS (2026-11-22, histórico).
