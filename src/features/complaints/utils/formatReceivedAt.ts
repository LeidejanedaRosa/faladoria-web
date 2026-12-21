const FORMAT = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

/** "16/12, 07:58", in Brasília time: the team works from Brazil, wherever the browser is. */
export const formatReceivedAt = (iso: string) => FORMAT.format(new Date(iso))
