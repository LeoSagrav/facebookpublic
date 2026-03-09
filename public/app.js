// Cambiar entre tabs
function showTab(tabName) {
    // Ocultar todos los tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remover active de todos los botones
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Mostrar el tab seleccionado
    document.getElementById(`${tabName}-tab`).classList.add('active');
    
    // Activar el botón
    event.target.classList.add('active');
    
    // Limpiar resultado
    document.getElementById('result').style.display = 'none';
}

// Mostrar resultado
function showResult(message, isSuccess = true) {
    const resultDiv = document.getElementById('result');
    resultDiv.textContent = message;
    resultDiv.className = `result ${isSuccess ? 'success' : 'error'}`;
    resultDiv.style.display = 'block';
    
    setTimeout(() => {
        resultDiv.style.display = 'none';
    }, 5000);
}

// Preview de foto
document.getElementById('photo-file').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const preview = document.getElementById('photo-preview');
            preview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
        };
        reader.readAsDataURL(file);
    }
});

// Publicar texto
document.getElementById('text-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const btn = e.target.querySelector('button');
    btn.disabled = true;
    btn.textContent = 'Publicando...';
    
    try {
        const response = await fetch('/api/post/text', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                message: document.getElementById('text-message').value,
                link: document.getElementById('text-link').value
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showResult('✅ Publicación exitosa. ID: ' + data.data.id);
            e.target.reset();
        } else {
            showResult('❌ Error: ' + data.error, false);
        }
    } catch (error) {
        showResult('❌ Error de conexión: ' + error.message, false);
    } finally {
        btn.disabled = false;
        btn.textContent = 'Publicar';
    }
});

// Publicar foto
document.getElementById('photo-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const btn = e.target.querySelector('button');
    btn.disabled = true;
    btn.textContent = 'Subiendo...';
    
    const formData = new FormData();
    formData.append('photo', document.getElementById('photo-file').files[0]);
    formData.append('message', document.getElementById('photo-message').value);
    
    try {
        const response = await fetch('/api/post/photo', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            showResult('✅ Foto subida exitosamente. ID: ' + data.data.id);
            e.target.reset();
            document.getElementById('photo-preview').innerHTML = '';
        } else {
            showResult('❌ Error: ' + data.error, false);
        }
    } catch (error) {
        showResult('❌ Error de conexión: ' + error.message, false);
    } finally {
        btn.disabled = false;
        btn.textContent = 'Subir Foto';
    }
});

// Publicar video
document.getElementById('video-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const btn = e.target.querySelector('button');
    btn.disabled = true;
    btn.textContent = 'Subiendo...';
    
    const formData = new FormData();
    formData.append('video', document.getElementById('video-file').files[0]);
    formData.append('title', document.getElementById('video-title').value);
    formData.append('message', document.getElementById('video-message').value);
    
    try {
        const response = await fetch('/api/post/video', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            showResult('✅ Video subido exitosamente. ID: ' + data.data.id);
            e.target.reset();
        } else {
            showResult('❌ Error: ' + data.error, false);
        }
    } catch (error) {
        showResult('❌ Error de conexión: ' + error.message, false);
    } finally {
        btn.disabled = false;
        btn.textContent = 'Subir Video';
    }
});

// Publicar enlace
document.getElementById('link-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const btn = e.target.querySelector('button');
    btn.disabled = true;
    btn.textContent = 'Publicando...';
    
    try {
        const response = await fetch('/api/post/link', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                link: document.getElementById('link-url').value,
                message: document.getElementById('link-message').value
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showResult('✅ Enlace publicado exitosamente. ID: ' + data.data.id);
            e.target.reset();
        } else {
            showResult('❌ Error: ' + data.error, false);
        }
    } catch (error) {
        showResult('❌ Error de conexión: ' + error.message, false);
    } finally {
        btn.disabled = false;
        btn.textContent = 'Publicar Enlace';
    }
});

// Cargar información de la página y diagnósticos al iniciar
async function loadPageInfo() {
    try {
        const response = await fetch('/api/check-permissions');
        const data = await response.json();
        
        const pageInfo = document.getElementById('page-info');
        if (data.success) {
            let html = `
                <div class="status-card">
                    <p><strong>Página:</strong> ${data.me?.name || 'Desconocida'} (${data.config?.page_id})</p>
                    <p><strong>Tipo de Token Detectado:</strong> ${data.config?.token_type}</p>
                    <p><strong>Versión API:</strong> ${data.config?.api_version}</p>
                    <p class="recommendation ${data.diagnose?.has_page_token || data.diagnose?.can_publish ? 'success' : 'warning'}">
                        ${data.diagnose?.recommendation}
                    </p>
            `;

            if (data.debug_info?.me_error) {
                html += `<p class="error-detail">⚠️ Error /me: ${JSON.stringify(data.debug_info.me_error)}</p>`;
            }
            if (data.debug_info?.accounts_error) {
                html += `<p class="error-detail">⚠️ Error /accounts: ${JSON.stringify(data.debug_info.accounts_error)}</p>`;
            }

            if (data.suggested_token) {
                html += `
                    <div class="token-sugerido">
                        <p>💡 <strong>Token de Página Detectado:</strong></p>
                        <input type="text" value="${data.suggested_token}" readonly onclick="this.select()">
                        <small>Copia este token en tu archivo .env para publicar.</small>
                    </div>
                `;
            } else if (!data.diagnose?.can_publish) {
                html += `
                    <div class="manual-help">
                        <p><strong>¿Cómo obtener el token correcto?</strong></p>
                        <ol>
                            <li>En el Graph API Explorer, busca el dropdown <strong>"User or Page"</strong>.</li>
                            <li>Selecciona tu <strong>Página de Facebook</strong> específica (no "User Token").</li>
                            <li>Asegúrate de marcar <code>pages_manage_posts</code> y <code>pages_read_engagement</code>.</li>
                            <li>Clica en <strong>Generate Access Token</strong> y usa ese string.</li>
                        </ol>
                    </div>
                `;
            }

            html += `</div>`;
            pageInfo.innerHTML = html;
        } else {
            pageInfo.innerHTML = `<div class="status-card error">Error al cargar diagnósticos: ${data.error}</div>`;
        }
    } catch (error) {
        console.error('Error al cargar información de la página:', error);
    }
}

// Iniciar
loadPageInfo();