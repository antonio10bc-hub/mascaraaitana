import { json, readJSON, writeJSON, isDay } from "./_store.js";
import { userKey } from "./_auth.js";

// Racha de uso diario guardada en la nube. El cliente manda su fecha local de hoy y de ayer.
// Mismo día: no cambia. Ayer: +1. Más antiguo: vuelve a 1 y avisa con lost.
// "local" es la racha del dispositivo: se usa si es mejor (migración desde la versión solo-local).
export async function POST(request) {
  const key = await userKey(request);
  if (!key) return json({ error: "Inicia sesión" }, 401);
  let b;
  try { b = await request.json(); } catch { return json({ error: "JSON inválido" }, 400); }
  if (!isDay(b && b.today) || !isDay(b.yesterday)) return json({ error: "Fecha inválida" }, 400);
  const path = key === "legacy" ? "streak.json" : `users/${key}/streak.json`;
  let st = await readJSON(path, { last: "", n: 0 });
  const loc = b.local;
  if (loc && isDay(loc.last) && Number.isInteger(loc.n) && loc.n > 0 && loc.n < 100000 && loc.last <= b.today &&
      (loc.last > st.last || (loc.last === st.last && loc.n > st.n))) st = { last: loc.last, n: loc.n };
  let lost = false;
  if (st.last !== b.today) {
    lost = st.n > 0 && st.last !== b.yesterday;
    st = { last: b.today, n: st.last === b.yesterday ? st.n + 1 : 1 };
    await writeJSON(path, st);
  }
  return json({ ...st, lost });
}
