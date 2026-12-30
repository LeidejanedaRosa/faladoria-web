export const ASSIGNMENT_CONTENT = {
  heading: 'Responsável',
  nobody: 'Ninguém assumiu este caso ainda.',
  withYou: 'O caso está com você.',
  withPerson: (name: string) => `O caso está com ${name}.`,
  closedAccount: (name: string) =>
    `O caso está com ${name}, mas a conta foi desativada. Passe para outra pessoa.`,
  claim: 'Assumir caso',
  claiming: 'Assumindo…',
  claimHint:
    'Depois de assumir, só a administração passa o caso para outra pessoa.',
  askAdmin: 'Para mudar quem cuida do caso, fale com a administração.',
  claimed: 'Você assumiu o caso.',
  passTo: 'Passar para',
  passPlaceholder: 'Escolha a assistente',
  passHint: (city: string) => `Só aparecem as assistentes que atendem ${city}.`,
  pass: 'Passar caso',
  passing: 'Passando…',
  passed: (name: string) =>
    `Caso passado para ${name}. Ela recebe uma notificação no painel.`,
  choosePerson: 'Escolha a assistente.',
  loadingPeople: 'Carregando…',
  peopleError: 'Não foi possível carregar a equipe. Tente de novo.',
  retry: 'Tentar de novo',
  nobodyServes: (city: string) => `Nenhuma assistente atende ${city}.`,
  nobodyElse: (city: string) => `Nenhuma outra assistente atende ${city}.`,
  addAccount: 'Cadastrar em Equipe',
  newTab: '(abre em nova aba)',
  errors: {
    COMPLAINT_ALREADY_ASSIGNED:
      'Outra pessoa assumiu este caso antes. A tela mostra com quem ele está agora.',
    INVALID_ASSIGNEE:
      'Esta pessoa não pode mais receber o caso: a conta foi desativada ou não atende esta cidade. A lista foi atualizada.',
    generic: 'Não foi possível concluir agora. Tente de novo.',
  },
} as const
