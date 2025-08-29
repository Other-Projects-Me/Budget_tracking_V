// import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
// import { login as apiLogin, logout as apiLogout, TOKEN_STORAGE_KEY } from "../services/apiService";

// // Minimal JWT payload decoder (no signature verification; client-side only)
// function decodeJwtPayload(token = "") {
//   try {
//     const parts = token.split(".");
//     if (parts.length < 2) return null;
//     const base64Url = parts[1];
//     const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
//     const json = decodeURIComponent(
//       atob(base64)
//         .split("")
//         .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
//         .join("")
//     );
//     const payload = JSON.parse(json);
//     // Normalize to expected shape: { id, name, role }
//     // ASP.NET Core typically emits: nameid (for ClaimTypes.NameIdentifier), unique_name (for ClaimTypes.Name), role (for ClaimTypes.Role)
//     const rawId = payload.nameid ?? payload.sub ?? payload.id ?? payload.userId ?? null;
//     const id = typeof rawId === "string" && /^\d+$/.test(rawId) ? Number(rawId) : rawId;
//     const name = payload.unique_name ?? payload.name ?? payload.username ?? payload.email ?? null;
//     const role = payload.role ?? (Array.isArray(payload.roles) ? payload.roles[0] : null);
//     return { id, name, role, raw: payload };
//   } catch (e) {
//     return null;
//   }
// }

// export const AuthContext = createContext({
//   user: null,
//   token: null,
//   isAuthenticated: false,
//   isLoading: true,
//   login: async (_email, _password) => ({ success: false }),
//   logout: () => {},
// });

// export function AuthProvider({ children }) {
//   const [user, setUser] = useState(null);
//   const [token, setToken] = useState(null);
//   const [isLoading, setIsLoading] = useState(true);

//   // Rehydrate session on mount
//   //   useEffect(() => {
//   //     let cancelled = false
//   //     const init = () => {
//   //       try {
//   //         const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY)
//   //         console.log('[Auth] stored token?', Boolean(storedToken))
//   //         if (storedToken) {
//   //           const decoded = decodeJwtPayload(storedToken)
//   //           console.log('[Auth] decoded payload:', decoded)
//   //           if (decoded) {
//   //             if (!cancelled) {
//   //               setToken(storedToken)
//   //               setUser({ id: decoded.id, name: decoded.name, role: decoded.role })
//   //             }
//   //           } else {
//   //             // Bad token in storage — clear it
//   //             localStorage.removeItem(TOKEN_STORAGE_KEY)
//   //           }
//   //         }
//   //       } catch (e) {
//   //         console.warn('[Auth] init error:', e)
//   //       } finally {
//   //         if (!cancelled) setIsLoading(false)
//   //       }
//   //     }
//   //     init()
//   //     return () => { cancelled = true }
//   //   }, [])

//   // Rehydrate session on mount - Gem
//   useEffect(() => {
//     let cancelled = false;
//     const init = () => {
//       try {
//         const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);

//         // --- DIAGNOSTIC LOG 1 ---
//         // This will show us the raw token string from your browser's storage.
//         console.log("1. Raw token from storage:", storedToken);

//         if (storedToken) {
//           const decoded = decodeJwtPayload(storedToken);

//           // --- DIAGNOSTIC LOG 2 ---
//           // This will show us what the decoding function returns.
//           // If it's null or has null properties, the problem is in the decoder.
//           console.log("2. Decoded payload:", decoded);

//           // Check if decoding was successful and produced a valid user object
//           if (decoded && decoded.id && decoded.role) {
//             if (!cancelled) {
//               setToken(storedToken);
//               setUser({ id: decoded.id, name: decoded.name, role: decoded.role });
//             }
//           } else {
//             // If decoding fails, log it and clear the bad token
//             console.warn("[Auth] Decoding failed or payload was invalid. Clearing stored token.");
//             localStorage.removeItem(TOKEN_STORAGE_KEY);
//           }
//         }
//       } catch (e) {
//         console.warn("[Auth] An error occurred during auth initialization:", e);
//       } finally {
//         if (!cancelled) setIsLoading(false);
//       }
//     };
//     init();
//     return () => {
//       cancelled = true;
//     };
//   }, []);

//   const login = useCallback(async (email, password) => {
//     try {
//       if (!email || !password) {
//         return { success: false, message: "Please provide both email and password." };
//       }
//       const { token: newToken } = await apiLogin(email, password);
//       if (!newToken) {
//         return { success: false, message: "Login failed. Invalid server response." };
//       }
//       const decoded = decodeJwtPayload(newToken);
//       if (!decoded) {
//         return { success: false, message: "Invalid token received." };
//       }
//       setToken(newToken);
//       setUser({ id: decoded.id, name: decoded.name, role: decoded.role });
//       return { success: true };
//     } catch (err) {
//       const message = err?.message || "Login failed. Please try again.";
//       return { success: false, message };
//     }
//   }, []);

//   const logout = useCallback(() => {
//     try {
//       apiLogout();
//     } catch {}
//     setUser(null);
//     setToken(null);
//   }, []);

//   const value = useMemo(
//     () => ({
//       user,
//       token,
//       isAuthenticated: Boolean(user && token),
//       isLoading,
//       login,
//       logout,
//     }),
//     [user, token, isLoading, login, logout]
//   );

//   return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
// }

// export function useAuth() {
//   return useContext(AuthContext);
// }

//--------------------------------------GET-----------------------------------//

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { login as apiLogin, logout as apiLogout, TOKEN_STORAGE_KEY } from "../services/apiService";

/**
 * Decodes a JWT payload without verifying the signature.
 * This is safe for client-side use as the server is the source of truth.
 * @param {string} token The JWT string.
 * @returns {object|null} The decoded payload object or null if invalid.
 */
function decodeJwtPayload(token = "") {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null; // A JWT must have 3 parts

    const payloadJson = atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"));
    const payload = JSON.parse(payloadJson);

    // --- DIAGNOSTIC LOG: Show the raw, undecoded payload ---
    console.log("Raw JWT Payload:", payload);

    // Normalize claims to a consistent user object shape.
    // ASP.NET Core's default JWT claims are URLs, which we need to look for.
    const id = payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"] ?? payload.nameid ?? payload.sub ?? null;
    const name = payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"] ?? payload.unique_name ?? payload.name ?? null;
    const role = payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ?? payload.role ?? null;

    return { id, name, role };
  } catch (e) {
    console.error("Failed to decode JWT:", e);
    return null;
  }
}

export const AuthContext = createContext({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,
  login: async (_email, _password) => ({ success: false }),
  logout: () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const init = () => {
      try {
        const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
        console.log("1. Raw token from storage:", storedToken);

        if (storedToken) {
          const decodedUser = decodeJwtPayload(storedToken);
          console.log("2. Decoded user object:", decodedUser);

          if (decodedUser && decodedUser.id && decodedUser.role) {
            if (!cancelled) {
              setToken(storedToken);
              setUser(decodedUser);
            }
          } else {
            console.warn("[Auth] Decoding failed or payload was invalid. Clearing stored token.");
            localStorage.removeItem(TOKEN_STORAGE_KEY);
          }
        }
      } catch (e) {
        console.warn("[Auth] An error occurred during auth initialization:", e);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    try {
      const { token: newToken } = await apiLogin(email, password);
      if (!newToken) throw new Error("Login failed. Invalid server response.");

      const decodedUser = decodeJwtPayload(newToken);
      if (!decodedUser) throw new Error("Invalid token received.");

      setToken(newToken);
      setUser(decodedUser);
      return { success: true };
    } catch (err) {
      const message = err?.message || "Login failed. Please try again.";
      return { success: false, message };
    }
  }, []);

  const logout = useCallback(() => {
    apiLogout(); // This just removes the token from localStorage
    setUser(null);
    setToken(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isLoading,
      login,
      logout,
    }),
    [user, token, isLoading, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
