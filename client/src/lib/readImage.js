export function readImage(file) {
  if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file?.type) || file.size > 2 * 1024 * 1024) {
    return Promise.reject(new Error('Choose a JPG, PNG, GIF or WebP image up to 2 MB.'))
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Could not read this image.'))
    reader.readAsDataURL(file)
  })
}
