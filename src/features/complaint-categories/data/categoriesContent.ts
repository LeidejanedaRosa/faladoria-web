const quoted = (name: string) => `“${name}”`

export const MAX_CATEGORY_NAME_LENGTH = 100

export const CATEGORIES_CONTENT = {
  metaTitle: 'Classificações',
  title: 'Classificações',
  intro:
    'Ao publicar uma reclamação, a equipe escolhe uma classificação desta lista. É ela que agrupa os casos nos relatórios.',
  add: {
    heading: 'Adicionar classificação',
    label: 'Nome da classificação',
    hint: `Até ${MAX_CATEGORY_NAME_LENGTH} caracteres. Ex.: Falta de medicamento.`,
    submit: 'Adicionar classificação',
    submitting: 'Adicionando…',
    added: (name: string) => `${quoted(name)} foi adicionada à lista.`,
  },
  list: {
    heading: 'Lista de classificações',
    tabsLabel: 'Situação das classificações',
    active: 'Ativas',
    removed: 'Removidas',
    addedOn: (date: string) => `Criada em ${date}`,
    removedOn: (date: string) => `Removida em ${date}`,
    emptyActive:
      'Nenhuma classificação ainda. Sem ela, nenhuma reclamação pode ser publicada: adicione a primeira acima.',
    emptyRemoved: 'Nenhuma classificação removida.',
    loading: 'Carregando as classificações…',
    loadError: 'Não foi possível carregar as classificações agora.',
  },
  row: {
    edit: 'Renomear',
    editLabel: (name: string) => `Renomear ${quoted(name)}`,
    editing: (name: string) => `Renomeando ${quoted(name)}`,
    label: 'Novo nome',
    hint: 'O novo nome aparece em todos os casos com esta classificação, também no quadro público.',
    save: 'Salvar',
    saving: 'Salvando…',
    cancel: 'Cancelar',
    remove: 'Remover',
    removeLabel: (name: string) => `Remover ${quoted(name)}`,
    reactivate: 'Reativar',
    reactivating: 'Reativando…',
    reactivateLabel: (name: string) => `Reativar ${quoted(name)}`,
    renamed: (before: string, after: string) =>
      `${quoted(before)} agora se chama ${quoted(after)}.`,
    reactivated: (name: string) =>
      `${quoted(name)} voltou para a lista de classificações.`,
  },
  removeDialog: {
    title: (name: string) => `Remover ${quoted(name)}?`,
    consequence: 'Ela deixa de aparecer para os casos novos.',
    keepsOld:
      'Os casos já publicados com ela continuam com o mesmo nome, no painel e no quadro público.',
    undo: 'Você pode reativar depois, em "Removidas".',
    cancel: 'Cancelar',
    confirm: 'Remover classificação',
    confirming: 'Removendo…',
    removed: (name: string) => `${quoted(name)} foi removida da lista.`,
  },
  errors: {
    nameRequired: 'Escreva o nome da classificação.',
    nameTooLong: `Use até ${MAX_CATEGORY_NAME_LENGTH} caracteres.`,
    COMPLAINT_CATEGORY_ALREADY_EXISTS:
      'Já existe uma classificação com este nome (sem contar maiúsculas e acentos).',
    COMPLAINT_CATEGORY_NOT_FOUND:
      'Esta classificação não existe mais. A lista foi recarregada.',
    COMPLAINT_CATEGORY_ALREADY_REMOVED:
      'Esta classificação já tinha sido removida. A lista foi recarregada.',
    COMPLAINT_CATEGORY_NOT_REMOVED:
      'Esta classificação já estava ativa. A lista foi recarregada.',
    COMPLAINT_CATEGORY_CONCURRENT_CHANGE:
      'Outra pessoa alterou esta classificação agora mesmo. A lista foi recarregada; confira e tente de novo.',
    FORBIDDEN: 'Só a administração pode alterar as classificações.',
    generic: 'Não foi possível concluir agora. Tente de novo em instantes.',
  },
} as const
