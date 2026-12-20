import "dotenv/config";

export const config = {
  port: Number(process.env.PORT || 3000),

  // --- WhatsApp Cloud API (Meta) ---
  whatsappToken: process.env.WHATSAPP_TOKEN || "",
  phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || "",
  verifyToken: process.env.WHATSAPP_VERIFY_TOKEN || "",
  appSecret: process.env.WHATSAPP_APP_SECRET || "", // opcional: verifica la firma de Meta
  graphVersion: process.env.WHATSAPP_GRAPH_VERSION || "v21.0",

  // --- Bot ---
  botName: process.env.BOT_NAME || "Asistente",
  businessInfo: process.env.BUSINESS_INFO || "",
  maxHistory: Number(process.env.MAX_HISTORY || 20), // mensajes recordados por usuario

  // Modo prueba: responde sin llamar a la IA (para probar la conexión con WhatsApp)
  dryRun: process.env.DRY_RUN === "true",
};
