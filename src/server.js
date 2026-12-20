import express from "express";
import { config } from "./config.js";
import { getReply, resetConversation } from "./ai.js";
import { sendText, markAsRead, isValidSignature } from "./whatsapp.js";

const app = express();
// Guardamos el cuerpo original para poder verificar la firma de Meta.
app.use(express.json({ verify: (req, _res, buf) => (req.rawBody = buf) }));

app.get("/", (_req, res) => res.send("✅ Chatbot de WhatsApp funcionando"));

// 1) Verificación del webhook (Meta lo llama una vez al configurarlo).
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
  if (mode === "subscribe" && token && token === config.verifyToken) {
    console.log("✅ Webhook verificado por Meta");
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

// Meta reintenta los envíos: evitamos responder dos veces al mismo mensaje.
const seen = new Set();
function alreadySeen(id) {
  if (seen.has(id)) return true;
  seen.add(id);
  if (seen.size > 5000) seen.delete(seen.values().next().value);
  return false;
}

// 2) Mensajes entrantes.
app.post("/webhook", (req, res) => {
  if (!isValidSignature(req.rawBody, req.get("x-hub-signature-256"))) {
    console.warn("⚠️ Firma inválida, petición ignorada");
    return res.sendStatus(401);
  }
  res.sendStatus(200); // responder rápido a Meta; procesamos después

  const entries = req.body?.entry || [];
  for (const entry of entries) {
    for (const change of entry.changes || []) {
      for (const message of change.value?.messages || []) {
        handleMessage(message).catch((err) => console.error("Error procesando mensaje:", err));
      }
    }
  }
});

async function handleMessage(message) {
  if (alreadySeen(message.id)) return;
  const from = message.from; // número del usuario

  await markAsRead(message.id);

  let text;
  if (message.type === "text") text = message.text.body;
  else if (message.type === "interactive")
    text = message.interactive?.button_reply?.title || message.interactive?.list_reply?.title;
  else if (message.type === "button") text = message.button?.text;

  if (!text) {
    await sendText(from, "Por ahora solo puedo leer mensajes de texto 📝. ¡Escríbeme lo que necesites!");
    return;
  }

  console.log(`📩 ${from}: ${text}`);

  // Comando para empezar la conversación de cero.
  if (["/reset", "/reiniciar", "reiniciar"].includes(text.trim().toLowerCase())) {
    resetConversation(from);
    await sendText(from, "🔄 Conversación reiniciada. ¿En qué te ayudo?");
    return;
  }

  const reply = await getReply(from, text);
  console.log(`🤖 → ${from}: ${reply}`);
  await sendText(from, reply);
}

app.listen(config.port, () => {
  console.log(`🚀 Servidor en http://localhost:${config.port}`);
  console.log(`   Webhook: http://localhost:${config.port}/webhook`);
  if (config.dryRun) console.log("   (DRY_RUN activo: no se usa la IA)");
  const missing = ["WHATSAPP_TOKEN", "WHATSAPP_PHONE_NUMBER_ID", "WHATSAPP_VERIFY_TOKEN"].filter(
    (k) => !process.env[k]
  );
  if (missing.length) console.warn(`⚠️ Faltan variables en .env: ${missing.join(", ")}`);
});
