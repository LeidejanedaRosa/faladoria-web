/** A promise a fake API awaits before answering, and the function that lets it answer. */
export const holdResponses = () => {
  let release = () => {}
  const hold = new Promise<void>(resolve => {
    release = resolve
  })
  return { hold, release }
}
