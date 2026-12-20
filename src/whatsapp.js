import crypto from "node:crypto";
import { config } from "./config.js";

const apiUrl = () =>
  `https://graph.facebook.com/${config.graphVersion}/${config.phoneNumberId}/messages`;

async function callApi(body) {
  let res;
  try {
    res = await fetch(apiUrl(), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.whatsappToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
    });
  } catch (err) {
    console.error("No se pudo conectar con WhatsApp:", err.cause?.code || err.message);
    return false;
  }
  if (!res.ok) {
    console.error(`Error de WhatsApp (${res.status}):`, await res.text());
  }
  return res.ok;
}

// WhatsApp limita cada mensaje de texto a 4096 caracteres.
export async function sendText(to, text) {
  const chunks = text.match(/[\s\S]{1,4000}/g) || [""];
  for (const chunk of chunks) {
    await callApi({ to, type: "text", text: { preview_url: false, body: chunk } });
  }
}

// Marca el mensaje como leído (doble check azul) y muestra "escribiendo...".
export async function markAsRead(messageId) {
  await callApi({
    status: "read",
    message_id: messageId,
    typing_indicator: { type: "text" },
  });
}

// Comprueba que la petición viene realmente de Meta (si configuraste WHATSAPP_APP_SECRET).
export function isValidSignature(rawBody, signatureHeader) {
  if (!config.appSecret) return true;
  if (!signatureHeader) return false;
  const expected =
    "sha256=" + crypto.createHmac("sha256", config.appSecret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
