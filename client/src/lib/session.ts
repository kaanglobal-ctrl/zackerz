// Tiny in-memory session-token store with no dependencies — avoids circular imports.
// The preview iframe blocks localStorage/sessionStorage, so we keep the token in
// module memory for the active session only.
let memoryToken: string | null = null;

export function getToken(): string | null {
  return memoryToken;
}

export function setToken(token: string | null) {
  memoryToken = token;
}

// Where to send the user after a successful login. Set by the auth gate when it
// bounces an unauthenticated visitor away from a deep link; consumed once by the
// login page. Kept in module memory to match the session model (no persistence).
let redirectPath: string | null = null;

export function getRedirectPath(): string | null {
  return redirectPath;
}

export function setRedirectPath(path: string | null) {
  redirectPath = path;
}
