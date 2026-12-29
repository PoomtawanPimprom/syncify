// Single entry point for every call to the backend.
// The token is read on each request: reading it once at module load meant the
// first login of a session kept sending "Bearer null" until a page reload.

const fallbackUrl =
  process.env.NODE_ENV === "production"
    ? "https://api.syncify.life"
    : "http://localhost:8080";

export const apiUrl = (process.env.REACT_APP_API_URL || fallbackUrl).replace(
  /\/+$/,
  ""
);

export function clearSession() {
  ["token", "userId", "projectId", "TeamID"].forEach((key) =>
    localStorage.removeItem(key)
  );
}

export async function apiFetch(
  url: string,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = localStorage.getItem("token");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(url, { ...init, headers });

  // An expired or rejected token cannot recover on its own.
  if (response.status === 401 && token) {
    clearSession();
    window.location.assign("/login");
  }
  return response;
}
