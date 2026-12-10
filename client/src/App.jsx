import { useContext } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import ProfilePage from './pages/ProfilePage'
import { Toaster } from 'react-hot-toast'
import { AuthContext } from '../context/contexts'
import { ChatProvider } from '../context/ChatContext'

export default function App() {
  const { authUser, loading } = useContext(AuthContext)
  return (
    <div className="bg-cover bg-center min-h-screen" style={{ backgroundImage: "url('/purplee.jpg')" }}>
      <Toaster />
      {loading ? <p className="p-8 text-center text-white">Loading...</p> : (
        <Routes>
          <Route path="/" element={authUser
            ? <ChatProvider key={authUser._id}><HomePage /></ChatProvider>
            : <Navigate replace to="/login" />} />
          <Route path="/login" element={authUser ? <Navigate replace to="/" /> : <LoginPage />} />
          <Route path="/profile" element={authUser ? <ProfilePage /> : <Navigate replace to="/login" />} />
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes>
      )}
    </div>
  )
}
