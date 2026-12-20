// Prueba el cerebro del bot en la terminal, sin WhatsApp: npm run chat
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { getReply, resetConversation } from "./ai.js";

const rl = readline.createInterface({ input, output });
console.log("💬 Chat de prueba. Escribe 'salir' para terminar o '/reset' para reiniciar.\n");
while (true) {
  const text = (await rl.question("Tú: ")).trim();
  if (!text) continue;
  if (text.toLowerCase() === "salir") break;
  if (text === "/reset") { resetConversation("local"); console.log("🔄 Reiniciado\n"); continue; }
  console.log(`Bot: ${await getReply("local", text)}\n`);
}
rl.close();
