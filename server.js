require('dotenv').config();
const express = require('express');
const axios = require('axios');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const upload = multer({ dest: 'uploads/' });

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

const ACCESS_TOKEN = process.env.FACEBOOK_ACCESS_TOKEN;
const PAGE_ID = process.env.FACEBOOK_PAGE_ID;
const GRAPH_API_VERSION = 'v19.0';

// Endpoint para publicar texto
app.post('/api/post/text', async (req, res) => {
    try {
        const { message, link } = req.body;

        const params = {
            message: message,
            access_token: ACCESS_TOKEN
        };

        if (link) {
            params.link = link;
        }

        const response = await axios.post(
            `https://graph.facebook.com/${GRAPH_API_VERSION}/${PAGE_ID}/feed`,
            {
                message: message,
                link: link || undefined
            },
            {
                params: { access_token: ACCESS_TOKEN }
            }
        );

        res.json({ success: true, data: response.data });
    } catch (error) {
        console.error('Error al publicar:', error.response?.data || error.message);
        res.status(500).json({ 
            success: false, 
            error: error.response?.data || error.message 
        });
    }
});

// Endpoint para publicar foto
app.post('/api/post/photo', upload.single('photo'), async (req, res) => {
    try {
        const { message } = req.body;
        const photoPath = req.file.path;

        // Leer la imagen como buffer
        const photoBuffer = fs.readFileSync(photoPath);

        // Publicar foto usando FormData
        const FormData = require('form-data');
        const form = new FormData();
        form.append('source', photoBuffer);
        form.append('message', message || '');
        // El token se pasa en la URL para mayor compatibilidad

        const response = await axios.post(
            `https://graph.facebook.com/${GRAPH_API_VERSION}/${PAGE_ID}/photos?access_token=${ACCESS_TOKEN}`,
            form,
            {
                headers: form.getHeaders()
            }
        );

        // Eliminar archivo temporal
        fs.unlinkSync(photoPath);

        res.json({ success: true, data: response.data });
    } catch (error) {
        console.error('Error al publicar foto:', error.response?.data || error.message);
        
        // Limpiar archivo en caso de error
        if (req.file && req.file.path) {
            fs.unlinkSync(req.file.path);
        }
        
        res.status(500).json({ 
            success: false, 
            error: error.response?.data || error.message 
        });
    }
});

// Endpoint para publicar video
app.post('/api/post/video', upload.single('video'), async (req, res) => {
    try {
        const { message, title } = req.body;
        const videoPath = req.file.path;

        // Leer el video como buffer
        const videoBuffer = fs.readFileSync(videoPath);

        // Publicar video
        const FormData = require('form-data');
        const form = new FormData();
        form.append('source', videoBuffer);
        form.append('description', message || '');
        form.append('title', title || 'Video subido desde API');
        // El token se pasa en la URL

        const response = await axios.post(
            `https://graph.facebook.com/${GRAPH_API_VERSION}/${PAGE_ID}/videos?access_token=${ACCESS_TOKEN}`,
            form,
            {
                headers: form.getHeaders(),
                maxContentLength: Infinity,
                maxBodyLength: Infinity
            }
        );

        // Eliminar archivo temporal
        fs.unlinkSync(videoPath);

        res.json({ success: true, data: response.data });
    } catch (error) {
        console.error('Error al publicar video:', error.response?.data || error.message);
        
        if (req.file && req.file.path) {
            fs.unlinkSync(req.file.path);
        }
        
        res.status(500).json({ 
            success: false, 
            error: error.response?.data || error.message 
        });
    }
});

// Endpoint para publicar enlace
app.post('/api/post/link', async (req, res) => {
    try {
        const { link, message } = req.body;

        const response = await axios.post(
            `https://graph.facebook.com/${GRAPH_API_VERSION}/${PAGE_ID}/feed`,
            {
                link: link,
                message: message || ''
            },
            {
                params: { access_token: ACCESS_TOKEN }
            }
        );

        res.json({ success: true, data: response.data });
    } catch (error) {
        console.error('Error al publicar enlace:', error.response?.data || error.message);
        res.status(500).json({ 
            success: false, 
            error: error.response?.data || error.message 
        });
    }
});

// Endpoint para obtener información de la página
app.get('/api/page-info', async (req, res) => {
    try {
        const response = await axios.get(
            `https://graph.facebook.com/${GRAPH_API_VERSION}/${PAGE_ID}`,
            {
                params: {
                    fields: 'id,name,picture,followers_count',
                    access_token: ACCESS_TOKEN
                }
            }
        );

        res.json({ success: true, data: response.data });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.response?.data || error.message 
        });
    }
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    console.log(`📱 Publicando en la página: ${PAGE_ID}`);
});

// Endpoint para verificar permisos del token detalladamente
app.get('/api/check-permissions', async (req, res) => {
    console.log('--- Iniciando Diagnóstico ---');
    try {
        // 1. Obtener información básica (quién soy)
        const meResponse = await axios.get(`https://graph.facebook.com/${GRAPH_API_VERSION}/me`, {
            params: { fields: 'id,name', access_token: ACCESS_TOKEN }
        }).catch(err => ({ error: err.response?.data || { message: err.message } }));

        const myId = meResponse.data?.id;
        const isPageToken = myId === PAGE_ID;
        
        // 2. Obtener permisos (del usuario o de la página)
        const permsResponse = await axios.get(`https://graph.facebook.com/${GRAPH_API_VERSION}/me/permissions`, {
            params: { access_token: ACCESS_TOKEN }
        }).catch(err => ({ error: err.response?.data || { message: err.message } }));

        const permissions = permsResponse.data ? permsResponse.data.data.reduce((acc, perm) => {
            acc[perm.permission] = perm.status;
            return acc;
        }, {}) : {};

        // 3. Solo buscar cuentas si NO es un Page Token (porque un Page Token no tiene "accounts")
        let pageAccessTokenFound = null;
        let accounts_error = null;
        if (!isPageToken) {
            const accountsResponse = await axios.get(`https://graph.facebook.com/${GRAPH_API_VERSION}/me/accounts`, {
                params: { access_token: ACCESS_TOKEN }
            }).catch(err => {
                accounts_error = err.response?.data || { message: err.message };
                return null;
            });

            if (accountsResponse && accountsResponse.data) {
                const targetPage = accountsResponse.data.data.find(p => p.id == PAGE_ID);
                if (targetPage) pageAccessTokenFound = targetPage.access_token;
            }
        }

        const canPublish = isPageToken || permissions['pages_manage_posts'] === 'granted';

        res.json({
            success: true,
            config: { 
                page_id: PAGE_ID, 
                token_type: isPageToken ? 'PAGE' : 'USER',
                api_version: GRAPH_API_VERSION
            },
            me: meResponse.data || meResponse.error,
            permissions,
            diagnose: {
                is_admin: isPageToken || permissions['pages_show_list'] === 'granted',
                can_publish: canPublish,
                has_page_token: isPageToken || !!pageAccessTokenFound,
                recommendation: isPageToken 
                    ? '✅ Tienes un Token de Página. ¡Ya puedes publicar!' 
                    : (pageAccessTokenFound 
                        ? '✅ Encontré el token de página. Cópialo al .env.' 
                        : '❌ Falta permiso "pages_manage_posts" en tu User Token.')
            },
            suggested_token: pageAccessTokenFound,
            debug_info: {
                me_error: meResponse.error || null,
                accounts_error: accounts_error
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
