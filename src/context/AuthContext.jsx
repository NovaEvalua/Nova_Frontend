import { useState, useEffect } from "react";
import { AuthContext } from "./AuthContextValue";

// Context definido en AuthContextValue.js

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const storedUserRaw = localStorage.getItem("user");
    if (storedUserRaw) {
      try {
        const storedUser = JSON.parse(storedUserRaw);
        setUser(storedUser);
      } catch (e) {
        void e;
      }
    }
  }, []);

  // Accepts backend response { access_token, user }
  const login = (resp) => {
    const token = resp?.access_token || resp?.token;
    const userData = resp?.user || resp;
    if (userData) {
      localStorage.setItem("user", JSON.stringify(userData));
      setUser(userData);
    }
    if (token) {
      localStorage.setItem("access_token", token);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("user");
    localStorage.removeItem("access_token");
    window.location.href = "/";
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
