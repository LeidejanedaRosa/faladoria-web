/**
 * True while a form still holds the values it sent. The fields stay editable during the request
 * (disabling them would drop the focus of whoever pressed Enter), so a reply that clears or closes
 * the form checks this first: what was typed after sending is kept.
 */
export const isSameDraft = <T extends Record<string, unknown>>(
  sent: T,
  current: T
) => Object.keys(sent).every(key => Object.is(sent[key], current[key]))
