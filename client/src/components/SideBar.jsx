import { useContext, useState } from 'react'
import assets from '../assets/assets'
import { useNavigate } from 'react-router-dom'
import { AuthContext, ChatContext } from '../../context/contexts'

const SideBar = () => {

  const { 
    users, 
    selectedUser, 
    setSelectedUser,
    unseenMessages
  } = useContext(ChatContext);

  const { logout, onlineUsers } = useContext(AuthContext);

  const [input, setInput] = useState("")
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const filteredUsers = input 
    ? users?.filter((user) =>
        user.fullName.toLowerCase().includes(input.toLowerCase())
      )
    : users || [];


  return (
    <div className={`bg-[#8185B2]/10 h-full p-5 rounded-r-xl overflow-y-scroll text-white ${selectedUser ? "max-md:hidden" : ''}`}>
      
      {/* HEADER */}
      <div className='pb-5'>
        <div className='flex justify-between items-center'>
          <img src={assets.convonew} alt="ConvoX" className="h-10 object-contain" />

          <div className="relative py-2">
            <button type="button" aria-label="Account menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
              <img src={assets.menu_icon} alt="" className="max-h-5" />
            </button>
            {menuOpen && <div className="absolute top-full right-0 z-20 w-32 p-4 rounded-md bg-[#282142] border border-gray-600">
              <button onClick={() => navigate("/profile")} className="text-sm">Edit Profile</button>
              <hr className="my-2 border-gray-500" />
              <button onClick={logout} className="text-sm">Logout</button>
            </div>}
          </div>
        </div>

        {/* SEARCH */}
        <div className='bg-[#282142] rounded-full flex items-center gap-2 py-3 px-4 mt-5'>
          <img src={assets.search_icon} className='w-3'/>
          <input 
            onChange={(e)=>setInput(e.target.value)}
            className='bg-transparent outline-none text-white text-xs flex-1' 
            placeholder='Search User...' 
          />
        </div>
      </div>

      {/* USERS */}
      <div className='flex flex-col'>
        {filteredUsers.length === 0 && <p className="px-4 py-2 text-sm text-gray-300">{input ? "No matching users." : "No other accounts yet. A new contact will appear here when they sign up."}</p>}
        {filteredUsers.map((user, index) => {

          const isOnline = onlineUsers?.includes(String(user._id))  // 🔥 FIX

          return (
            <div 
              onClick={() => {
                setSelectedUser(user)
              }} 
              key={user._id || index} 
              className={`relative flex items-center gap-2 p-2 pl-4 rounded cursor-pointer ${
                selectedUser?._id === user._id ? 'bg-[#282142]/50' : ''
              }`}
            >
              <img 
                src={user?.profilePic || assets.avatar_icon} 
                className='w-[35px] rounded-full' 
              />

              <div className='flex flex-col leading-5'>
                <p>{user.fullName}</p>

                {isOnline ? (
                  <span className='text-green-400 text-xs'>Online</span>
                ) : (
                  <span className='text-neutral-400 text-xs'>Offline</span>
                )}
              </div>

              {unseenMessages?.[user._id] > 0 && (
                <p className='absolute top-4 right-4 text-xs h-5 w-5 flex items-center justify-center rounded-full bg-violet-500'>
                  {unseenMessages[user._id]}
                </p>
              )}
            </div>
          )
        })}
      </div>

    </div>
  )
}

export default SideBar