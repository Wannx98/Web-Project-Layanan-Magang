
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

const TOKEN_KEY = "auth_token";

// Mengambil token login dari browser
export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;

  return localStorage.getItem(TOKEN_KEY);
}

// Menyimpan token setelah login
export function setAuthToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

// Menghapus token saat logout
export function removeAuthToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

// Fungsi utama komunikasi dengan Laravel
async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error("NEXT_PUBLIC_API_URL belum dikonfigurasi.");
  }

  const token = getAuthToken();

  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  // FormData tidak boleh diberi Content-Type manual.
  // Browser akan membuat multipart boundary secara otomatis.
  if (options.body instanceof FormData) {
    headers.delete("Content-Type");
  } else if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      data?.message ||
      `Request gagal dengan status ${response.status}`;

    throw new Error(message);
  }

  return data as T;
}

// Method HTTP yang bisa digunakan seluruh halaman
export const api = {
  get<T>(endpoint: string): Promise<T> {
    return request<T>(endpoint, {
      method: "GET",
    });
  },

  post<T>(endpoint: string, body?: unknown): Promise<T> {
    return request<T>(endpoint, {
      method: "POST",
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    });
  },

  put<T>(endpoint: string, body?: unknown): Promise<T> {
    return request<T>(endpoint, {
      method: "PUT",
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    });
  },

  delete<T>(endpoint: string): Promise<T> {
    return request<T>(endpoint, {
      method: "DELETE",
    });
  },
};
