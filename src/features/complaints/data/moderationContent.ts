import type { ServedCity } from '../services/complaintsApi'

/** The API's limits (docs/API.md, 7.1). */
export const MAX_TITLE_LENGTH = 150
export const MAX_DESCRIPTION_LENGTH = 2000
export const MAX_REASON_LENGTH = 500

export const cityLabel = ({ city, state }: ServedCity) => `${city} (${state})`

export const MODERATION_CONTENT = {
  tab: 'Tratar',
  intro:
    'Este caso ainda não chegou ao gestor. Publique para que ele veja, ou recuse.',
  original: 'O que a pessoa escreveu',
  loadingCities: 'Carregando as cidades atendidas…',
  citiesError: 'Não foi possível carregar as cidades atendidas agora.',
  alreadyHandled: (status: string) =>
    `Este caso já foi tratado por outra pessoa: agora está em ${status}.`,
  publish: {
    heading: 'Publicar o caso',
    publicWarning:
      'O título e o relato aparecem para o gestor e no quadro público do site. Não escreva o nome da pessoa nem nada que a identifique.',
    title: 'Título',
    titleHint: 'Até 150 caracteres. Ex.: Demora para marcar cirurgia.',
    description: 'Relato',
    descriptionHint:
      'Até 2.000 caracteres. Conte o problema com suas palavras, sem o nome da pessoa.',
    city: 'Cidade',
    cityPlaceholder: 'Escolha a cidade',
    informedNotServed: (city: string) =>
      `A cidade informada (${city}) não é atendida. Escolha a cidade certa ou recuse o caso.`,
    category: 'Classificação',
    categoryPlaceholder: 'Escolha a classificação',
    noCategories: 'Nenhuma classificação cadastrada ainda.',
    place: 'Local',
    placePlaceholder: 'Escolha o local',
    placeNeedsCity: 'Escolha a cidade primeiro.',
    loadingList: 'Carregando…',
    noPlaces: (city: string) => `Nenhum local cadastrado em ${city}.`,
    addInSettings: 'Cadastrar em Configurações',
    newTab: '(abre em nova aba)',
    askAdmin: 'Peça à administração para cadastrar.',
    listError: 'Não foi possível carregar a lista. Tente de novo.',
    retry: 'Tentar de novo',
    submit: 'Publicar caso',
    submitting: 'Publicando…',
    published:
      'Caso publicado. Ele está em Em análise, e o gestor da cidade já pode vê-lo.',
  },
  reject: {
    heading: 'Recusar o caso',
    explain:
      'Para o que não é do SUS, um caso repetido ou sem como seguir. A pessoa não recebe aviso: se quiser explicar a ela, escreva pela Conversa.',
    reason: 'Justificativa',
    reasonHint: 'Até 500 caracteres. Só a equipe vê, no histórico do caso.',
    submit: 'Recusar caso',
    confirmTitle: 'Recusar este caso?',
    confirmBody:
      'Um caso recusado vai para Encerradas e não chega ao gestor. Não dá para desfazer.',
    confirm: 'Recusar',
    confirming: 'Recusando…',
    cancel: 'Voltar',
    rejected: 'Caso recusado. Ele está na pasta Encerradas.',
  },
  errors: {
    titleRequired: 'Escreva o título.',
    titleTooLong: 'O título passa de 150 caracteres.',
    descriptionRequired: 'Escreva o relato.',
    descriptionTooLong: 'O relato passa de 2.000 caracteres.',
    cityRequired: 'Escolha a cidade.',
    categoryRequired: 'Escolha a classificação.',
    placeRequired: 'Escolha o local.',
    reasonRequired: 'Escreva a justificativa.',
    reasonTooLong: 'A justificativa passa de 500 caracteres.',
    INVALID_COMPLAINT_CATEGORY:
      'Esta classificação acabou de ser removida. A lista foi atualizada: escolha outra.',
    CURATED_CITY_NOT_SERVED:
      'Esta cidade deixou de ser atendida. A lista foi atualizada: escolha outra.',
    INVALID_OCCURRENCE_PLACE:
      'Este local acabou de ser removido. A lista foi atualizada: escolha outro.',
    INVALID_COMPLAINT_TRANSITION:
      'Outra pessoa já tratou este caso. A tela mostra como ele está agora.',
    COMPLAINT_CHANGED:
      'Outra pessoa mexeu neste caso ao mesmo tempo. Nada foi gravado: confira e tente de novo.',
    COMPLAINT_NOT_PUBLISHED:
      'Este caso nunca foi publicado, então não há classificação para corrigir.',
    generic: 'Não foi possível concluir agora. Tente de novo.',
  },
} as const
