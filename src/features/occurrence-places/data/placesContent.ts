import type { PlaceCity, PlaceType } from '../services/occurrencePlacesApi'

const quoted = (name: string) => `“${name}”`

export const cityLabel = ({ city, state }: PlaceCity) => `${city} (${state})`

export const MAX_PLACE_NAME_LENGTH = 200
export const MAX_NEIGHBORHOOD_LENGTH = 100

export const PLACE_TYPE_LABELS: Record<PlaceType, string> = {
  ubs: 'UBS',
  upa: 'UPA',
  hospital: 'Hospital',
  polyclinic: 'Policlínica',
  caps: 'CAPS',
  pharmacy: 'Farmácia',
  laboratory: 'Laboratório',
  other: 'Outro',
}

export const PLACES_CONTENT = {
  metaTitle: 'Locais de atendimento',
  title: 'Locais de atendimento',
  intro:
    'As unidades de saúde de cada cidade atendida. Ao publicar uma reclamação, a equipe escolhe nesta lista o local onde ela aconteceu.',
  city: {
    label: 'Cidade',
    loading: 'Carregando as cidades…',
    loadError: 'Não foi possível carregar as cidades agora.',
    none: 'Nenhuma cidade atendida ainda. Os locais ficam dentro de uma cidade: cadastre a primeira em',
    noneLink: 'Cidades atendidas',
  },
  fields: {
    name: 'Nome do local',
    nameHint: `Até ${MAX_PLACE_NAME_LENGTH} caracteres. Ex.: UBS Vila Nova.`,
    type: 'Tipo',
    typePlaceholder: 'Escolha o tipo',
    neighborhood: 'Bairro (opcional)',
  },
  add: {
    heading: (city: string) => `Adicionar local em ${city}`,
    submit: 'Adicionar local',
    submitting: 'Adicionando…',
    added: (name: string) => `${quoted(name)} foi adicionado à lista.`,
  },
  list: {
    heading: (city: string) => `Locais de ${city}`,
    tabsLabel: 'Situação dos locais',
    active: 'Ativos',
    removed: 'Removidos',
    addedOn: (date: string) => `Criado em ${date}`,
    removedOn: (date: string) => `Removido em ${date}`,
    emptyActive:
      'Nenhum local nesta cidade ainda. Sem ele, nenhuma reclamação daqui pode ser publicada: adicione o primeiro acima.',
    emptyRemoved: 'Nenhum local removido nesta cidade.',
    loading: 'Carregando os locais…',
    loadError: 'Não foi possível carregar os locais agora.',
  },
  row: {
    edit: 'Editar',
    editLabel: (name: string) => `Editar ${quoted(name)}`,
    editing: (name: string) => `Editando ${quoted(name)}`,
    hint: 'O novo nome aparece em todos os casos deste local, também no quadro público.',
    cityFixed:
      'A cidade não muda. Se o local está na cidade errada, remova e crie de novo na certa.',
    save: 'Salvar',
    saving: 'Salvando…',
    cancel: 'Cancelar',
    remove: 'Remover',
    removeLabel: (name: string) => `Remover ${quoted(name)}`,
    reactivate: 'Reativar',
    reactivating: 'Reativando…',
    reactivateLabel: (name: string) => `Reativar ${quoted(name)}`,
    saved: (name: string) => `${quoted(name)} foi atualizado.`,
    reactivated: (name: string) =>
      `${quoted(name)} voltou para a lista de locais.`,
  },
  removeDialog: {
    title: (name: string) => `Remover ${quoted(name)}?`,
    consequence: 'Ele deixa de aparecer para os casos novos desta cidade.',
    keepsOld:
      'Os casos já publicados com ele continuam com o mesmo nome, no painel e no quadro público.',
    undo: 'Você pode reativar depois, em "Removidos".',
    cancel: 'Cancelar',
    confirm: 'Remover local',
    confirming: 'Removendo…',
    removed: (name: string) => `${quoted(name)} foi removido da lista.`,
  },
  errors: {
    nameRequired: 'Escreva o nome do local.',
    nameTooLong: `Use até ${MAX_PLACE_NAME_LENGTH} caracteres.`,
    typeRequired: 'Escolha o tipo do local.',
    neighborhoodTooLong: `Use até ${MAX_NEIGHBORHOOD_LENGTH} caracteres.`,
    OCCURRENCE_PLACE_ALREADY_EXISTS:
      'Já existe um local com este nome nesta cidade.',
    OCCURRENCE_PLACE_CITY_NOT_SERVED:
      'Esta cidade deixou de ser atendida. Reative a cidade antes de mexer nos locais dela.',
    OCCURRENCE_PLACE_NOT_FOUND:
      'Este local não existe mais. A lista foi recarregada.',
    OCCURRENCE_PLACE_ALREADY_REMOVED:
      'Este local já tinha sido removido. A lista foi recarregada.',
    OCCURRENCE_PLACE_NOT_REMOVED:
      'Este local já estava ativo. A lista foi recarregada.',
    OCCURRENCE_PLACE_CONCURRENT_CHANGE:
      'Outra pessoa alterou este local agora mesmo. A lista foi recarregada; confira e tente de novo.',
    FORBIDDEN: 'Só a administração pode alterar os locais.',
    generic: 'Não foi possível concluir agora. Tente de novo em instantes.',
  },
} as const
