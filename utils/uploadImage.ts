import type { UploadedImage } from '@/types/storage'
import { fetcher } from '@/utils/apiClient'

/** Envoie une image sur Cloudinary via POST /api/storage et renvoie son URL. */
export async function uploadImageFile(file: File): Promise<string> {
    const formData = new FormData()
    formData.append('file', file)

    // Pas de Content-Type manuel : le navigateur doit poser lui-même la boundary du multipart.
    const uploaded = await fetcher<UploadedImage>('/api/storage', {
        method: 'POST',
        body: formData,
    })

    return uploaded.url
}
