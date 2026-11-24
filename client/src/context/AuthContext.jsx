import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiFetch, clearSession, getToken } from "../services/api";

const AuthContext = createContext(null);

export function homePathForRole(role) {
  if (role === "tutor") return "/tutor";
  if (role === "admin") return "/admin";
  return "/student";
}

function readStoredUser() {
  if (!getToken()) return null;

  try {
    const storedUser = JSON.parse(localStorage.getItem("user"));

    if (
      !storedUser?.id ||
      !["student", "tutor", "admin"].includes(storedUser.role)
    ) {
      return null;
    }

    return storedUser;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  // true while we confirm the stored token with the server
  const [loading, setLoading] = useState(Boolean(getToken()));

  const login = useCallback((token, userData) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
  }, []);

  const updateUser = useCallback(
    (userData) => {
      if (
        !user ||
        userData?.id !== user.id ||
        userData?.role !== user.role
      ) {
        throw new Error("The server returned an unexpected account profile.");
      }

      const updatedUser = {
        ...user,
        ...userData,
      };

      localStorage.setItem("user", JSON.stringify(updatedUser));
      setUser(updatedUser);
    },
    [user],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // clear locally even if the server call fails
    }
    clearSession();
    setUser(null);
  }, []);

  // Re-check the token on first load so a stale session is not trusted
  useEffect(() => {
    if (!getToken()) return;
    apiFetch("/auth/me")
      .then((data) => {
        const currentUser = data?.user;

        if (
          !currentUser?.id ||
          !["student", "tutor", "admin"].includes(currentUser.role)
        ) {
          throw new Error("Invalid authenticated profile response.");
        }

        localStorage.setItem("user", JSON.stringify(currentUser));
        setUser(currentUser);
      })
      .catch(() => {
        clearSession();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  // api.js fires this when any request gets a 401
  useEffect(() => {
    function handleExpired() {
      clearSession();
      setUser(null);
    }
    window.addEventListener("auth:expired", handleExpired);
    return () => window.removeEventListener("auth:expired", handleExpired);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      logout,
      updateUser,
      isAuthenticated: Boolean(user),
    }),
    [user, loading, login, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
