# Backlog

Trabalho planejado e questões de negócio ainda sem resposta. Quando uma questão é decidida, ela
sai daqui e vira uma entrada em [DECISIONS.md](DECISIONS.md).

---

## Questões de negócio em aberto

Nenhuma no momento.

## Trabalho planejado

- **Reclamações: próximas fatias**, na ordem. A lista por situação (DECISIONS, 2026-12-18) e a gaveta
  com o Resumo e a Conversa (DECISIONS, 2026-12-21) já existem. O backend de todas está pronto.
  1. **Gaveta: botão "Enviar convite"** da Conversa. O botão já aparece quando a janela de 24 horas
     do WhatsApp fechou, mas não envia nada: o backend só manda o convite quando alguém tenta enviar
     um texto, e descarta o texto. Pedido ao backend em 2026-12-21: `POST /api/complaints/invite`
     (DECISIONS, 2026-12-21, "A aba Conversa"). Quando a rota chegar, o botão a chama.
  2. **Filtros** Estado → Cidade (F269) → Pessoa (`assignedTo`) → busca, no endereço como nas
     contas.
  3. **Gaveta: aba Tratar**: classificar com os catálogos de categorias e locais, mudar a situação
     (F273), assumir o caso ou passar a alguém.
  4. **Configurações** de categorias e locais de ocorrência.
  5. **Gaveta: aba Histórico**, só para a admin (F275).
  6. **Textos do histórico** para as rotas novas (F283): `/api/complaint-categories/*`,
     `/api/occurrence-places/*`, `/api/complaints/update-curated-data`.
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
