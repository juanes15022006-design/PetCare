
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    doc,
    getDoc,
    collection,
    addDoc,
    getDocs,
    serverTimestamp,
    query,
    where,
    updateDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// Elementos generales
const userName = document.getElementById("userName");
const logoutButton = document.getElementById("logoutButton");

// Elementos del perfil del usuario
const userProfileForm = document.getElementById("userProfileForm");
const profileName = document.getElementById("profileName");
const profileEmail = document.getElementById("profileEmail");
const profilePhone = document.getElementById("profilePhone");
const profileMessage = document.getElementById("profileMessage");

// Elementos de solicitudes del usuario
const userRequestsList = document.getElementById("userRequestsList");
const userRequestTabs = document.querySelectorAll(".request-tab");
const userRequestsTitle = document.getElementById("userRequestsTitle");

let estadoSolicitudUsuario = "pendiente";

// Elementos de mascotas
const petForm = document.getElementById("petForm");
const petFormContainer = document.getElementById("petFormContainer");
const showPetForm = document.getElementById("showPetForm");
const cancelPetForm = document.getElementById("cancelPetForm");
const petsList = document.getElementById("petsList");
const petMessage = document.getElementById("petMessage");

// Elementos de búsqueda
const providersList = document.getElementById("providersList");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const searchButton = document.getElementById("searchButton");

// Elementos del formulario de solicitudes
const requestFormContainer = document.getElementById("requestFormContainer");
const serviceRequestForm = document.getElementById("serviceRequestForm");
const selectedProviderId = document.getElementById("selectedProviderId");
const selectedProviderName = document.getElementById("selectedProviderName");
const requestPet = document.getElementById("requestPet");
const requestMessage = document.getElementById("requestMessage");
const cancelRequest = document.getElementById("cancelRequest");

let mascotasParaSolicitud = [];

// Usuario autenticado
let usuarioActual = null;

// Proveedores disponibles
let proveedoresDisponibles = [];

// Verificar sesión
onAuthStateChanged(auth, async (usuario) => {
    if (!usuario) {
        window.location.href = "../login.html";
        return;
    }

    try {
        const referencia = doc(db, "usuarios", usuario.uid);
        const documento = await getDoc(referencia);

        if (!documento.exists()) {
            await signOut(auth);
            window.location.href = "../login.html";
            return;
        }

        const datos = documento.data();

        if (datos.rol !== "usuario") {
            await signOut(auth);
            window.location.href = "../login.html";
            return;
        }

        usuarioActual = usuario;

        if (userProfileForm) {
            profileName.value = datos.nombre || "";
            profileEmail.value = datos.correo || usuario.email || "";
            profilePhone.value = datos.celular || "";
        }

        if (userName) {
            userName.textContent = datos.nombre.split(" ")[0];
        }

        if (petsList) {
            await cargarMascotas();
        }

        if (providersList) {
            await cargarProveedores();
            await cargarMascotasParaSolicitud();
        }

        if (userRequestsList) {
            await cargarSolicitudesUsuario("pendiente");
        }

    } catch (error) {
        console.error("Error al cargar el usuario:", error);

        if (userName) {
            userName.textContent = "bienvenido";
        }

        if (petsList) {
            petsList.textContent = "No fue posible cargar las mascotas.";
        }

        if (providersList) {
            providersList.textContent = "No fue posible cargar los proveedores.";
        }
    }
});

// Mostrar formulario de mascotas
if (showPetForm) {
    showPetForm.addEventListener("click", () => {
        petFormContainer.hidden = false;
        petFormContainer.scrollIntoView({ behavior: "smooth" });
    });
}

// Ocultar formulario de mascotas
if (cancelPetForm) {
    cancelPetForm.addEventListener("click", () => {
        petFormContainer.hidden = true;
        petForm.reset();
        petMessage.textContent = "";
    });
}

// Registrar mascota
if (petForm) {
    petForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!usuarioActual) {
            petMessage.textContent = "Debes iniciar sesión nuevamente.";
            return;
        }

        const nombre = document.getElementById("petName").value.trim();
        const especie = document.getElementById("species").value;
        const raza = document.getElementById("breed").value.trim();
        const edad = document.getElementById("age").value;
        const tamano = document.getElementById("size").value;
        const sexo = document.getElementById("sex").value;
        const observaciones = document.getElementById("observations").value.trim();

        const boton = petForm.querySelector("button[type='submit']");

        boton.disabled = true;
        boton.textContent = "Guardando...";

        try {
            await addDoc(collection(db, "mascotas"), {
                propietarioId: usuarioActual.uid,
                nombre,
                especie,
                raza,
                edad: edad === "" ? null : Number(edad),
                tamano,
                sexo,
                observaciones,
                fechaRegistro: serverTimestamp()
            });

            petMessage.textContent = "¡Mascota registrada correctamente!";
            petMessage.style.color = "var(--color-success)";

            petForm.reset();
            petFormContainer.hidden = true;

            await cargarMascotas();

        } catch (error) {
            console.error("Error al registrar mascota:", error);
            petMessage.textContent = "No fue posible guardar la mascota.";
            petMessage.style.color = "var(--color-danger)";

        } finally {
            boton.disabled = false;
            boton.textContent = "Guardar mascota";
        }
    });
}

// Consultar mascotas del propietario
async function cargarMascotas() {
    petsList.innerHTML = "<p>Cargando mascotas...</p>";

    try {
        const referencia = collection(db, "mascotas");

        const consulta = query(
            referencia,
            where("propietarioId", "==", usuarioActual.uid)
        );

        const resultado = await getDocs(consulta);

        petsList.innerHTML = "";

        if (resultado.empty) {
            petsList.innerHTML = `
                <div class="empty-state">
                    <h3>Aún no tienes mascotas registradas</h3>
                    <p>Agrega tu primera mascota para comenzar.</p>
                </div>
            `;
            return;
        }

        resultado.forEach((documento) => {
            const mascota = documento.data();

            const tarjeta = document.createElement("article");
            tarjeta.className = "pet-card";

            const icono = mascota.especie === "Gato" ? "🐱" : "🐶";

            const detalles = [
                mascota.raza ? `Raza: ${mascota.raza}` : "",
                mascota.edad !== null ? `Edad: ${mascota.edad} años` : "",
                mascota.tamano ? `Tamaño: ${mascota.tamano}` : "",
                mascota.sexo ? `Sexo: ${mascota.sexo}` : ""
            ].filter(Boolean);

            const titulo = document.createElement("h3");
            titulo.textContent = `${icono} ${mascota.nombre}`;

            const tipo = document.createElement("p");
            tipo.textContent = mascota.especie;

            const informacion = document.createElement("p");
            informacion.textContent = detalles.join(" · ");

            tarjeta.append(titulo, tipo, informacion);

            if (mascota.observaciones) {
                const nota = document.createElement("p");
                nota.textContent = `Observaciones: ${mascota.observaciones}`;
                tarjeta.appendChild(nota);
            }

            petsList.appendChild(tarjeta);
        });

    } catch (error) {
        console.error("Error al consultar mascotas:", error);
        petsList.innerHTML = "<p>No fue posible consultar tus mascotas.</p>";
    }
}

// Consultar proveedores activos
async function cargarProveedores() {
    providersList.innerHTML = "<p>Cargando proveedores...</p>";

    try {
        const referencia = collection(db, "proveedores");

        const consulta = query(
            referencia,
            where("estado", "==", "activo")
        );

        const resultado = await getDocs(consulta);

        proveedoresDisponibles = resultado.docs.map((documento) => ({
            id: documento.id,
            ...documento.data()
        }));

        mostrarProveedores(proveedoresDisponibles);

    } catch (error) {
        console.error("Error al consultar proveedores:", error);
        providersList.innerHTML = `
            <p>No fue posible cargar los proveedores. Intenta nuevamente.</p>
        `;
    }
}

// Mostrar proveedores en pantalla
function mostrarProveedores(proveedores) {
    providersList.innerHTML = "";

    if (proveedores.length === 0) {
        providersList.innerHTML = `
            <div class="empty-state">
                <h3>No encontramos proveedores</h3>
                <p>Intenta cambiar los filtros de búsqueda.</p>
            </div>
        `;
        return;
    }

    proveedores.forEach((proveedor) => {
        const tarjeta = document.createElement("article");
        tarjeta.className = "provider-card";

        const titulo = document.createElement("h3");
        titulo.textContent = proveedor.nombre || "Negocio sin nombre";

        const categoria = document.createElement("p");
        categoria.textContent = proveedor.categoria || "Servicio para mascotas";

        const ubicacion = document.createElement("p");
        ubicacion.textContent = `${proveedor.ciudad || ""} ${proveedor.direccion || ""}`.trim();

        const descripcion = document.createElement("p");
        descripcion.textContent = proveedor.descripcion || "Sin descripción disponible.";

        const servicios = document.createElement("p");
        servicios.textContent = proveedor.servicios
            ? `Servicios: ${proveedor.servicios}`
            : "";

        const precio = document.createElement("p");
        precio.textContent = proveedor.precioDesde !== null &&
            proveedor.precioDesde !== undefined
            ? `Desde: $${Number(proveedor.precioDesde).toLocaleString("es-CO")}`
            : "Precio por consultar";

        const disponibilidad = document.createElement("p");
        disponibilidad.textContent = proveedor.disponibilidad || "Disponibilidad por consultar";

        tarjeta.append(
            titulo,
            categoria,
            ubicacion,
            descripcion,
            servicios,
            precio,
            disponibilidad
        );
        const solicitarButton = document.createElement("button");

            solicitarButton.type = "button";
            solicitarButton.className = "primary-button request-provider-button";
            solicitarButton.textContent = "Solicitar servicio";
            solicitarButton.dataset.providerId = proveedor.id;

tarjeta.appendChild(solicitarButton);

        if (proveedor.telefono) {
            const contacto = document.createElement("a");
            contacto.href = `tel:${proveedor.telefono}`;
            contacto.textContent = "Contactar proveedor";
            contacto.className = "primary-btn";
            tarjeta.appendChild(contacto);
        }

        providersList.appendChild(tarjeta);
    });
}

// Filtrar proveedores por nombre, ciudad o categoría
function filtrarProveedores() {
    const texto = searchInput.value.trim().toLowerCase();
    const categoriaSeleccionada = categoryFilter.value;

    const filtrados = proveedoresDisponibles.filter((proveedor) => {
        const nombre = (proveedor.nombre || "").toLowerCase();
        const ciudad = (proveedor.ciudad || "").toLowerCase();
        const categoria = (proveedor.categoria || "").toLowerCase();
        const servicios = (proveedor.servicios || "").toLowerCase();

        const coincideTexto =
            nombre.includes(texto) ||
            ciudad.includes(texto) ||
            categoria.includes(texto) ||
            servicios.includes(texto);

        const coincideCategoria =
            !categoriaSeleccionada ||
            categoria === categoriaSeleccionada.toLowerCase();

        return coincideTexto && coincideCategoria;
    });

    mostrarProveedores(filtrados);
}

// Eventos de búsqueda
if (searchButton) {
    searchButton.addEventListener("click", filtrarProveedores);
}

if (searchInput) {
    searchInput.addEventListener("input", filtrarProveedores);
}

if (categoryFilter) {
    categoryFilter.addEventListener("change", filtrarProveedores);
}
// Cargar mascotas para el formulario de solicitudes
async function cargarMascotasParaSolicitud() {
    try {
        const referencia = collection(db, "mascotas");

        const consulta = query(
            referencia,
            where("propietarioId", "==", usuarioActual.uid)
        );

        const resultado = await getDocs(consulta);

        mascotasParaSolicitud = resultado.docs.map(documento => ({
            id: documento.id,
            ...documento.data()
        }));

        requestPet.innerHTML = `
            <option value="">Selecciona una mascota</option>
        `;

        mascotasParaSolicitud.forEach(mascota => {
            const opcion = document.createElement("option");
            opcion.value = mascota.id;
            opcion.textContent = mascota.nombre;
            requestPet.appendChild(opcion);
        });

    } catch (error) {
        console.error("Error al cargar mascotas para solicitudes:", error);
    }
}

// Abrir formulario para un proveedor
if (providersList) {
    providersList.addEventListener("click", (event) => {
        const boton = event.target.closest(".request-provider-button");

        if (!boton) return;

        const proveedor = proveedoresDisponibles.find(
            item => item.id === boton.dataset.providerId
        );

        if (!proveedor) return;

        selectedProviderId.value = proveedor.id;
        selectedProviderName.value = proveedor.nombre;

        requestMessage.textContent = "";

        requestFormContainer.hidden = false;
        requestFormContainer.scrollIntoView({ behavior: "smooth" });
    });
}

// Cancelar solicitud
if (cancelRequest) {
    cancelRequest.addEventListener("click", () => {
        serviceRequestForm.reset();
        requestFormContainer.hidden = true;
        requestMessage.textContent = "";
    });

    // Enviar solicitud de servicio a Firestore
if (serviceRequestForm) {
    serviceRequestForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!usuarioActual) {
            requestMessage.textContent = "Debes iniciar sesión nuevamente.";
            return;
        }

        const proveedorId = selectedProviderId.value;
        const mascotaId = requestPet.value;
        const servicio = document.getElementById("requestService").value.trim();
        const fecha = document.getElementById("requestDate").value;
        const hora = document.getElementById("requestTime").value;
        const observaciones = document.getElementById("requestNotes").value.trim();

        const mascotaSeleccionada = mascotasParaSolicitud.find(
            mascota => mascota.id === mascotaId
        );

        if (!proveedorId || !mascotaSeleccionada) {
            requestMessage.textContent = "Selecciona un proveedor y una mascota.";
            return;
        }

        const boton = serviceRequestForm.querySelector("button[type='submit']");

        boton.disabled = true;
        boton.textContent = "Enviando solicitud...";

        try {
            await addDoc(collection(db, "solicitudes"), {
                propietarioId: usuarioActual.uid,
                proveedorId: proveedorId,
                proveedorNombre: selectedProviderName.value,
                mascotaId: mascotaId,
                mascotaNombre: mascotaSeleccionada.nombre,
                servicio: servicio,
                fechaPreferida: fecha,
                horaPreferida: hora,
                observaciones: observaciones,
                estado: "pendiente",
                fechaSolicitud: serverTimestamp()
            });

            requestMessage.style.color = "var(--color-success)";
            requestMessage.textContent =
                "¡Solicitud enviada correctamente! El proveedor podrá revisarla.";

            serviceRequestForm.reset();

        } catch (error) {
            console.error("Error al enviar solicitud:", error);

            requestMessage.style.color = "var(--color-danger)";
            requestMessage.textContent =
                "No fue posible enviar la solicitud. Intenta nuevamente.";

        } finally {
            boton.disabled = false;
            boton.textContent = "Enviar solicitud";
        }
    });
}
}

// Cargar solicitudes realizadas por el usuario
async function cargarSolicitudesUsuario(estado) {
    if (!usuarioActual || !userRequestsList) {
        return;
    }

    estadoSolicitudUsuario = estado;
    userRequestsList.innerHTML = "<p>Cargando solicitudes...</p>";

    try {
        const consulta = query(
            collection(db, "solicitudes"),
            where("propietarioId", "==", usuarioActual.uid),
            where("estado", "==", estado)
        );

        const resultado = await getDocs(consulta);

        if (resultado.empty) {
            userRequestsList.innerHTML = `
                <div class="empty-requests">
                    <h3>No tienes solicitudes</h3>
                    <p>No hay solicitudes en esta categoría por ahora.</p>
                </div>
            `;
            return;
        }

        userRequestsList.innerHTML = "";

        resultado.forEach((documento) => {
            const solicitud = documento.data();

            const tarjeta = document.createElement("article");
            tarjeta.className = "request-card";

            tarjeta.innerHTML = `
                <span class="request-status">${estado}</span>
                <h3>${solicitud.servicio || "Servicio solicitado"}</h3>
                <p><strong>Proveedor:</strong> ${solicitud.proveedorNombre || "No especificado"}</p>
                <p><strong>Mascota:</strong> ${solicitud.mascotaNombre || "No especificada"}</p>
                <p><strong>Fecha:</strong> ${solicitud.fechaPreferida || "No especificada"}</p>
                <p><strong>Hora:</strong> ${solicitud.horaPreferida || "No especificada"}</p>
                <p><strong>Observaciones:</strong> ${solicitud.observaciones || "Sin observaciones"}</p>
            `;

            userRequestsList.appendChild(tarjeta);
        });

    } catch (error) {
        console.error("Error al cargar solicitudes del usuario:", error);

        userRequestsList.innerHTML = `
            <div class="empty-requests">
                <p>No fue posible cargar tus solicitudes.</p>
            </div>
        `;
    }
}

// Cambiar entre las pestañas de solicitudes del usuario
userRequestTabs.forEach((tab) => {
    tab.addEventListener("click", async () => {
        const nuevoEstado = tab.dataset.status;

        userRequestTabs.forEach((pestana) => {
            pestana.classList.remove("active");
        });

        tab.classList.add("active");

        if (userRequestsTitle) {
            const titulos = {
                pendiente: "Solicitudes pendientes",
                aceptada: "Solicitudes aceptadas",
                rechazada: "Solicitudes rechazadas"
            };

            userRequestsTitle.textContent = titulos[nuevoEstado];
        }

        await cargarSolicitudesUsuario(nuevoEstado);
    });
});

 // Actualizar información del perfil
        if (userProfileForm) {
            userProfileForm.addEventListener("submit", async (evento) => {
            evento.preventDefault();

        if (!usuarioActual) {
            return;
        }

        const nombre = profileName.value.trim();
        const celular = profilePhone.value.trim();

        if (!nombre || !celular) {
            profileMessage.textContent = "Completa todos los campos.";
            return;
        }

        try {
            await updateDoc(doc(db, "usuarios", usuarioActual.uid), {
                nombre: nombre,
                celular: celular,
                actualizadoEn: serverTimestamp()
            });

            profileMessage.textContent = "¡Tus datos se actualizaron correctamente!";
            profileMessage.style.color = "green";

            if (userName) {
                userName.textContent = nombre.split(" ")[0];
            }

        } catch (error) {
            console.error("Error al actualizar el perfil:", error);
            profileMessage.textContent = "No fue posible actualizar tus datos.";
            profileMessage.style.color = "red";
        }
    });
}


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
