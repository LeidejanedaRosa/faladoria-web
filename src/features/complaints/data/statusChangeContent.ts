import type { StatusTarget } from './statusGroups'

/** The API's limits (docs/API.md, 7.3). */
export const MAX_PUBLIC_MESSAGE_LENGTH = 500
export const MAX_INTERNAL_NOTE_LENGTH = 2000

export const STATUS_CHANGE_CONTENT = {
  heading: 'Mudar a situação',
  now: 'Agora:',
  target: 'Nova situação',
  /** What each choice means, read before choosing. The names are the statuses' own. */
  targets: {
    inProgress: 'O caso está sendo tratado com o serviço de saúde.',
    unresolved:
      'O serviço de saúde não resolveu por enquanto. Dá para voltar para Em andamento depois.',
    resolved:
      'O problema foi resolvido. Encerra o caso: a situação não muda mais.',
  } satisfies Record<StatusTarget, string>,
  publicMessage: 'Mensagem para o quadro público',
  publicMessageHint:
    'Aparece no site, para qualquer pessoa. Não escreva o nome nem o telefone de quem reclamou. Até 500 caracteres.',
  secrecy:
    'A pessoa pediu sigilo: o que você escrever não vai para o quadro público. O quadro mostra um texto padrão, e a sua mensagem fica para a equipe.',
  teamMessage: 'Mensagem sobre a mudança',
  teamMessageHint: (standardText: string) =>
    `Fica para a equipe. O quadro público mostra: "${standardText}". Até 500 caracteres.`,
  teamMessageNoTarget: 'Fica para a equipe. Até 500 caracteres.',
  /** Not "nota interna": this one reaches the manager (a status note), the notes section's does not. */
  internalNote: 'Observação para o gestor (opcional)',
  internalNoteHint: 'A equipe e o gestor leem. Até 2.000 caracteres.',
  submit: 'Mudar a situação',
  submitting: 'Gravando…',
  confirmTitle: 'Marcar o caso como resolvido?',
  confirmBody:
    'Depois disso a situação não muda mais, e a mensagem vai para o quadro público.',
  confirmBodySecrecy:
    'Depois disso a situação não muda mais, e o quadro público mostra o texto padrão.',
  confirm: 'Marcar como resolvida',
  confirming: 'Gravando…',
  cancel: 'Voltar',
  changed: (status: string) => `Situação alterada para ${status}.`,
  changedPublic: 'A mensagem já aparece no quadro público.',
  changedSecrecy:
    'O quadro público mostra o texto padrão, e a sua mensagem ficou para a equipe.',
  notYours:
    'Só quem está com o caso muda a situação. Assuma o caso para poder mudar.',
  yourMessage: 'O que você escreveu (para copiar, se ainda servir)',
  yourNote: 'A sua observação para o gestor',
  colleagueHasIt: 'Só quem está com o caso muda a situação.',
  /** What the board shows for a manager's change on a case in secrecy (docs/API.md, 7.3). */
  standardTexts: {
    inProgress: 'Caso em andamento com o serviço de saúde',
    unresolved: 'O serviço de saúde ainda não resolveu o caso',
    resolved: 'Caso resolvido pelo serviço de saúde',
  } satisfies Record<StatusTarget, string>,
  errors: {
    targetRequired: 'Escolha a nova situação.',
    targetGone:
      'Esta situação não vale mais para o caso. A tela foi atualizada: escolha de novo.',
    publicMessageRequired: 'Escreva a mensagem.',
    publicMessageTooLong: 'A mensagem passa de 500 caracteres.',
    internalNoteTooLong: 'A observação passa de 2.000 caracteres.',
    INVALID_COMPLAINT_TRANSITION:
      'Outra pessoa já mudou a situação deste caso. A tela mostra como ele está agora.',
    COMPLAINT_CHANGED:
      'Outra pessoa mexeu neste caso ao mesmo tempo. Nada foi gravado: confira e tente de novo.',
    COMPLAINT_NOT_ASSIGNED_TO_YOU:
      'O caso não está mais com você. A tela mostra com quem ele está agora.',
    generic: 'Não foi possível concluir agora. Tente de novo.',
  },
} as const
