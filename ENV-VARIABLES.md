# Variables de Entorno - Meta Messaging Module

## Variables Obligatorias

### `META_APP_SECRET`

**Dónde obtenerlo:** https://developers.facebook.com/apps/  
Configuración → Básica → App Secret

### `META_VERIFY_TOKEN`

**Dónde obtenerlo:** Lo creas tú (token personalizado aleatorio)  
Configura en: https://developers.facebook.com/apps/ → Messenger/Instagram → Webhooks → Verify Token

Generar: `node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"`

## Variables Opcionales

### `META_GRAPH_VERSION`

**Default:** `v19.0`  
**Versiones disponibles:** https://developers.facebook.com/docs/graph-api/versions

## Access Tokens (por Cuenta)

Almacena en BD, no en env:

```json
{
  "accountId": "acc-1",
  "accessToken": "EAAB5ZCfVqXw4BAOZAfLwjV8jkO..."
}
```

Obtén desde: https://developers.facebook.com/apps/ → Messenger/Instagram → Tokens de Acceso

## Plantilla `.env`

```env
META_APP_SECRET=tu_app_secret_aqui
META_VERIFY_TOKEN=tu_verify_token_aqui
META_GRAPH_VERSION=v19.0
```

## Enlaces Rápidos

| Recurso          | Link                                                                      |
| ---------------- | ------------------------------------------------------------------------- |
| Panel Apps       | https://developers.facebook.com/apps/                                     |
| Graph API Docs   | https://developers.facebook.com/docs/graph-api                            |
| Messenger Docs   | https://developers.facebook.com/docs/messenger-platform                   |
| Instagram Direct | https://developers.facebook.com/docs/instagram-api/guides/direct-messages |
| Webhooks Guide   | https://developers.facebook.com/docs/messenger-platform/webhooks          |
| Send API         | https://developers.facebook.com/docs/messenger-platform/send-messages     |

## ⚠️ Seguridad

- No commits `.env` a git
- Usa `.gitignore` para secrets
- Rotaes tokens regularmente
- Usa AWS Secrets Manager o GitHub Secrets en producción
