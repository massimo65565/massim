# 🤖 Chatbot de WhatsApp con IA

Un bot que contesta automáticamente los mensajes de tu número de WhatsApp usando inteligencia artificial (Claude).
Usa la **API oficial de WhatsApp (Meta)**, así que tu número no corre riesgo de bloqueo.

**Qué hace:**
- Responde a cualquier mensaje de texto de forma natural y en el idioma del cliente
- Recuerda la conversación con cada persona (últimos 20 mensajes)
- Usa la información de tu negocio (horarios, precios, etc.) que pongas en `.env`
- Marca los mensajes como leídos y muestra "escribiendo..."
- Comando `reiniciar` para empezar la conversación de cero

---

## Paso 1 – Instalar
Necesitas [Node.js 18 o superior](https://nodejs.org).

```bash
npm install
cp .env.example .env
```

## Paso 2 – Clave de la IA
1. Entra en https://console.anthropic.com → **API Keys** → crea una clave.
2. Pégala en `.env` en `ANTHROPIC_API_KEY=`.

Prueba el bot en tu terminal (sin WhatsApp todavía):
```bash
npm run chat
```

## Paso 3 – Crear la app de WhatsApp en Meta
1. Entra en https://developers.facebook.com → **Mis apps** → **Crear app** → tipo **Negocios**.
2. Añade el producto **WhatsApp** → **Configuración de la API**.
3. Copia a tu `.env`:
   - **Token de acceso** → `WHATSAPP_TOKEN`
   - **Identificador del número de teléfono** → `WHATSAPP_PHONE_NUMBER_ID`
4. En "Para", añade tu número personal para poder hacer pruebas.

> El token de prueba caduca a las 24 h. Para uno permanente: **Configuración del negocio → Usuarios del sistema → Generar token** con permisos `whatsapp_business_messaging` y `whatsapp_business_management`.

## Paso 4 – Poner el bot en internet
Meta necesita una dirección pública (https). Dos opciones:

**A) Para probar desde tu ordenador** (con [ngrok](https://ngrok.com)):
```bash
npm start
```
```bash
ngrok http 3000
```
Tu URL será algo como `https://abcd-1234.ngrok-free.app`.

**B) Para dejarlo funcionando 24/7 en [Render](https://render.com)** (este repositorio ya incluye `render.yaml`):
1. Crea una cuenta en Render con tu GitHub.
2. **New + → Blueprint** → elige este repositorio → **Connect**.
3. Rellena las variables que te pide (las mismas del `.env`) → **Apply**.
4. Cuando termine, tu URL será algo como `https://whatsapp-chatbot-xxxx.onrender.com`.
   Ábrela: debe decir "✅ Chatbot de WhatsApp funcionando".

> En el plan gratuito, Render "duerme" el bot tras 15 min sin mensajes y el primer mensaje
> después puede tardar ~1 minuto en contestarse. Con el plan Starter (de pago) responde siempre al instante.

## Paso 5 – Conectar el webhook
En Meta → WhatsApp → **Configuración** → **Webhook** → Editar:
- **URL de devolución de llamada:** `https://TU-URL/webhook`
- **Token de verificación:** el mismo que pusiste en `WHATSAPP_VERIFY_TOKEN`
- Pulsa **Verificar y guardar**, luego en **Campos del webhook** suscríbete a **messages**.

¡Listo! Escribe a tu número de WhatsApp Business y el bot contestará. 🎉

---

## Personalizar
En `.env`:
- `BOT_NAME` – nombre del asistente
- `BUSINESS_INFO` – todo lo que el bot debe saber de tu negocio (cuanto más detalle, mejor)
- `DRY_RUN=true` – el bot responde con un eco sin usar la IA (útil para comprobar la conexión con Meta)

Para cambiar la personalidad o las reglas, edita `SYSTEM_PROMPT` en `src/ai.js`.

## Archivos
| Archivo | Qué hace |
|---|---|
| `src/server.js` | Servidor web que recibe los mensajes de WhatsApp |
| `src/ai.js` | Cerebro del bot: genera las respuestas con Claude |
| `src/whatsapp.js` | Envía mensajes y verifica que las peticiones vienen de Meta |
| `src/chat-local.js` | Chat de prueba en la terminal |

## Notas
- La memoria de las conversaciones se guarda en RAM: se borra si reinicias el servidor.
- WhatsApp solo deja responder libremente dentro de las **24 h** siguientes al último mensaje del cliente.
- Cada respuesta tiene un coste pequeño en la API de Anthropic; las conversaciones iniciadas por el cliente con WhatsApp son gratuitas en la mayoría de casos.
