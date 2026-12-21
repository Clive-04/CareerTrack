"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import ConfirmModal from "@/components/ConfirmModal";
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
  type ApiUser,
} from "@/lib/api";

type AuthContextValue = {
  user: ApiUser | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    firstName: string,
    lastName: string,
  ) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showLogoutConfirmation, setShowLogoutConfirmation] = useState(false);

  useEffect(() => {
    let active = true;
    // Remove tokens created by older CareerTrack builds. Authentication now
    // lives only in an HttpOnly cookie that JavaScript cannot read.
    window.localStorage.removeItem("careertrack.auth.token");
    getCurrentUser()
      .then((session) => {
        if (!active) return;
        setUser(session.user);
        setToken(session.csrf_token);
      })
      .catch(() => {
        if (!active) return;
        setToken(null);
        setUser(null);
      })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, []);

  async function login(email: string, password: string) {
    const result = await loginRequest(email, password);
    setToken(result.csrf_token);
    setUser(result.user);
  }

  async function register(
    email: string,
    password: string,
    firstName: string,
    lastName: string,
  ) {
    await registerRequest(email, password, firstName, lastName);
    await login(email, password);
  }

  function logout() {
    setShowLogoutConfirmation(true);
  }

  async function confirmLogout() {
    setShowLogoutConfirmation(false);
    try {
      if (token) await logoutRequest(token);
    } finally {
      setToken(null);
      setUser(null);
      window.location.replace("/");
    }
  }

  return (
    <AuthContext.Provider
      value={{ user, token, isLoading, login, register, logout }}
    >
      {children}

      <ConfirmModal
        open={showLogoutConfirmation && user !== null}
        title="Log out of CareerTrack?"
        description="You will need to sign in again to access your workspace."
        confirmLabel="Log out"
        onCancel={() => setShowLogoutConfirmation(false)}
        onConfirm={confirmLogout}
      />
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
