import { uploadBytesResumable, ref, getDownloadURL, deleteObject } from 'firebase/storage';
import { logStorageError } from './errorLogger';
import { storage } from './firebase';

export async function uploadPetPhoto(uid: string, petId: string, file: File): Promise<string> {
  try {
    if (file.size > 5 * 1024 * 1024) throw new Error('File size exceeds 5MB limit');
    if (!file.type.startsWith('image/')) throw new Error('Only image files are allowed');

    const timestamp = Date.now();
    const storageRef = ref(storage, `pet_photos/${uid}/${petId}/${timestamp}_${file.name}`);
    const snapshot = await uploadBytesResumable(storageRef, file);
    return await getDownloadURL(snapshot.ref);
  } catch (error: any) {
    await logStorageError(error, `pet_photos/${uid}/${petId}`);
    throw error;
  }
}

export async function uploadVerificationDoc(
  uid: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  try {
    if (file.size > 10 * 1024 * 1024) throw new Error('File size exceeds 10MB limit');
    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      throw new Error('Only image or PDF files are allowed');
    }

    const timestamp = Date.now();
    const storageRef = ref(storage, `verification_docs/${uid}/${timestamp}_${file.name}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    return new Promise((resolve, reject) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          if (onProgress) {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            onProgress(progress);
          }
        },
        async (error) => {
          await logStorageError(error, `verification_docs/${uid}`);
          reject(error);
        },
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(downloadURL);
        }
      );
    });
  } catch (error: any) {
    await logStorageError(error, `verification_docs/${uid}`);
    throw error;
  }
}

export async function deletePetPhoto(photoUrl: string): Promise<void> {
  try {
    const storageRef = ref(storage, photoUrl);
    await deleteObject(storageRef);
  } catch (error: any) {
    console.warn('Failed to delete pet photo, it might have been deleted already.', error);
    await logStorageError(error, photoUrl);
  }
}
