# Meta Messaging Module

Módulo de backend **reutilizable** para mensajería con la **Graph API de Meta**, cubriendo
**Facebook Messenger** e **Instagram Direct**. Permite **recibir mensajes entrantes** (webhooks) y
**responder** sobre una cuenta logueada.

Se distribuye como **librería importable** (no trae servidor HTTP propio): cada app monta sus
endpoints y le pasa al módulo el cuerpo crudo del webhook y la firma. La arquitectura es **limpia
por capas**, con la regla de dependencia apuntando hacia el dominio.

## Arquitectura

```
infrastructure  →  application  →  domain
(adaptadores)      (casos de uso)   (entidades, value objects, puertos)
```

- **domain/** — núcleo sin dependencias: entidades (`Account`, `Conversation`, `Message`),
  value objects (`Platform`, `MessageContent`, `ParticipantId`, `MessagingWindow`) y **puertos** (interfaces) que
  define el dominio: `MessageRepository`, `AccountRepository`, `MetaApiClient`, `Logger`,
  `IdGenerator`, `Clock`.
- **application/** — casos de uso que orquestan el dominio a través de los puertos:
  `ReceiveIncomingMessage`, `SendMessage`, `VerifyWebhookSubscription`. Más sus DTOs.
- **infrastructure/** — adaptadores concretos e intercambiables: `MetaGraphApiClient` (Send API
  con `fetch`), `WebhookParser`, `SignatureVerifier` (HMAC `X-Hub-Signature-256`), repositorios
  in-memory, `ConsoleLogger`, generador de IDs y reloj.
- **composition/** — `createMessagingModule()`: el _composition root_ que ensambla todo y expone
  el API público.

La portabilidad está en la costura de **inyección**: si una app no pasa adaptadores, el módulo usa
los defaults (in-memory + fetch + console). Una app real implementa los puertos con su BD, su
cliente HTTP o su logger y los inyecta.

## Uso

### Configuración básica

```ts
import { createMessagingModule, textContent } from "meta-messaging-module";

const messaging = createMessagingModule({
  appSecret: process.env.META_APP_SECRET!,
  verifyToken: process.env.META_VERIFY_TOKEN!,
  graphVersion: process.env.META_GRAPH_VERSION, // ej. 'v19.0'
});

// Handshake de verificación del webhook (GET)
const challenge = messaging.verifyWebhook({ mode, token, challenge });
// → responder con `challenge` (200) o 403 si es null
```

### Recepción de mensajes (Webhook entrante)

```ts
// Webhook entrante (POST) — pasar el BODY CRUDO (sin re-serializar) y la firma
const persisted = await messaging.handleWebhook(rawBody, signatureHeader);

// persisted contiene los mensajes validados y deduplicados
for (const msg of persisted) {
  console.log(
    `Nuevo mensaje de ${msg.from.value}: ${msg.content.text ?? "[adjunto]"}`,
  );
}
```

> La firma se valida sobre los **bytes crudos** del body. Configura tu framework para no parsear
> el JSON antes de pasárselo al módulo (ej. en Express usa `express.raw()` en esa ruta).

### Envío de mensajes

```ts
// Mensaje de texto simple (dentro de ventana de 24h)
await messaging.sendMessage({
  accountId: "acc-1",
  recipientId: "PSID_o_IGSID",
  content: textContent("¡Hola!"),
});

// Mensaje fuera de ventana (requiere etiqueta)
await messaging.sendMessage({
  accountId: "acc-1",
  recipientId: "PSID_o_IGSID",
  content: textContent("Actualización de envío"),
  tag: "SHIPPING_UPDATE", // Etiqueta requerida por Meta
});

// Mensaje con adjunto (imagen, video, audio)
await messaging.sendMessage({
  accountId: "acc-1",
  recipientId: "PSID_o_IGSID",
  content: {
    text: "Mira esta imagen",
    attachments: [{ type: "image", url: "https://example.com/image.jpg" }],
  },
});
```

### Callback para auto-responder

```ts
const messaging = createMessagingModule({
  appSecret: process.env.META_APP_SECRET!,
  verifyToken: process.env.META_VERIFY_TOKEN!,
  onMessageReceived: async (message) => {
    // Auto-responder con IA, bots, etc.
    if (message.content.text?.includes("hola")) {
      await messaging.sendMessage({
        accountId: "acc-1",
        recipientId: message.from.value,
        content: textContent("¡Hola! ¿En qué puedo ayudarte?"),
      });
    }
  },
});
```

## API Pública

### Tipos exportados

| Tipo                    | Descripción                                                                          |
| ----------------------- | ------------------------------------------------------------------------------------ |
| `MessagingModule`       | Interfaz principal del módulo                                                        |
| `MessagingModuleConfig` | Configuración del módulo                                                             |
| `MessageTag`            | Etiquetas para mensajes fuera de ventana (`SHIPPING_UPDATE`, `ACCOUNT_UPDATE`, etc.) |
| `MessagingType`         | Tipo de messaging (`RESPONSE`, `MESSAGE_TAG`)                                        |
| `GraphApiError`         | Error tipado de la Graph API con propiedades `isTransient`, `isTokenError`           |

### Adaptadores exportados

- `ConsoleLogger` — Logger simple a consola
- `MetaGraphApiClient` — Cliente fetch a la Graph API
- `WebhookParser` — Parseador de webhooks de Meta
- `SignatureVerifier` — Verificador HMAC de firmas
- `InMemoryAccountRepository` — Repo en memoria para cuentas
- `InMemoryMessageRepository` — Repo en memoria para mensajes/conversaciones
- `CryptoIdGenerator` — Generador de IDs criptográficos
- `SystemClock` — Reloj del sistema

## Ventana de mensajería (24h)

Meta permite enviar mensajes de texto libres dentro de 24 horas posteriores al último mensaje
del usuario. Pasado ese tiempo, se requiere una **etiqueta de mensaje** (`tag`).

El módulo detecta automáticamente si está dentro de la ventana y:

- Si está dentro: usa `messaging_type: 'RESPONSE'`
- Si está fuera: requiere que proporciones `tag` y usa `messaging_type: 'MESSAGE_TAG'`

Etiquetas disponibles: `CONFIRMED_EVENT_UPDATE`, `POST_PURCHASE_UPDATE`, `ACCOUNT_UPDATE`,
`APPLICATION_UPDATE`, `EXPIRATION_DATE_UPDATE`, `FEATURE_FUNCTIONALITY_UPDATE`, `TICKET_UPDATE`,
`SHIPPING_UPDATE`, `RESERVATION_UPDATE`, `ISSUE_RESOLUTION`, `PAYMENT_UPDATE`, `NON_PROMOTIONAL_MARKETING`.

## Variables de entorno

| Variable                    | Descripción                                                         |
| --------------------------- | ------------------------------------------------------------------- |
| `META_APP_SECRET`           | Secreto de la app de Meta; verifica la firma `X-Hub-Signature-256`. |
| `META_VERIFY_TOKEN`         | Token del handshake del webhook (`hub.verify_token`).               |
| `META_GRAPH_VERSION`        | Versión de la Graph API (ej. `v19.0`).                              |
| `META_DEFAULT_ACCESS_TOKEN` | (Opcional) token por defecto si se opera una sola cuenta.           |

## Scripts

```bash
npm install
npm run typecheck   # comprueba tipos (sin emitir)
npm run build       # compila a dist/ con .d.ts
npm test            # tests (vitest)
npm run lint        # eslint
```

## Funcionalidades implementadas

| Feature                                | Estado |
| -------------------------------------- | ------ |
| Verificación de webhook (handshake)    | ✅     |
| Parseo de webhooks entrantes           | ✅     |
| Verificación de firma HMAC             | ✅     |
| Envío de mensajes de texto             | ✅     |
| Envío de adjuntos (imagen/video/audio) | ✅     |
| Deduplicación de mensajes              | ✅     |
| Ventana de mensajería 24h              | ✅     |
| Reintentos con backoff exponencial     | ✅     |
| Manejo de errores de Graph API         | ✅     |
| Callbacks en mensaje recibido          | ✅     |

## Roadmap (pendiente)

- [ ] Adaptadores de base de datos real (PostgreSQL, MongoDB)
- [ ] Webhook handlers para múltiples eventos (delivery, read, postback)
- [ ] Mensajes interactivos (quick replies, botones, plantillas)
- [ ] Subida de adjuntos (upload antes de enviar)
- [ ] Flujo OAuth/Login de cuentas
- [ ] Tests unitarios completos con mocking
