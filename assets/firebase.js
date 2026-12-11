import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import {getAuth} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import {getFirestore} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';
const app=initializeApp({apiKey:"AIzaSyAU0rcv98uhFUKuAJ5UtvgGtCkmT8xQFSU",authDomain:"cfinder-140f1.firebaseapp.com",projectId:"cfinder-140f1",storageBucket:"cfinder-140f1.firebasestorage.app",messagingSenderId:"673233180582",appId:"1:673233180582:web:32d54834d5dd2c977c2167"});
export const auth=getAuth(app),db=getFirestore(app),adminUid="JaPWfDz70pVOeiGeCamhT8ueMHq1";
