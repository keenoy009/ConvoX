import { useEffect, useRef, useState, useContext } from 'react'
import assets from '../assets/assets'
import { formatMessageTime } from '../lib/utils'
import { AuthContext, ChatContext } from '../../context/contexts'
import { readImage } from '../lib/readImage'
import toast from "react-hot-toast";

const ChatContainer = ({ onShowDetails }) => {

  const { 
    messages, 
    selectedUser, 
    setSelectedUser, 
    sendMessage, 
    deleteMessage
  } = useContext(ChatContext)

  const { authUser, onlineUsers } = useContext(AuthContext)

  const scrollEnd = useRef()
  const [input, setInput] = useState('')

  const [sending, setSending] = useState(false)
  async function handleSendMessage(event) {
    event.preventDefault()
    if (!input.trim() || sending) return
    setSending(true)
    try {
      if (await sendMessage({ text: input.trim() })) setInput(current => current === input ? "" : current)
    } finally { setSending(false) }
  }

  async function handleSendImage(event) {
    const file = event.target.files[0]
    event.target.value = ""
    if (!file || sending) return
    setSending(true)
    try { await sendMessage({ image: await readImage(file) }) }
    catch (error) { toast.error(error.message) }
    finally { setSending(false) }
  }

  useEffect(() => {
    scrollEnd.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  if (!selectedUser) return <div className="hidden md:grid place-items-center text-white/80">Select a contact to start chatting.</div>

  return (
    <div className='h-full overflow-hidden relative backdrop-blur-lg'>

      {/* Header */}
      <div className='flex items-center gap-3 py-3 mx-4 border-b border-stone-500'>
        <img
          src={selectedUser.profilePic || assets.avatar_icon}
          className="w-8 rounded-full"
        />

        <p className='flex-1 text-lg text-white flex items-center gap-2'>
          {selectedUser.fullName}

          {onlineUsers?.includes(String(selectedUser._id)) && (
            <span className="w-2 h-2 rounded-full bg-green-500"></span>
          )}
        </p>

        <button type="button" onClick={onShowDetails} className="md:hidden text-sm text-white">Details</button>
        <button type="button" aria-label="Back to contacts" onClick={() => setSelectedUser(null)} className="md:hidden">
          <img src={assets.arrow_icon} alt="" className="w-7" />
        </button>
      </div>

      {/* Messages */}
      <div className='flex flex-col h-[calc(100%-120px)] overflow-y-scroll p-3 pb-6'>

        {messages?.map((msg) => {

          const isMe = String(msg.senderId) === String(authUser?._id)

          return (
            <div
              key={msg._id}
              className={`group flex ${isMe ? "justify-end" : "justify-start"} mb-4`}
            >

              <div className={`flex items-end gap-2 max-w-[70%] ${isMe ? "flex-row-reverse" : ""}`}>

                {/* Avatar */}
                <img
                  src={
                    isMe
                      ? authUser?.profilePic || assets.avatar_icon
                      : selectedUser.profilePic || assets.avatar_icon
                  }
                  className="w-7 h-7 rounded-full"
                />

                {/* Message */}
                <div className="flex flex-col relative">

                  {/* 🗑 DELETE BUTTON */}
                  {isMe && (
                    <button
                      aria-label="Delete message"
                      onClick={() => deleteMessage(msg._id)} // ❌ removed confirm
                      className="flex md:opacity-0 md:group-hover:opacity-100 focus:opacity-100 items-center justify-center absolute -top-2 right-0 text-xs w-5 h-5 rounded-full bg-red-500 text-white"
                    >
                      ×
                    </button>
                  )}

                  {/* Content */}
                  {msg.image ? (
                    <img
                      src={msg.image}
                      className="max-w-[220px] rounded-lg"
                    />
                  ) : (
                    <div
                      className={`px-3 py-2 rounded-lg text-sm ${
                        isMe
                          ? "bg-purple-500 text-white rounded-br-none"
                          : "bg-gray-300 text-black rounded-bl-none"
                      }`}
                    >
                      {msg.text}
                    </div>
                  )}

                  {/* Time */}
                  <span className="text-[10px] text-gray-400 mt-1">
                    {formatMessageTime(msg.createdAt)}
                  </span>

                </div>
              </div>
            </div>
          )
        })}

        <div ref={scrollEnd}></div>
      </div>

      {/* Input */}
      <form onSubmit={handleSendMessage} className='absolute bottom-0 left-0 right-0 flex items-center gap-3 p-3'>
        <div className='flex-1 flex items-center bg-gray-100/12 px-3 rounded-full'>

          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            type="text"
            placeholder="Send a message"
            className='flex-1 text-sm p-3 outline-none text-white bg-transparent'
          />

          <input
            type="file"
            id='image'
            accept='image/png,image/jpeg,image/gif,image/webp'
            disabled={sending}
            hidden
            onChange={handleSendImage}
          />

          <label htmlFor="image">
            <img src={assets.gallery_icon} className="w-5 mr-2 cursor-pointer" />
          </label>

        </div>

        <button type="submit" aria-label="Send message" disabled={sending}>
          <img src={assets.send_button} alt="" className="w-7 cursor-pointer" />
        </button>
      </form>

    </div>
  )
}

export default ChatContainer