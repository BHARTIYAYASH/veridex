// Only errors with an application-authored message are safe to show verbatim.
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function check(ok, message, status = 400) {
  if (!ok) throw new ApiError(status, message);
}

export function read(body, key, optional = false) {
  const value = body?.[key] ?? "";
  check(
    typeof value === "string" && (optional || value.trim()),
    "Enter a valid " + key + ".",
  );
  return value.trim();
}
