const API_URL = window.API_URL;
let listingsCache = [];
let currentUser = JSON.parse(localStorage.getItem('hogarya_user')) || null;

// FORMATEADOR DEFINITIVO PARA PARAGUAY (595)
const formatPhoneForWhatsApp = (phone) => {
    if (!phone) return '';
    let clean = phone.toString().replace(/\D/g, ''); // Solo números (quita +, -, espacios)

    // Casos para Paraguay:
    // 1. Si escribieron 098... -> quitar el 0 y poner 595
    if (clean.startsWith('09')) {
        clean = '595' + clean.substring(1);
    }
    // 2. Si escribieron solo 98... -> poner 595
    else if (clean.length === 9 && clean.startsWith('9')) {
        clean = '595' + clean;
    }
    // 3. Si escribieron 59509... -> quitar el 0 extra
    if (clean.startsWith('5950')) {
        clean = '595' + clean.substring(4);
    }

    return clean;
};

// UI Elements
const navExplorar = document.getElementById('nav-explorar');
const navCuenta = document.getElementById('nav-cuenta');
const mainContent = document.getElementById('main-content');
const searchArea = document.getElementById('search-area');
const dashSection = document.getElementById('dashboard-section');

// Navigation
const resetNav = () => {
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
};

navExplorar.onclick = () => {
    resetNav();
    navExplorar.classList.add('active');
    mainContent.classList.remove('hidden');
    searchArea.classList.remove('hidden');
    dashSection.classList.add('hidden');
    fetchListings();
};

navCuenta.onclick = () => {
    resetNav();
    navCuenta.classList.add('active');
    mainContent.classList.add('hidden');
    searchArea.classList.add('hidden');
    dashSection.classList.remove('hidden');
    updateStats();
};

// Auth UI Toggles
window.showRegister = () => {
    document.getElementById('login-modal').classList.add('hidden');
    document.getElementById('register-modal').classList.remove('hidden');
};
window.showLogin = () => {
    document.getElementById('register-modal').classList.add('hidden');
    document.getElementById('reset-modal').classList.add('hidden');
    document.getElementById('login-modal').classList.remove('hidden');
};
window.showReset = () => {
    document.getElementById('login-modal').classList.add('hidden');
    document.getElementById('reset-modal').classList.remove('hidden');
};

const updateUIForUser = () => {
    const userDisplay = document.getElementById('user-display');
    if (currentUser) {
        userDisplay.innerHTML = `Hola, ${currentUser.nombre} <span class="badge-premium">USER</span> <button onclick="logout()" style="border:none; background:none; color:var(--danger); font-size:0.7rem; cursor:pointer; margin-left:10px;">(Cerrar Sesión)</button>`;
    } else {
        userDisplay.innerHTML = `Hola, Invitado <span style="font-size:0.7rem; color:var(--primary); cursor:pointer;" onclick="showLogin()">(Iniciar Sesión)</span>`;
    }
};

window.logout = () => {
    localStorage.removeItem('hogarya_user');
    currentUser = null;
    updateUIForUser();
    navExplorar.click();
};

// API Calls - Auth
document.getElementById('register-form').onsubmit = async (e) => {
    e.preventDefault();
    const nombre = document.getElementById('reg-nombre').value;
    const email = document.getElementById('reg-email').value;
    const telefono = document.getElementById('reg-telefono').value;
    const password = document.getElementById('reg-pass').value;

    try {
        const res = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre, email, telefono, password })
        });
        const data = await res.json();
        if (res.ok) {
            alert('¡Cuenta creada con éxito! Ahora inicia sesión.');
            showLogin();
        } else {
            alert('Error: ' + data.error);
        }
    } catch (e) { alert('Error de conexión'); }
};

document.getElementById('login-form').onsubmit = async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-pass').value;

    try {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (res.ok) {
            currentUser = data;
            localStorage.setItem('hogarya_user', JSON.stringify(currentUser));
            document.getElementById('login-modal').classList.add('hidden');
            updateUIForUser();
            if (window.pendingPublish) {
                window.pendingPublish = false;
                document.getElementById('publish-modal').classList.remove('hidden');
            }
        } else {
            alert('Error: ' + data.error);
        }
    } catch (e) { alert('Error de conexión'); }
};

document.getElementById('reset-form').onsubmit = async (e) => {
    e.preventDefault();
    const email = document.getElementById('reset-email').value;
    const password = document.getElementById('reset-pass').value;

    try {
        const res = await fetch(`${API_URL}/reset-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        if (res.ok) {
            alert('Contraseña actualizada. Ahora puedes entrar.');
            showLogin();
        } else {
            const data = await res.json();
            alert('Error: ' + data.error);
        }
    } catch (e) { alert('Error de conexión'); }
};

// API Calls - Properties
async function fetchListings() {
    try {
        const res = await fetch(`${API_URL}/propiedades`);
        listingsCache = await res.json();
        renderListings(listingsCache);
    } catch (e) { console.error(e); }
}

function renderListings(items) {
    const grid = document.getElementById('listings-grid');
    grid.innerHTML = '';
    items.forEach(item => {
        const card = document.createElement('div');
        card.className = `property-card ${item.es_premium ? 'premium-border' : ''}`;
        card.onclick = () => openDetail(item);
        card.innerHTML = `
            <div class="card-image"><img src="${item.imagen_url || 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80'}"></div>
            <div class="card-content">
                <div class="card-price">${item.precio}</div>
                <h3 class="card-title">${item.titulo}</h3>
                <div class="card-location"><i data-lucide="map-pin"></i> ${item.ubicacion}</div>
                <div class="card-features">
                    <div class="feature-item"><i data-lucide="bed"></i> ${item.habitaciones}</div>
                    <div class="feature-item"><i data-lucide="bath"></i> ${item.banos}</div>
                    <div class="feature-item"><i data-lucide="maximize"></i> ${item.metros_cuadrados}m²</div>
                </div>
            </div>`;
        grid.appendChild(card);
    });
    lucide.createIcons();
}

window.openDetail = (item) => {
    const modal = document.getElementById('detail-modal');
    const content = document.getElementById('detail-dynamic-content');
    const actionsFooter = modal.querySelector('.detail-actions-fixed');

    // Verificar si el usuario actual es el dueño de la propiedad
    const isOwner = currentUser && (parseInt(currentUser.id) === parseInt(item.usuario_id));

    if (isOwner) {
        // VISTA PROPIETARIO: Botón de Editar
        actionsFooter.innerHTML = `
            <button class="btn-primary" style="width:100%; background:#475569;" onclick='openEditModal(${JSON.stringify(item).replace(/'/g, "&apos;")})'>
                <i data-lucide="edit"></i> Editar Propiedad
            </button>`;
    } else {
        // VISTA CLIENTE: Botones de Contacto
        actionsFooter.innerHTML = `
            <button class="btn-whatsapp"><i data-lucide="message-circle"></i> WhatsApp</button>
            <button class="btn-primary">Contactar Ahora</button>`;

        // Configurar eventos de contacto
        const wpBtn = actionsFooter.querySelector('.btn-whatsapp');
        const contactBtn = actionsFooter.querySelector('.btn-primary:not(.btn-whatsapp)');

        if (wpBtn) {
            const message = encodeURIComponent(`¡Hola! Quisiera más información sobre la propiedad "${item.titulo}" que vi en HogarYa.`);
            const phone = formatPhoneForWhatsApp(item.owner_phone);
            wpBtn.onclick = () => {
                const url = `https://api.whatsapp.com/send?phone=${phone}&text=${message}`;
                window.open(url, '_blank');
                if (currentUser) registerLead(item.id, currentUser.nombre, currentUser.telefono, 'WhatsApp');
            };
        }

        if (contactBtn) {
            contactBtn.onclick = () => {
                if (currentUser) {
                    registerLead(item.id, currentUser.nombre, currentUser.telefono, 'Interés directo');
                    alert('¡Genial! Hemos avisado al dueño.');
                } else {
                    window.pendingLeadPropId = item.id;
                    document.getElementById('contact-lead-modal').classList.remove('hidden');
                }
            };
        }
    }

    content.innerHTML = `
        <div class="detail-header" style="position:relative;">
            <img src="${item.imagen_url}" style="width:100%; height:300px; object-fit:cover;">
            <div style="position:absolute; top:20px; right:20px; background:rgba(0,0,0,0.6); color:white; padding:6px 15px; border-radius:20px; font-size:0.85rem; font-weight:600; backdrop-filter:blur(5px);">
                <i data-lucide="eye" style="width:14px; vertical-align:middle; margin-right:4px;"></i> ${item.visitas || 0} visitas
            </div>
        </div>
        <div class="detail-info" style="padding:1.5rem;">
            <div class="price-title" style="display:flex; justify-content:space-between; align-items:center;">
                <h1 style="color:var(--primary); font-size:1.8rem; font-weight:800;">${item.precio}</h1>
                <span class="badge-premium">${item.tipo}</span>
            </div>
            <h2 style="margin:10px 0; font-size:1.4rem;">${item.titulo}</h2>
            <div style="display:flex; align-items:center; gap:5px; color:gray; font-size:0.9rem; margin-bottom:20px;">
                <i data-lucide="map-pin" style="width:16px;"></i> ${item.ubicacion}
            </div>
            
            <div class="technical-details" style="display:flex; justify-content:space-around; background:#f8fafc; padding:20px; border-radius:15px; margin-bottom:20px;">
                <div style="text-align:center;"><i data-lucide="bed"></i><p style="font-weight:700;">${item.habitaciones}</p><p style="font-size:0.7rem; color:gray;">Dorms</p></div>
                <div style="text-align:center;"><i data-lucide="bath"></i><p style="font-weight:700;">${item.banos}</p><p style="font-size:0.7rem; color:gray;">Baños</p></div>
                <div style="text-align:center;"><i data-lucide="maximize"></i><p style="font-weight:700;">${item.metros_cuadrados}</p><p style="font-size:0.7rem; color:gray;">m²</p></div>
            </div>

            <div class="description">
                <h3>Descripción</h3>
                <p style="color:var(--text-muted); line-height:1.6;">${item.descripcion || 'Sin descripción disponible.'}</p>
            </div>
            
            <div style="margin-top:20px; color:gray; font-size:0.8rem;">Publicado por: ${item.owner_name || 'Particular'}</div>
        </div>
    `;
    modal.classList.remove('hidden');
    lucide.createIcons();
    fetch(`${API_URL}/propiedades/${item.id}/visita`, { method: 'POST' });
};

// Contact Lead Form
const contactLeadForm = document.getElementById('contact-lead-form');
if (contactLeadForm) {
    contactLeadForm.onsubmit = async (e) => {
        e.preventDefault();
        const nombre = document.getElementById('lead-nombre').value;
        const telefono = document.getElementById('lead-telefono').value;
        await registerLead(window.pendingLeadPropId, nombre, telefono, 'Interés rápido');
        alert('¡Datos enviados! El dueño te contactará pronto.');
        document.getElementById('contact-lead-modal').classList.add('hidden');
        e.target.reset();
    };
}

async function registerLead(propId, nombre, telefono, msg) {
    try {
        await fetch(`${API_URL}/interesados`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                propiedad_id: propId,
                nombre_interesado: nombre,
                telefono_interesado: telefono,
                mensaje: msg
            })
        });
        if (dashSection.classList.contains('hidden') === false) updateStats();
    } catch (e) { console.error('Error registerLead:', e); }
}

window.closeDetail = () => {
    document.getElementById('detail-modal').classList.add('hidden');
};

// Modal Publish Logic
const postBtn = document.getElementById('post-btn');
const pubModal = document.getElementById('publish-modal');
if (postBtn) {
    postBtn.onclick = () => {
        if (!currentUser) {
            window.pendingPublish = true;
            showLogin();
            return;
        }
        pubModal.classList.remove('hidden');
    };
}

document.querySelectorAll('.close-modal').forEach(b => b.onclick = () => b.closest('.modal-overlay').classList.add('hidden'));

const fileInput = document.getElementById('file-input');
const previewGrid = document.getElementById('preview-grid');
if (fileInput) {
    fileInput.onchange = (e) => {
        previewGrid.innerHTML = '';
        Array.from(e.target.files).forEach(f => {
            const rd = new FileReader();
            rd.onload = (ev) => previewGrid.innerHTML += `<div class="preview-item"><img src="${ev.target.result}"></div>`;
            rd.readAsDataURL(f);
        });
    };
}

document.getElementById('publish-form').onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('.btn-submit');
    btn.disabled = true;
    btn.textContent = 'Publicando...';

    const data = {
        usuario_id: currentUser?.id,
        titulo: document.getElementById('pub-titulo').value,
        ubicacion: document.getElementById('pub-ubicacion').value,
        precio: document.getElementById('pub-precio').value,
        tipo: document.getElementById('pub-tipo').value,
        habitaciones: parseInt(document.getElementById('pub-hab').value) || 0,
        banos: parseInt(document.getElementById('pub-banos').value) || 0,
        metros: parseInt(document.getElementById('pub-metros').value) || 0,
        descripcion: document.getElementById('pub-descripcion').value,
        imagen_url: previewGrid.querySelector('img')?.src || 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80'
    };

    try {
        const res = await fetch(`${API_URL}/propiedades`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (res.ok) {
            alert('¡Publicado con éxito!');
            pubModal.classList.add('hidden');
            e.target.reset();
            previewGrid.innerHTML = '';
            fetchListings();
        }
    } catch (e) { alert('Error al publicar'); }
    finally { btn.disabled = false; btn.textContent = 'Publicar Ahora'; }
};

async function updateStats() {
    if (!currentUser) return;
    try {
        const res = await fetch(`${API_URL}/owner/stats?id=${currentUser.id}`);
        const stats = await res.json();

        document.getElementById('stat-properties').textContent = stats.total_propiedades;
        document.getElementById('stat-views').textContent = stats.total_visitas;
        document.getElementById('stat-leads').textContent = stats.total_contactos;

        // Cargar Mis Publicaciones
        const myPropsRes = await fetch(`${API_URL}/owner/propiedades?id=${currentUser.id}`);
        const myProps = await myPropsRes.json();
        const propsContainer = document.getElementById('my-properties-container');

        if (myProps.length === 0) {
            propsContainer.innerHTML = '<p style="color:gray; font-size:0.8rem; text-align:center; width:100%;">Aún no tienes publicaciones.</p>';
        } else {
            propsContainer.innerHTML = myProps.map(p => `
                <div class="property-card" style="min-width: 200px; flex-shrink: 0; scroll-snap-align: start; ${p.es_premium ? 'border: 2px solid gold; box-shadow: 0 0 10px rgba(255,215,0,0.3);' : ''}">
                    <div class="card-image" style="height: 100px; cursor: pointer;" onclick='openDetail(${JSON.stringify(p).replace(/'/g, "&apos;")})'><img src="${p.imagen_url}"></div>
                    <div style="padding: 10px;">
                        <div style="font-size: 0.8rem; font-weight: 700;">${p.titulo}</div>
                        <div style="font-size: 0.7rem; color: gray; margin-bottom: 8px;">${p.visitas || 0} visitas</div>
                        ${p.es_premium ?
                    '<div style="color:gold; font-size:0.6rem; font-weight:800; text-align:center; background:#fffdf0; border-radius:4px; padding:2px;">ANUNCIO PREMIUM</div>' :
                    `<button class="btn-boost" style="width:100%; font-size:0.6rem; padding:5px;" onclick='openBoostModal(${p.id})'>⭐ Destacar</button>`
                }
                    </div>
                </div>
            `).join('');
        }

        // Monetización
        let selectedPlan = { id: '7d', name: '7 DÍAS BOOST', price: '15.000 Gs.' };

        window.openBoostModal = (propId) => {
            window.currentBoostPropId = propId;
            document.getElementById('plans-modal').classList.remove('hidden');

            // Configurar selección de planes
            document.querySelectorAll('.plan-card').forEach(card => {
                card.onclick = () => {
                    document.querySelectorAll('.plan-card').forEach(c => {
                        c.style.border = '1px solid #ddd';
                        c.style.opacity = '0.7';
                        c.classList.remove('active');
                    });
                    card.style.border = '2px solid var(--primary)';
                    card.style.opacity = '1';
                    card.classList.add('active');
                    selectedPlan = {
                        id: card.dataset.planId,
                        name: card.querySelector('div:first-child').textContent,
                        price: card.querySelector('.plan-price').textContent
                    };
                };
            });
        };

        document.getElementById('confirm-payment-btn').onclick = async () => {
            const btn = document.getElementById('confirm-payment-btn');
            const ccInput = document.querySelector('#payment-area input[type="text"]');
            const last4 = ccInput.value.slice(-4) || '1111';

            btn.disabled = true;
            btn.textContent = 'Verificando con Procesadora...';

            setTimeout(async () => {
                try {
                    const res = await fetch(`${API_URL}/propiedades/${window.currentBoostPropId}/boost`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            monto: selectedPlan.price,
                            plan: selectedPlan.name,
                            tarjeta_last4: last4
                        })
                    });
                    if (res.ok) {
                        alert(`¡Pago Exitoso de ${selectedPlan.price}! Tu propiedad ahora está activa en el plan ${selectedPlan.name}.`);
                        document.getElementById('plans-modal').classList.add('hidden');
                        fetchListings();
                        updateStats();
                    }
                } catch (e) { alert('Error al procesar el pago'); }
                finally { btn.disabled = false; btn.textContent = 'Pagar y Activar Ahora'; }
            }, 2000);
        };

        // Cargar Lista de Interessados
        const leadsRes = await fetch(`${API_URL}/owner/leads?id=${currentUser.id}`);
        const leads = await leadsRes.json();
        const container = document.getElementById('leads-container');

        if (leads.length === 0) {
            container.innerHTML = '<p style="color:gray; font-size:0.8rem; text-align:center; padding:20px;">Aún no tienes interesados.</p>';
        } else {
            container.innerHTML = leads.map(l => {
                const waPhone = formatPhoneForWhatsApp(l.telefono_interesado);
                const waUrl = `https://api.whatsapp.com/send?phone=${waPhone}&text=${encodeURIComponent('¡Hola ' + l.nombre_interesado + '! Te contacto desde HogarYa por tu interés en mi propiedad.')}`;

                return `
                <div style="border-bottom:1px solid #eee; padding:12px; display:flex; justify-content:space-between; align-items:center;">
                    <div>
                        <div style="font-weight:600; font-size:0.9rem;">${l.nombre_interesado}</div>
                        <div style="font-size:0.75rem; color:gray;">${l.tipo_contacto || 'Interés directo'} • Prop: ${l.prop_titulo}</div>
                        <div style="font-size:0.8rem; color:var(--primary); font-weight:700;">${l.telefono_interesado}</div>
                    </div>
                    <a href="${waUrl}" target="_blank" style="color:#22c55e; background:#f0fdf4; padding:8px; border-radius:50%; display:flex; box-shadow: 0 2px 5px rgba(0,0,0,0.1);"><i data-lucide="message-circle" style="width:20px; height:20px;"></i></a>
                </div>`;
            }).join('');
            lucide.createIcons();
        }
    } catch (e) { console.error('Error stats:', e); }
}

// Edición de Propiedades
window.openEditModal = (item) => {
    document.getElementById('detail-modal').classList.add('hidden');
    const modal = document.getElementById('edit-modal');

    document.getElementById('edit-id').value = item.id;
    document.getElementById('edit-titulo').value = item.titulo;
    document.getElementById('edit-ubicacion').value = item.ubicacion;
    document.getElementById('edit-precio').value = item.precio;
    document.getElementById('edit-tipo').value = item.tipo;
    document.getElementById('edit-hab').value = item.habitaciones;
    document.getElementById('edit-banos').value = item.banos;
    document.getElementById('edit-metros').value = item.metros_cuadrados;
    document.getElementById('edit-descripcion').value = item.descripcion || '';
    document.getElementById('edit-preview-img').src = item.imagen_url;

    modal.classList.remove('hidden');
    lucide.createIcons();
};

const editFileInput = document.getElementById('edit-file-input');
if (editFileInput) {
    editFileInput.onchange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const rd = new FileReader();
            rd.onload = (ev) => document.getElementById('edit-preview-img').src = ev.target.result;
            rd.readAsDataURL(file);
        }
    };
}

document.getElementById('edit-form').onsubmit = async (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-id').value;
    const btn = e.target.querySelector('.btn-submit');
    btn.disabled = true;
    btn.textContent = 'Guardando...';

    const data = {
        titulo: document.getElementById('edit-titulo').value,
        ubicacion: document.getElementById('edit-ubicacion').value,
        precio: document.getElementById('edit-precio').value,
        tipo: document.getElementById('edit-tipo').value,
        habitaciones: parseInt(document.getElementById('edit-hab').value) || 0,
        banos: parseInt(document.getElementById('edit-banos').value) || 0,
        metros: parseInt(document.getElementById('edit-metros').value) || 0,
        descripcion: document.getElementById('edit-descripcion').value,
        imagen_url: document.getElementById('edit-preview-img').src
    };

    try {
        const res = await fetch(`${API_URL}/propiedades/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (res.ok) {
            alert('¡Propiedad actualizada con éxito!');
            document.getElementById('edit-modal').classList.add('hidden');
            fetchListings();
            if (!dashSection.classList.contains('hidden')) updateStats();
        }
    } catch (e) { alert('Error al actualizar'); }
    finally { btn.disabled = false; btn.textContent = 'Guardar Cambios'; }
};

// Init
updateUIForUser();
fetchListings();
lucide.createIcons();
