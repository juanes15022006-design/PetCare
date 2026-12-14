
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    doc,
    getDoc,
    collection,
    getDocs,
    updateDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// ==========================================
// ELEMENTOS GENERALES
// ==========================================

const logoutButton = document.getElementById("logoutButton");

// Usuarios
const usersList = document.getElementById("usersList");
const userSearch = document.getElementById("userSearch");

let usuariosRegistrados = [];

// Proveedores
const providersList = document.getElementById("providersList");
const providerSearch = document.getElementById("providerSearch");

let proveedoresRegistrados = [];

// Categorías
const categoriesList = document.getElementById("categoriesList");

// Reportes
const totalUsuarios = document.getElementById("totalUsuarios");
const totalProveedores = document.getElementById("totalProveedores");
const proveedoresActivos = document.getElementById("proveedoresActivos");
const proveedoresPendientes = document.getElementById("proveedoresPendientes");
const proveedoresRechazados = document.getElementById("proveedoresRechazados");

const totalSolicitudes = document.getElementById("totalSolicitudes");
const solicitudesPendientes = document.getElementById("solicitudesPendientes");
const solicitudesAceptadas = document.getElementById("solicitudesAceptadas");
const solicitudesRechazadas = document.getElementById("solicitudesRechazadas");

// ==========================================
// VERIFICAR PERMISOS DE ADMINISTRADOR
// ==========================================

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

        if (datos.rol !== "admin") {
            alert("No tienes permisos para acceder al panel de administración.");
            await signOut(auth);
            window.location.href = "../login.html";
            return;
        }

        console.log("Administrador autenticado correctamente.");

        if (usersList) {
            await cargarUsuarios();
        }

        if (providersList) {
            await cargarProveedores();
        }

        if (categoriesList) {
            await cargarCategorias();
        }

        if (totalUsuarios) {
            await cargarReportes();
        }

    } catch (error) {
        console.error("Error al verificar el administrador:", error);
        alert("No fue posible verificar tus permisos.");

        await signOut(auth);
        window.location.href = "../login.html";
    }
});

// ==========================================
// GESTIÓN DE USUARIOS
// ==========================================

// Consultar usuarios
async function cargarUsuarios() {
    usersList.textContent = "Cargando usuarios...";

    try {
        const consulta = await getDocs(collection(db, "usuarios"));

        usuariosRegistrados = consulta.docs.map(documento => ({
            id: documento.id,
            ...documento.data()
        }));

        mostrarUsuarios(usuariosRegistrados);

    } catch (error) {
        console.error("Error al cargar usuarios:", error);
        usersList.textContent = "No fue posible cargar los usuarios.";
    }
}

// Mostrar usuarios
function mostrarUsuarios(usuarios) {
    usersList.innerHTML = "";

    if (usuarios.length === 0) {
        usersList.textContent = "No se encontraron usuarios.";
        return;
    }

    usuarios.forEach(usuario => {
        const tarjeta = document.createElement("article");
        tarjeta.className = "admin-user-card";

        const nombre = document.createElement("h3");
        nombre.textContent = usuario.nombre || "Sin nombre";

        const correo = document.createElement("p");
        correo.textContent = `Correo: ${usuario.correo || "No registrado"}`;

        const celular = document.createElement("p");
        celular.textContent = `Celular: ${usuario.celular || "No registrado"}`;

        const rol = document.createElement("p");
        rol.textContent = `Rol: ${usuario.rol || "Sin rol"}`;

        const estado = document.createElement("p");
        estado.textContent = `Estado: ${usuario.estado || "Sin estado"}`;

        tarjeta.append(nombre, correo, celular, rol, estado);
        usersList.appendChild(tarjeta);
    });
}

// Buscar usuarios
if (userSearch) {
    userSearch.addEventListener("input", () => {
        const termino = userSearch.value.trim().toLowerCase();

        const filtrados = usuariosRegistrados.filter(usuario => {
            const nombre = (usuario.nombre || "").toLowerCase();
            const correo = (usuario.correo || "").toLowerCase();

            return nombre.includes(termino) || correo.includes(termino);
        });

        mostrarUsuarios(filtrados);
    });
}

// ==========================================
// GESTIÓN DE PROVEEDORES
// ==========================================

// Consultar proveedores
async function cargarProveedores() {
    providersList.textContent = "Cargando proveedores...";

    try {
        const consulta = await getDocs(collection(db, "proveedores"));

        proveedoresRegistrados = consulta.docs.map(documento => ({
            id: documento.id,
            ...documento.data()
        }));

        mostrarProveedores(proveedoresRegistrados);

    } catch (error) {
        console.error("Error al cargar proveedores:", error);
        providersList.textContent = "No fue posible cargar los proveedores.";
    }
}

// Mostrar proveedores
function mostrarProveedores(proveedores) {
    providersList.innerHTML = "";

    if (proveedores.length === 0) {
        providersList.textContent = "No hay proveedores registrados.";
        return;
    }

    proveedores.forEach(proveedor => {
        const tarjeta = document.createElement("article");
        tarjeta.className = "admin-provider-card";

        const nombre = document.createElement("h3");
        nombre.textContent = proveedor.nombre || "Sin nombre";

        const categoria = document.createElement("p");
        categoria.textContent = `Categoría: ${proveedor.categoria || "No registrada"}`;

        const ciudad = document.createElement("p");
        ciudad.textContent = `Ciudad: ${proveedor.ciudad || "No registrada"}`;

        const telefono = document.createElement("p");
        telefono.textContent = `Teléfono: ${proveedor.telefono || "No registrado"}`;

        const direccion = document.createElement("p");
        direccion.textContent = `Dirección: ${proveedor.direccion || "No registrada"}`;

        const estado = document.createElement("p");
        estado.textContent = `Estado: ${proveedor.estado || "Sin estado"}`;

        tarjeta.append(
            nombre,
            categoria,
            ciudad,
            telefono,
            direccion,
            estado
        );

        // Botones para aprobar o rechazar
        if (proveedor.estado === "pendiente") {
            const botonAprobar = document.createElement("button");
            botonAprobar.textContent = "Aprobar";
            botonAprobar.className = "approve-provider-button";

            botonAprobar.addEventListener("click", () => {
                actualizarEstadoProveedor(proveedor.id, "activo");
            });

            const botonRechazar = document.createElement("button");
            botonRechazar.textContent = "Rechazar";
            botonRechazar.className = "reject-provider-button";

            botonRechazar.addEventListener("click", () => {
                actualizarEstadoProveedor(proveedor.id, "rechazado");
            });

            tarjeta.append(botonAprobar, botonRechazar);
        }

        providersList.appendChild(tarjeta);
    });
}

// Buscar proveedores
if (providerSearch) {
    providerSearch.addEventListener("input", () => {
        const termino = providerSearch.value.trim().toLowerCase();

        const filtrados = proveedoresRegistrados.filter(proveedor => {
            const nombre = (proveedor.nombre || "").toLowerCase();
            const ciudad = (proveedor.ciudad || "").toLowerCase();

            return nombre.includes(termino) || ciudad.includes(termino);
        });

        mostrarProveedores(filtrados);
    });
}

// Aprobar o rechazar proveedores
async function actualizarEstadoProveedor(proveedorId, nuevoEstado) {
    const mensaje = nuevoEstado === "activo"
        ? "¿Deseas aprobar este proveedor?"
        : "¿Deseas rechazar este proveedor?";

    if (!window.confirm(mensaje)) {
        return;
    }

    try {
        await updateDoc(doc(db, "proveedores", proveedorId), {
            estado: nuevoEstado,
            actualizadoEn: serverTimestamp()
        });

        alert(
            nuevoEstado === "activo"
                ? "Proveedor aprobado correctamente."
                : "Proveedor rechazado correctamente."
        );

        await cargarProveedores();

    } catch (error) {
        console.error("Error al actualizar proveedor:", error);
        alert("No fue posible actualizar el estado del proveedor.");
    }
}

// ==========================================
// GESTIÓN DE CATEGORÍAS
// ==========================================

// Consultar categorías y cantidad de proveedores
async function cargarCategorias() {
    categoriesList.textContent = "Cargando categorías...";

    try {
        const consulta = await getDocs(collection(db, "proveedores"));

        const categoriasDisponibles = [
            "Veterinaria",
            "Peluquería",
            "Guardería",
            "Paseo",
            "Entrenamiento"
        ];

        const categorias = categoriasDisponibles.map(categoria => {
            const cantidad = consulta.docs.filter(documento => {
                const proveedor = documento.data();

                return proveedor.categoria === categoria
                    && proveedor.estado === "activo";
            }).length;

            return {
                nombre: categoria,
                cantidad: cantidad
            };
        });

        mostrarCategorias(categorias);

    } catch (error) {
        console.error("Error al cargar categorías:", error);
        categoriesList.textContent = "No fue posible cargar las categorías.";
    }
}

// Mostrar categorías
function mostrarCategorias(categorias) {
    categoriesList.innerHTML = "";

    categorias.forEach(categoria => {
        const tarjeta = document.createElement("article");
        tarjeta.className = "admin-category-card";

        const nombre = document.createElement("h3");
        nombre.textContent = categoria.nombre;

        const cantidad = document.createElement("p");
        cantidad.textContent =
            `Proveedores activos: ${categoria.cantidad}`;

        tarjeta.append(nombre, cantidad);
        categoriesList.appendChild(tarjeta);
    });
}

// ==========================================
// REPORTES Y ESTADÍSTICAS
// ==========================================

async function cargarReportes() {
    try {
        // Consultar colecciones
        const [usuarios, proveedores, solicitudes] = await Promise.all([
            getDocs(collection(db, "usuarios")),
            getDocs(collection(db, "proveedores")),
            getDocs(collection(db, "solicitudes"))
        ]);

        // Total de usuarios
        totalUsuarios.textContent = usuarios.size;

        // Obtener datos de proveedores
        const listaProveedores = proveedores.docs.map(documento => documento.data());

        totalProveedores.textContent = proveedores.size;

        proveedoresActivos.textContent = listaProveedores.filter(
            proveedor => proveedor.estado === "activo"
        ).length;

        proveedoresPendientes.textContent = listaProveedores.filter(
            proveedor => proveedor.estado === "pendiente"
        ).length;

        proveedoresRechazados.textContent = listaProveedores.filter(
            proveedor => proveedor.estado === "rechazado"
        ).length;

        // Obtener datos de solicitudes
        const listaSolicitudes = solicitudes.docs.map(documento => documento.data());

        totalSolicitudes.textContent = solicitudes.size;

        solicitudesPendientes.textContent = listaSolicitudes.filter(
            solicitud => solicitud.estado === "pendiente"
        ).length;

        solicitudesAceptadas.textContent = listaSolicitudes.filter(
            solicitud => solicitud.estado === "aceptada"
        ).length;

        solicitudesRechazadas.textContent = listaSolicitudes.filter(
            solicitud => solicitud.estado === "rechazada"
        ).length;

    } catch (error) {
        console.error("Error al cargar reportes:", error);

        const indicadores = [
            totalUsuarios,
            totalProveedores,
            proveedoresActivos,
            proveedoresPendientes,
            proveedoresRechazados,
            totalSolicitudes,
            solicitudesPendientes,
            solicitudesAceptadas,
            solicitudesRechazadas
        ];

        indicadores.forEach(indicador => {
            if (indicador) {
                indicador.textContent = "Error";
            }
        });
    }
}

// ==========================================
// CERRAR SESIÓN
// ==========================================

if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        try {
            await signOut(auth);
            window.location.href = "../login.html";

        } catch (error) {
            console.error("Error al cerrar sesión:", error);
            alert("No fue posible cerrar sesión.");
        }
    });
}
