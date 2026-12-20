import Anthropic from "@anthropic-ai/sdk";
import { config } from "./config.js";

// Usa ANTHROPIC_API_KEY del archivo .env (o un perfil de `ant auth login`).
const client = config.dryRun ? null : new Anthropic();

const SYSTEM_PROMPT = `Eres ${config.botName}, un asistente que atiende por WhatsApp.
Responde siempre en el idioma del usuario (por defecto, español), de forma amable, clara y breve:
esto es un chat de móvil, así que usa frases cortas y como mucho 2-3 párrafos pequeños.
WhatsApp solo admite este formato: *negrita*, _cursiva_, ~tachado~ y listas con guiones. No uses Markdown con # ni tablas.
Si no sabes algo o el usuario necesita a una persona, dilo con sinceridad y sugiere contactar con el equipo.
${config.businessInfo ? `\nInformación del negocio que debes usar para responder:\n${config.businessInfo}` : ""}`;

// Memoria de conversación por número de teléfono (en RAM; se borra al reiniciar).
const conversations = new Map();

export function resetConversation(userId) {
  conversations.delete(userId);
}

export async function getReply(userId, userText) {
  if (config.dryRun) return `🤖 (modo prueba) Recibí: "${userText}"`;

  const history = conversations.get(userId) || [];
  history.push({ role: "user", content: userText });

  let reply;
  try {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      system: SYSTEM_PROMPT,
      messages: history,
      output_config: { effort: "low" }, // respuestas rápidas para chat
      // Si el modelo principal rechaza una petición, la API la reintenta con otro modelo.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });

    if (response.stop_reason === "refusal") {
      reply = "Lo siento, no puedo ayudarte con eso. ¿Hay algo más en lo que pueda ayudarte?";
    } else {
      reply = response.content
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .trim();
    }
  } catch (error) {
    history.pop(); // no guardes el mensaje si falló
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("❌ Clave de Anthropic inválida. Revisa ANTHROPIC_API_KEY en .env");
    } else if (error instanceof Anthropic.RateLimitError) {
      console.error("⚠️ Límite de uso de la IA alcanzado");
    } else if (error instanceof Anthropic.APIError) {
      console.error(`Error de la IA ${error.status}:`, error.message);
    } else {
      console.error("Error inesperado:", error);
    }
    return "Uy, tuve un problema técnico 😅. Inténtalo de nuevo en un momento, por favor.";
  }

  if (!reply) reply = "¿Podrías repetirlo de otra forma? 🙂";

  // Guardamos solo el texto de la respuesta.
  history.push({ role: "assistant", content: reply });
  // Recorta el historial (siempre empezando por un mensaje del usuario).
  while (history.length > config.maxHistory || (history.length && history[0].role !== "user")) {
    history.shift();
  }
  conversations.set(userId, history);
  return reply;
}
