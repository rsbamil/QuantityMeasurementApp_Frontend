import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import Home      from './pages/Home.jsx'
import Login     from './pages/Login.jsx'
import Register  from './pages/Register.jsx'
import History   from './pages/History.jsx'
import NotFound  from './components/NotFound.jsx'
import './App.css'

/* Ambient background — rendered once, fixed behind everything */
function AmbientBg() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Top-center glow blob */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[600px]"
        style={{ background: 'radial-gradient(ellipse, rgba(147,51,234,0.13) 0%, transparent 65%)' }}
      />
      {/* Bottom accent glow */}
      <div
        className="absolute bottom-0 right-0 w-[500px] h-[400px]"
        style={{ background: 'radial-gradient(ellipse at 80% 100%, rgba(147,51,234,0.06) 0%, transparent 65%)' }}
      />
      {/* Star-field dots */}
      {[
        [15, 20, false], [72,  8, true],  [40, 65, false],
        [88, 55, true],  [5,  80, false], [55, 92, false],
        [30, 45, true],  [80, 30, false], [20, 70, true],
        [60, 15, false], [92, 42, true],  [10, 50, false],
      ].map(([x, y, big], i) => (
        <div
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            width:  big ? '2px' : '1px',
            height: big ? '2px' : '1px',
            background: i % 2 === 0 ? 'rgba(192,132,252,0.45)' : 'rgba(255,255,255,0.18)',
          }}
        />
      ))}
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AmbientBg />
      <div className="relative z-10">
        <Routes>
          <Route path="/"         element={<Home />} />
          <Route path="/login"    element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/history"  element={<History />} />
          <Route path="*"         element={<NotFound />} />
        </Routes>
      </div>
    </AuthProvider>
  )
}