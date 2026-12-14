
import { auth, db } from "./firebase.js";

import {
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const correo = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginMessage.textContent = "";

    const loginButton = loginForm.querySelector("button[type='submit']");
    loginButton.disabled = true;
    loginButton.textContent = "Ingresando...";

    try {
        const resultado = await signInWithEmailAndPassword(
            auth,
            correo,
            password
        );

        const usuario = resultado.user;

        const referencia = doc(db, "usuarios", usuario.uid);
        const documento = await getDoc(referencia);

        if (!documento.exists()) {
            await signOut(auth);
            throw new Error("No encontramos el perfil de esta cuenta.");
        }

        const datos = documento.data();

        if (datos.rol === "admin") {
            window.location.href = "admin/panel.html";

        } else if (datos.rol === "proveedor") {
            window.location.href = "proveedor/panel.html";

        } else if (datos.rol === "usuario") {
            window.location.href = "usuario/inicio.html";

        } else {
            await signOut(auth);
            throw new Error("Esta cuenta no tiene un rol autorizado.");
        }

    } catch (error) {
        console.error("Error al iniciar sesión:", error);

        const mensajes = {
            "auth/invalid-credential": "Correo o contraseña incorrectos.",
            "auth/user-disabled": "Esta cuenta está deshabilitada.",
            "auth/too-many-requests": "Demasiados intentos. Intenta más tarde.",
            "auth/network-request-failed": "Revisa tu conexión a internet."
        };

        loginMessage.textContent =
            mensajes[error.code] || error.message || "No fue posible iniciar sesión.";

    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Iniciar sesión";
    }
});
