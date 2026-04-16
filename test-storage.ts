import { initializeApp } from 'firebase/app';
import { getStorage, ref, uploadString, getDownloadURL } from 'firebase/storage';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import firebaseConfig from './firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
const storage = getStorage(app);
const auth = getAuth(app);

async function testStorage() {
  try {
    console.log("Testing storage...");
    const storageRef = ref(storage, `test/${Date.now()}.txt`);
    console.log("Uploading...");
    
    // Set a timeout to catch hangs
    const uploadPromise = uploadString(storageRef, "test data");
    const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout!")), 5000));
    
    const result = await Promise.race([uploadPromise, timeoutPromise]);
    console.log("Upload successful:", result);
  } catch (e: any) {
    console.error("Upload failed:", e.message);
  }
}

testStorage();
