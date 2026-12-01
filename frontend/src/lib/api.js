// Every call to the backend goes through here. Answers arrive as { data } (a list adds
// { pagination }) or, on failure, { error: { message, details } }, which becomes an ApiError

// A failed request: its status (0 when the server can't be reached), the message to show, and
// for a 400 or 409 the problems by field
export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

// The server's problems by field, { email: "..." }. Its paths name the part of the request too
// ("body.email"), which a form doesn't need
export function fieldErrors(error) {
  return Object.fromEntries(
    (error?.details ?? []).map(({ path, message }) => [path.replace(/^(body|query|params)\./, ""), message]),
  );
}

// One request to the API. Answers the parsed body, or throws an ApiError
export async function api(path, { method = "GET", body } = {}) {
  let response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }

  // Logout answers 204, with no body to read
  const payload = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.error?.message ?? "Something went wrong. Please try again.",
      payload?.error?.details,
    );
  }
  return payload;
}
