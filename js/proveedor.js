
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    doc,
    getDoc,
    setDoc,
    serverTimestamp,
    collection,
    getDocs,
    query,
    where,
    orderBy,
    updateDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// Elementos del panel
const providerName = document.getElementById("providerName");
const logoutButton = document.getElementById("logoutButton");

// Elementos del perfil comercial
const businessForm = document.getElementById("businessForm");
const businessMessage = document.getElementById("businessMessage");

// Elementos de gestión de solicitudes
const providerRequestsList = document.getElementById("providerRequestsList");
const requestTabs = document.querySelectorAll(".request-tab");
const requestsTitle = document.getElementById("requestsTitle");

// Estado de la pestaña seleccionada
let estadoSolicitudActual = "pendiente";

const businessFields = {
    nombre: document.getElementById("businessName"),
    categoria: document.getElementById("category"),
    telefono: document.getElementById("phone"),
    direccion: document.getElementById("address"),
    ciudad: document.getElementById("city"),
    precioDesde: document.getElementById("price"),
    descripcion: document.getElementById("description"),
    servicios: document.getElementById("services"),
    disponibilidad: document.getElementById("availability")
};

let proveedorActual = null;

// Verificar autenticación y rol
onAuthStateChanged(auth, async (usuario) => {

    if (!usuario) {
        window.location.href = "../login.html";
        return;
    }

    try {
        const referenciaUsuario = doc(db, "usuarios", usuario.uid);
        const documentoUsuario = await getDoc(referenciaUsuario);

        if (!documentoUsuario.exists()) {
            await signOut(auth);
            window.location.href = "../login.html";
            return;
        }

        const datosUsuario = documentoUsuario.data();

        if (datosUsuario.rol !== "proveedor") {
            await signOut(auth);
            window.location.href = "../login.html";
            return;
        }

        proveedorActual = usuario;

        if (providerName) {
            providerName.textContent = datosUsuario.nombre;
        }

        if (providerRequestsList) {
            await cargarSolicitudes("pendiente");
        }

        // Cargar perfil comercial si estamos en esa página
        if (businessForm) {
            await cargarPerfil();
        }

    } catch (error) {
        console.error("Error al verificar proveedor:", error);

        if (providerName) {
            providerName.textContent = "Proveedor";
        }

        if (businessMessage) {
            businessMessage.textContent = "No fue posible cargar la información.";
        }
    }

});

// Recuperar información del negocio
async function cargarPerfil() {

    const referencia = doc(db, "proveedores", proveedorActual.uid);
    const documento = await getDoc(referencia);

    if (!documento.exists()) {
        return;
    }

    const datos = documento.data();

    businessFields.nombre.value = datos.nombre || "";
    businessFields.categoria.value = datos.categoria || "";
    businessFields.telefono.value = datos.telefono || "";
    businessFields.direccion.value = datos.direccion || "";
    businessFields.ciudad.value = datos.ciudad || "";
    businessFields.precioDesde.value = datos.precioDesde ?? "";
    businessFields.descripcion.value = datos.descripcion || "";
    businessFields.servicios.value = datos.servicios || "";
    businessFields.disponibilidad.value =
        datos.disponibilidad || "Disponible";
}

// Guardar información comercial
    if (businessForm) {

    businessForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        if (!proveedorActual) {
            businessMessage.textContent = "Debes iniciar sesión nuevamente.";
            return;
        }

        const boton = businessForm.querySelector("button[type='submit']");

        boton.disabled = true;
        boton.textContent = "Guardando...";

        const datosNegocio = {
            uid: proveedorActual.uid,
            nombre: businessFields.nombre.value.trim(),
            categoria: businessFields.categoria.value,
            telefono: businessFields.telefono.value.trim(),
            direccion: businessFields.direccion.value.trim(),
            ciudad: businessFields.ciudad.value.trim(),
            precioDesde: businessFields.precioDesde.value === ""
                ? null
                : Number(businessFields.precioDesde.value),
            descripcion: businessFields.descripcion.value.trim(),
            servicios: businessFields.servicios.value.trim(),
            disponibilidad: businessFields.disponibilidad.value,
            actualizadoEn: serverTimestamp()
        };

        try {

            const referenciaNegocio = doc(db, "proveedores", proveedorActual.uid);
const negocioExistente = await getDoc(referenciaNegocio);

    if (!negocioExistente.exists()) {
        datosNegocio.estado = "pendiente";
    }

    await setDoc(
        referenciaNegocio,
        datosNegocio,
        { merge: true }
    );

            businessMessage.textContent =
                "¡Información del negocio guardada correctamente!";

            businessMessage.style.color = "var(--color-success)";

        } catch (error) {

            console.error("Error al guardar negocio:", error);

            businessMessage.textContent =
                "No fue posible guardar la información. Intenta nuevamente.";

            businessMessage.style.color = "var(--color-danger)";

        } finally {

            boton.disabled = false;
            boton.textContent = "Guardar información";

        }

    });

}

// Cargar solicitudes recibidas por el proveedor
async function cargarSolicitudes(estado) {
    if (!proveedorActual || !providerRequestsList) {
        return;
    }

    estadoSolicitudActual = estado;
    providerRequestsList.innerHTML = "<p>Cargando solicitudes...</p>";

    try {
        const consulta = query(
            collection(db, "solicitudes"),
            where("proveedorId", "==", proveedorActual.uid),
            where("estado", "==", estado)
        );

        const resultado = await getDocs(consulta);

        if (resultado.empty) {
            providerRequestsList.innerHTML = `
                <div class="empty-requests">
                    <h3>No hay solicitudes</h3>
                    <p>No tienes solicitudes en esta categoría por ahora.</p>
                </div>
            `;
            return;
        }

        providerRequestsList.innerHTML = "";

        resultado.forEach((documento) => {
            const solicitud = documento.data();

            const tarjeta = document.createElement("article");
            tarjeta.className = "request-card";

            tarjeta.innerHTML = `
                <span class="request-status">${estado}</span>
                <h3>${solicitud.servicio || "Servicio solicitado"}</h3>
                <p><strong>Mascota:</strong> ${solicitud.mascotaNombre || "No especificada"}</p>
                <p><strong>Fecha:</strong> ${solicitud.fechaPreferida || "No especificada"}</p>
                <p><strong>Hora:</strong> ${solicitud.horaPreferida || "No especificada"}</p>
                <p><strong>Observaciones:</strong> ${solicitud.observaciones || "Sin observaciones"}</p>
            `;

            if (estado === "pendiente") {
                const acciones = document.createElement("div");
                acciones.className = "request-actions";

                const aceptarButton = document.createElement("button");
                aceptarButton.type = "button";
                aceptarButton.className = "accept-request-button";
                aceptarButton.textContent = "Aceptar";

                const rechazarButton = document.createElement("button");
                rechazarButton.type = "button";
                rechazarButton.className = "reject-request-button";
                rechazarButton.textContent = "Rechazar";

                aceptarButton.addEventListener("click", () => {
                    actualizarEstadoSolicitud(documento.id, "aceptada");
                });

                rechazarButton.addEventListener("click", () => {
                    actualizarEstadoSolicitud(documento.id, "rechazada");
                });

                acciones.appendChild(aceptarButton);
                acciones.appendChild(rechazarButton);
                tarjeta.appendChild(acciones);
            }

            providerRequestsList.appendChild(tarjeta);
        });

    } catch (error) {
        console.error("Error al cargar solicitudes:", error);
        providerRequestsList.innerHTML = `
            <div class="empty-requests">
                <p>No fue posible cargar las solicitudes.</p>
            </div>
        `;
    }
}

// Actualizar el estado de una solicitud
async function actualizarEstadoSolicitud(solicitudId, nuevoEstado) {
    const confirmar = window.confirm(
        `¿Estás seguro de que deseas ${nuevoEstado} esta solicitud?`
    );

    if (!confirmar) {
        return;
    }

    try {
        await updateDoc(doc(db, "solicitudes", solicitudId), {
            estado: nuevoEstado,
            actualizadoEn: serverTimestamp()
        });

        alert(
            nuevoEstado === "aceptada"
                ? "¡Solicitud aceptada correctamente!"
                : "Solicitud rechazada correctamente."
        );

        await cargarSolicitudes(estadoSolicitudActual);

    } catch (error) {
        console.error("Error al actualizar solicitud:", error);
        alert("No fue posible actualizar la solicitud. Intenta nuevamente.");
    }
}

// Cambiar entre las pestañas de solicitudes
requestTabs.forEach((tab) => {
    tab.addEventListener("click", async () => {
        const nuevoEstado = tab.dataset.status;

        requestTabs.forEach((pestana) => {
            pestana.classList.remove("active");
        });

        tab.classList.add("active");

        if (requestsTitle) {
            const titulos = {
                pendiente: "Solicitudes por responder",
                aceptada: "Solicitudes aceptadas",
                rechazada: "Solicitudes rechazadas"
            };

            requestsTitle.textContent = titulos[nuevoEstado];
        }

        await cargarSolicitudes(nuevoEstado);
    });
});



// Cerrar sesión
if (logoutButton) {

    logoutButton.addEventListener("click", async () => {

        try {
            await signOut(auth);
            window.location.href = "../login.html";

        } catch (error) {
            console.error("Error al cerrar sesión:", error);
            alert("No fue posible cerrar sesión. Intenta nuevamente.");
        }

    });

}
