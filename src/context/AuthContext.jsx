import { createContext, useContext, useState, useCallback } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('qx_token'))

  const login = useCallback((tok) => {
    localStorage.setItem('qx_token', tok)
    setToken(tok)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('qx_token')
    setToken(null)
  }, [])

  const getUsername = useCallback(() => {
    if (!token) return null
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      return (
        payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ||
        payload.name ||
        payload.sub ||
        null
      )
    } catch { return null }
  }, [token])

  return (
    <AuthContext.Provider value={{ token, isLoggedIn: !!token, login, logout, getUsername }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)