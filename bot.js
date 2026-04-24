require('dotenv').config();
const PORT = process.env.PORT || 3000;
const { Client, GatewayIntentBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const express = require('express');
const fetch = require('node-fetch');

const app = express();

// 📁 SERVE AS IMAGENS DA PASTA "images" (ÚNICA MUDANÇA)
app.use(express.static('images'));

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

const VERIFY_CHANNEL_ID = '1497283719730298990';
const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const REDIRECT_URI = process.env.REDIRECT_URI || 'http://localhost:3000/auth/discord/callback';

const pendingVerifications = new Map();

client.once('ready', async () => {
    console.log(`✅ Bot: ${client.user.tag}`);
    console.log(`🌐 http://localhost:3000`);

    try {
        const channel = await client.channels.fetch(VERIFY_CHANNEL_ID);
        if (!channel) return;

        const messages = await channel.messages.fetch({ limit: 20 });
        for (const msg of messages.filter(m => m.author.id === client.user.id).values()) {
            await msg.delete();
        }

        // UI COM IMAGENS LOCAIS
        const embed = {
            color: 0x2B2D31,
            title: '🌀 **VN FPS Elite Store**',
            description: `
**🔒 SISTEMA DE VERIFICAÇÃO**

> Clique no botão abaixo e autorize o acesso.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

**📌 Como funciona:**

‣ 1️⃣ Clique em **"VERIFICAR AGORA"**
‣ 2️⃣ Autorize o acesso no Discord
‣ 3️⃣ Pronto! Acesso liberado

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠️ Caso ocorra algum problema, contate a administração.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

**✅ Bem-vindo à VN FPS Elite Store**
            `,
            thumbnail: {
                url: 'https://i.imgur.com/jr5Vgct.png'     // ← IMAGEM PEQUENA (canto direito)
            },
            image: {
                url: 'https://i.imgur.com/jr5Vgct.png'   // ← IMAGEM GRANDE (centro)
            },
            footer: {
                text: '🛡️ Verificação 2FA • VN FPS Elite Store'
            },
            timestamp: new Date()
        };

        const state = Math.random().toString(36).substring(7);
        const authUrl = `https://discord.com/api/oauth2/authorize?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=code&scope=identify&state=${state}`;

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setLabel('🔐 VERIFICAR AGORA')
                .setStyle(ButtonStyle.Link)
                .setURL(authUrl)
                .setEmoji('✅')
        );

        await channel.send({ embeds: [embed], components: [row] });
        console.log('✅ Mensagem enviada com imagens locais!');
    } catch (error) {
        console.error('Erro:', error);
    }
});

// Callback do Discord OAuth
app.get('/auth/discord/callback', async (req, res) => {
    const { code, state } = req.query;

    if (!code || !state) {
        return res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>
                    body {
                        background: linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 100%);
                        font-family: 'Segoe UI', sans-serif;
                        height: 100vh;
                        display: flex;
                        justify-content: center;
                        align-items: center;
                    }
                    .error-card {
                        background: rgba(15, 25, 35, 0.8);
                        backdrop-filter: blur(20px);
                        border-radius: 32px;
                        padding: 60px 80px;
                        text-align: center;
                        border: 1px solid rgba(242, 87, 87, 0.3);
                    }
                    h1 { color: #F25757; font-size: 28px; }
                    p { color: rgba(255,255,255,0.7); }
                </style>
            </head>
            <body>
                <div class="error-card">
                    <h1>❌ ERRO NA VERIFICAÇÃO</h1>
                    <p>Link inválido. Volte ao Discord e clique no botão novamente.</p>
                </div>
            </body>
            </html>
        `);
    }

    try {
        const tokenResponse = await fetch('https://discord.com/api/oauth2/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                client_id: CLIENT_ID,
                client_secret: CLIENT_SECRET,
                grant_type: 'authorization_code',
                code: code,
                redirect_uri: REDIRECT_URI
            })
        });

        const tokenData = await tokenResponse.json();
        
        if (!tokenData.access_token) {
            console.error('Resposta do token:', tokenData);
            throw new Error('Falha ao obter token');
        }

        const userResponse = await fetch('https://discord.com/api/users/@me', {
            headers: { Authorization: `Bearer ${tokenData.access_token}` }
        });
        const userData = await userResponse.json();

        console.log(`🔍 Usuário Discord verificado: ${userData.username}#${userData.discriminator}`);

        const guild = await client.guilds.fetch(process.env.GUILD_ID);
        const member = await guild.members.fetch(userData.id);
        await member.roles.add(process.env.ROLE_ID);
        
        console.log(`✅ ${member.user.tag} verificado e cargo adicionado!`);

        res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <meta http-equiv="refresh" content="3; url=https://discord.com/channels/@me">
                <style>
                    body {
                        background: linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 100%);
                        font-family: 'Segoe UI', sans-serif;
                        height: 100vh;
                        display: flex;
                        justify-content: center;
                        align-items: center;
                    }
                    .card {
                        background: rgba(15, 25, 35, 0.8);
                        backdrop-filter: blur(20px);
                        border-radius: 32px;
                        padding: 60px 80px;
                        text-align: center;
                        border: 1px solid rgba(87, 242, 135, 0.3);
                        animation: fadeIn 0.5s ease;
                    }
                    h1 { color: #57F287; font-size: 28px; margin-bottom: 12px; }
                    p { color: rgba(255,255,255,0.7); }
                    .sub {
                        color: rgba(255,255,255,0.4);
                        font-size: 13px;
                        margin-top: 20px;
                    }
                    @keyframes fadeIn {
                        from { opacity: 0; transform: translateY(20px); }
                        to { opacity: 1; transform: translateY(0); }
                    }
                </style>
            </head>
            <body>
                <div class="card">
                    <h1>✅ VERIFICAÇÃO CONCLUÍDA!</h1>
                    <p>Seu acesso foi liberado com sucesso!</p>
                    <p class="sub">Redirecionando para o Discord...</p>
                </div>
            </body>
            </html>
        `);
    } catch (error) {
        console.error('Erro detalhado:', error);
        res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>
                    body {
                        background: linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 100%);
                        font-family: 'Segoe UI', sans-serif;
                        height: 100vh;
                        display: flex;
                        justify-content: center;
                        align-items: center;
                    }
                    .error-card {
                        background: rgba(15, 25, 35, 0.8);
                        backdrop-filter: blur(20px);
                        border-radius: 32px;
                        padding: 60px 80px;
                        text-align: center;
                        border: 1px solid rgba(242, 87, 87, 0.3);
                    }
                    h1 { color: #F25757; font-size: 28px; margin-bottom: 12px; }
                    p { color: rgba(255,255,255,0.7); }
                </style>
            </head>
            <body>
                <div class="error-card">
                    <h1>❌ ERRO NA VERIFICAÇÃO</h1>
                    <p>Tente novamente clicando no botão do Discord.</p>
                </div>
            </body>
            </html>
        `);
    }
});

app.listen(PORT, () => console.log(`🌐 Servidor rodando na porta ${PORT}`));
client.login(process.env.DISCORD_TOKEN);