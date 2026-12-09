// Cliente público do Supabase para o navegador.
// A publishable key identifica o projeto; a segurança é aplicada por Auth + RLS.
// Nunca coloque service_role ou secret key neste arquivo.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.120.0";

const SUPABASE_URL = "https://dbdmaapvokjiewsniruq.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_lYLtTSJ5eeFw-CJYkYVNgQ_0p0kiyTc";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

export async function requireStaff() {
  let session;
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    session = data.session;
  } catch (error) {
    console.error("Não foi possível verificar a sessão:", error);
    window.location.replace("login.html?access=error");
    return null;
  }

  if (!session) {
    window.location.replace("login.html");
    return null;
  }

  // app_metadata é controlado pelo servidor; user_metadata não é usado para autorização.
  const role = session.user.app_metadata?.role;
  if (!["admin", "recepcao"].includes(role)) {
    await supabase.auth.signOut();
    window.location.replace("login.html?access=denied");
    return null;
  }

  return { session, role };
}

export function showMessage(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("message--error", isError);
  element.classList.toggle("message--success", !isError);
}
