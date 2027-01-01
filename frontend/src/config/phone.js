export function normalizePhone(value) {
  return value.replace(/[\s()-]/g, "");
}

export function validPhone(value) {
  return /^\+?\d{7,15}$/.test(normalizePhone(value));
}
