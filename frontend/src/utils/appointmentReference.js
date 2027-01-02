// The API returns canonical strings only. Aliases are accepted on user input.
export function isCanonicalReference(value) {
  return typeof value === "string" && /^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{8}$/.test(value);
}

export function normalizeReference(value) {
  if (typeof value !== "string") return "";
  const input = value.trim();
  if (!/^[a-zA-Z0-9]{4}-?[a-zA-Z0-9]{4}$/.test(input)) return "";
  const reference = input.toUpperCase().replace("-", "").replaceAll("O", "0").replace(/[IL]/g, "1");
  return isCanonicalReference(reference) ? reference : "";
}

export function formatReference(reference) {
  return isCanonicalReference(reference) ? reference.slice(0, 4) + "-" + reference.slice(4) : "";
}
