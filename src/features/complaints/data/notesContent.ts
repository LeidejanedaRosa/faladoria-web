/** The API's limit (docs/API.md, 7.4). */
export const MAX_NOTE_LENGTH = 2000

export const NOTES_CONTENT = {
  heading: 'Notas internas',
  note: 'Nova nota',
  noteHint:
    'Só a equipe da Faladoria lê: o gestor não vê. Até 2.000 caracteres.',
  submit: 'Salvar nota',
  submitting: 'Salvando…',
  saved: 'Nota salva.',
  listLabel: 'Notas do caso, da mais nova para a mais antiga',
  empty: 'Nenhuma nota ainda.',
  /** A note written with a status change reaches the manager: the list says so. */
  withStatus: 'Junto com a mudança de situação · o gestor também lê',
  removedAccount: 'Conta removida',
  errors: {
    required: 'Escreva a nota.',
    tooLong: 'A nota passa de 2.000 caracteres.',
    generic: 'Não foi possível salvar a nota agora. Tente de novo.',
  },
} as const

export const IDENTITY_CONTENT = {
  heading: 'Nome para o gestor',
  kept: 'A pessoa pediu sigilo: o gestor não vê o nome dela.',
  shared: 'O gestor vê o nome da pessoa, com a autorização dela.',
  onlyName: 'Só o nome é liberado. O telefone nunca vai para o gestor.',
  consent: 'A pessoa concordou que o gestor veja o nome dela.',
  consentRequired: 'Marque que a pessoa concordou.',
  share: 'Liberar o nome',
  sharing: 'Liberando…',
  revoke: 'Desfazer a liberação',
  revoking: 'Desfazendo…',
  revokeHint:
    'O nome some da tela do gestor daqui para a frente. O que ele já viu não tem como apagar.',
  errors: {
    IDENTITY_SHARING_CONFLICT:
      'Outra pessoa mudou isso ao mesmo tempo. A tela mostra como está agora.',
    generic: 'Não foi possível concluir agora. Tente de novo.',
  },
} as const
