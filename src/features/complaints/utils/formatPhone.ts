const BRAZILIAN_PHONE = /^55(\d{2})(\d{4,5})(\d{4})$/

/** "5535999999999" as "(35) 99999-9999"; a number in any other shape is shown as it came. */
export const formatPhone = (phone: string) =>
  phone.replace(BRAZILIAN_PHONE, '($1) $2-$3')
