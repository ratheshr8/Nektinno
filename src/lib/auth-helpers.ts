export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

export function generateSessionToken(): string {
  return crypto.randomUUID();
}

export function saveSession(userId: string, token: string, email: string, fullName: string) {
  const session = {
    userId,
    token,
    email,
    fullName,
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  localStorage.setItem('auth_session', JSON.stringify(session));
}

export function getSession() {
  const sessionStr = localStorage.getItem('auth_session');
  if (!sessionStr) return null;

  try {
    const session = JSON.parse(sessionStr);
    if (Date.now() > session.expiresAt) {
      localStorage.removeItem('auth_session');
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem('auth_session');
}
