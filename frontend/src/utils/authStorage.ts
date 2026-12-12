import type { AuthUser } from "../api/bookingApi";

const AUTH_TOKEN_KEY = "authToken";
const AUTH_USER_KEY = "authUser";

/** Reads persisted JWT token and user info from localStorage safely. */
export function loadStoredAuth(): { token: string | null; user: AuthUser | null } {
  try {
    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY);
    const rawUser = localStorage.getItem(AUTH_USER_KEY);
    if (!storedToken || !rawUser) {
      return { token: null, user: null };
    }
    const parsedUser = JSON.parse(rawUser) as AuthUser;
    if (!parsedUser || typeof parsedUser.id !== "number") {
      return { token: null, user: null };
    }
    return { token: storedToken, user: parsedUser };
  } catch {
    return { token: null, user: null };
  }
}

/** Saves JWT token and user profile to localStorage. */
export function saveStoredAuth(token: string, user: AuthUser): void {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}

/** Clears persisted auth session from localStorage. */
export function clearStoredAuth(): void {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
}
