/** API digits ("5511987654321") to the Brazilian display format "(11) 98765-4321". */
export const formatPhone = (digits: string): string => {
  const match = /^55(\d{2})(\d{4,5})(\d{4})$/.exec(digits);
  return match ? `(${match[1]}) ${match[2]}-${match[3]}` : digits;
};

/** DDD + 8 or 9 digits, optionally prefixed by +55. */
export const isPhone = (value: string): boolean =>
  /^(55)?\d{10,11}$/.test(value.replace(/\D/g, ""));
