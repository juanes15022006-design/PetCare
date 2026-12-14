
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// Configuración del proyecto PetCare
const firebaseConfig = {
    apiKey: "AIzaSyCQyIQjoI5Y4QyvbmvSlTIAMS1w0x9eEzU",
    authDomain: "petcare-ffa22.firebaseapp.com",
    projectId: "petcare-ffa22",
    storageBucket: "petcare-ffa22.firebasestorage.app",
    messagingSenderId: "308216842505",
    appId: "1:308216842505:web:395740c5e18703db366bd8"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Inicializar servicios
const auth = getAuth(app);
const db = getFirestore(app);

// Exportar para utilizarlos en otros archivos
export { app, auth, db };
