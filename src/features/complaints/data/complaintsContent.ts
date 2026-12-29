import type { ComplaintStatus } from '../services/complaintsApi'

export const COMPLAINTS_CONTENT = {
  heading: 'Reclamações por situação',
  tabsLabel: 'Situação',
  statuses: {
    open: 'Em aberto',
    inReview: 'Em análise',
    inProgress: 'Em andamento',
    resolved: 'Resolvida',
    unresolved: 'Sem solução (ainda)',
    rejected: 'Recusada',
    outOfServiceArea: 'Fora da área atendida',
  } satisfies Record<ComplaintStatus, string>,
  casesUnit: (count: number) => (count === 1 ? ' caso' : ' casos'),
  columns: {
    complaint: 'Reclamação',
    city: 'Cidade',
    assignee: 'Responsável',
    sentBy: 'Enviada por',
    receivedAt: 'Recebida',
  },
  newMessage: 'Nova mensagem',
  newUpdate: 'Novidade',
  noName: 'Sem nome',
  nameNotShared: 'Nome não vai ao gestor',
  nobodyYet: 'Ninguém ainda',
  noPlace: 'Não informada',
  you: 'Você',
  faladoriaTeam: 'Equipe Faladoria',
  empty: 'Nenhuma reclamação nesta pasta.',
  emptyFiltered: 'Nenhuma reclamação nesta pasta com esses filtros.',
  filters: {
    label: 'Filtrar reclamações',
    toggle: 'Filtrar',
    toggleCount: (count: number) => `Filtrar (${count})`,
    state: 'Estado',
    allStates: 'Todos os estados',
    city: 'Cidade',
    allCities: 'Todas as cidades',
    cityHint: 'Escolha o estado primeiro.',
    assignee: 'Responsável',
    anyone: 'Todos',
    mine: 'Comigo',
    unassigned: 'Sem responsável',
    closedAccount: (name: string) => `${name} (conta desativada)`,
    clear: 'Limpar filtros',
    countsHidden:
      'Os números das pastas não aparecem com um responsável escolhido: eles contam todos os casos.',
  },
  loading: 'Carregando as reclamações',
  loadError: 'Não foi possível carregar as reclamações agora.',
  loadMoreError: 'Não foi possível carregar mais reclamações. Tente de novo.',
  loadMore: 'Carregar mais',
  loadingMore: 'Carregando mais reclamações',
  detail: {
    title: 'Reclamação',
    titleOf: (name: string) => `Reclamação de ${name}`,
    titleNoName: 'Reclamação sem nome',
    close: 'Fechar reclamação',
    loading: 'Carregando a reclamação',
    loadError: 'Não foi possível carregar a reclamação agora.',
    unavailableTitle: 'Reclamação não disponível',
    notFound: 'Não encontramos esta reclamação. Confira o endereço.',
    outOfScope: 'Esta reclamação é de uma cidade que você não atende.',
    informedCity: 'Cidade informada',
    phone: 'Telefone',
    managerSees: 'O que o gestor vê',
    category: 'Classificação',
    place: 'Local',
    complainant: 'Quem reclamou',
    nameNotReleased: 'Nome não liberado',
    nameKept:
      'A pessoa não autorizou dizer o nome ao gestor. Não cite o nome ao falar com ele.',
    nameShared: 'O nome foi liberado ao gestor, com a autorização da pessoa.',
    updates: 'Enviado pela equipe Faladoria',
    tabsLabel: 'Partes da reclamação',
    summaryTab: 'Resumo',
    conversationTab: 'Conversa',
    newBadge: 'Nova',
  },
  conversation: {
    messagesLabel: 'Mensagens',
    person: 'Quem reclamou',
    attachment: 'Enviou um anexo. Abrir anexos ainda não está disponível.',
    invite: (author?: string) =>
      author
        ? `${author} enviou um convite para retomar a conversa`
        : 'Convite para retomar a conversa enviado',
    replyLabel: 'Escreva para quem reclamou',
    replyHint: (until: string) =>
      `Vai pelo WhatsApp. Dá para responder até ${until}.`,
    send: 'Enviar',
    sending: 'Enviando…',
    emptyReply: 'Escreva a mensagem antes de enviar.',
    sent: 'Mensagem enviada pelo WhatsApp.',
    sentPending:
      'Mensagem enviada pelo WhatsApp. Ela aparece na conversa em alguns minutos: não envie de novo.',
    notSent: 'Sua mensagem não foi enviada.',
    deliveryFailed:
      'O WhatsApp não entregou a mensagem agora. Nada foi enviado: tente de novo.',
    messagingUnavailable:
      'O envio pelo WhatsApp não está disponível agora. Avise a administração.',
    sendFailed: 'Não foi possível enviar a mensagem agora. Tente de novo.',
    windowClosed:
      'Faz mais de 24 horas que a pessoa escreveu, e o WhatsApp só aceita mensagem livre dentro desse prazo. Envie um convite para retomar a conversa: quando ela responder, você pode escrever de novo.',
    sendInvite: 'Enviar convite',
    inviting: 'Enviando convite…',
    invited: 'Convite enviado pelo WhatsApp.',
    invitedPending:
      'Convite enviado pelo WhatsApp. Ele aparece na conversa em alguns minutos: não envie de novo.',
    inviteNotNeeded:
      'A conversa ainda está aberta: escreva a mensagem, sem precisar de convite.',
    alreadyInvited:
      'Já há um convite esperando a resposta da pessoa. Nada foi enviado agora.',
    inviteDeliveryFailed:
      'O WhatsApp não entregou o convite agora. Nada foi enviado: tente de novo.',
    inviteUnavailable:
      'O convite pelo WhatsApp não está disponível agora. Avise a administração.',
    inviteFailed: 'Não foi possível enviar o convite agora. Tente de novo.',
    invitePending:
      'Convite enviado. Quando a pessoa responder, você pode escrever de novo aqui.',
  },
} as const
