export function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}

export function read(body, key, optional = false) {
  const value = body?.[key] ?? "";
  check(
    typeof value === "string" && (optional || value.trim()),
    "Enter a valid " + key + ".",
  );
  return value.trim();
}
