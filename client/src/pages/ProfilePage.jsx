import { useState, useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { readImage } from '../lib/readImage'
import assets from '../assets/assets'
import { AuthContext } from '../../context/contexts'

const ProfilePage = () => {

  const { authUser, updateProfile } = useContext(AuthContext)

  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState(null)
  const navigate = useNavigate()

  const [name, setName] = useState(authUser?.fullName || "")
  const [bio, setBio] = useState(authUser?.bio || "")

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving) return
    setSaving(true)
    try {
      const saved = await updateProfile({ fullName: name, bio, ...(preview && { profilePic: preview }) })
      if (saved) navigate('/')
    } finally { setSaving(false) }
  }

  async function chooseImage(event) {
    const file = event.target.files[0]
    if (!file) return
    try { setPreview(await readImage(file)) } catch (error) { toast.error(error.message) }
  }

  return (
    <div className='min-h-screen bg-cover bg-no-repeat flex items-center justify-center'>
      
      <div className='w-5/6 max-w-2xl backdrop-blur-2xl text-gray-300 border-2 border-gray-600 flex items-center justify-between max-sm:flex-col-reverse rounded-lg'>
        
        <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-10 flex-1">
          
          <h3 className="text-lg">Profile details</h3>

          <label htmlFor="avatar" className='flex items-center gap-3 cursor-pointer'>
            
            <input 
              type="file" 
              id='avatar' 
              accept='.png, .jpg, .jpeg' 
              hidden
              onChange={chooseImage}
            />

            <img 
              src={preview || authUser.profilePic || assets.avatar_icon}
              alt="avatar"
              className="w-12 h-12 rounded-full"
            />

            <p>Upload profile image</p>

          </label>

          <input 
            onChange={(e)=>setName(e.target.value)} 
            value={name}
            type="text" 
            required 
            placeholder='Your name' 
            className='p-2 border border-gray-500 rounded-md focus:outline-none focus:ring-2 focus:ring-violet-500'
          />

          <textarea 
            onChange={(e)=>setBio(e.target.value)} 
            value={bio}
            placeholder="Write profile bio" 
            required 
            className="p-2 border border-gray-500 rounded-md focus:outline-none focus:ring-2 focus:ring-violet-500" 
            rows={4}
          />

          <button 
            type="submit" disabled={saving}
            className="bg-gradient-to-r from-purple-400 to-violet-600 text-white p-2 rounded-full text-lg cursor-pointer">
            Save
          </button>
        </form>

     <img
  src={authUser?.profilePic || assets.convonobg}
  alt="logo"
  className="w-64 object-contain mx-auto max-sm:mt-10"
/>

      </div>
    </div>
  )
}

export default ProfilePage