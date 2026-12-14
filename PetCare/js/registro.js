
import { auth, db } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    updateProfile
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    doc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const registerForm = document.getElementById("registerForm");
const registerMessage = document.getElementById("registerMessage");

registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const nombre = document.getElementById("name").value.trim();
    const correo = document.getElementById("email").value.trim();
    const celular = document.getElementById("phone").value.trim();
    const rol = document.getElementById("role").value;
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    registerMessage.textContent = "";

    if (password !== confirmPassword) {
        registerMessage.textContent = "Las contraseñas no coinciden.";
        return;
    }

    if (!["usuario", "proveedor"].includes(rol)) {
        registerMessage.textContent = "Selecciona un tipo de cuenta válido.";
        return;
    }

    const registerButton = registerForm.querySelector("button[type='submit']");
    registerButton.disabled = true;
    registerButton.textContent = "Creando cuenta...";

    try {
        const resultado = await createUserWithEmailAndPassword(
            auth,
            correo,
            password
        );

        const usuario = resultado.user;

        await updateProfile(usuario, {
            displayName: nombre
        });

        await setDoc(doc(db, "usuarios", usuario.uid), {
            uid: usuario.uid,
            nombre: nombre,
            correo: correo,
            celular: celular,
            rol: rol,
            fechaRegistro: serverTimestamp(),
            estado: "activo"
        });

        registerMessage.style.color = "var(--color-success)";
        registerMessage.textContent = "¡Cuenta creada correctamente!";

        setTimeout(() => {
            if (rol === "proveedor") {
                window.location.href = "proveedor/panel.html";
            } else {
                window.location.href = "usuario/inicio.html";
            }
        }, 1200);

    } catch (error) {
        console.error("Error al registrar:", error);

        const mensajes = {
            "auth/email-already-in-use": "Este correo ya tiene una cuenta registrada.",
            "auth/invalid-email": "El correo electrónico no es válido.",
            "auth/weak-password": "La contraseña es demasiado débil.",
            "auth/network-request-failed": "No se pudo conectar. Revisa tu internet."
        };

        registerMessage.textContent =
            mensajes[error.code] || "No fue posible crear la cuenta. Intenta nuevamente.";

    } finally {
        registerButton.disabled = false;
        registerButton.textContent = "Crear cuenta";
    }
});
