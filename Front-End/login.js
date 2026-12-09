import { supabase, showMessage } from "./supabase.js";

const form = document.querySelector("#form-login");
const feedback = document.querySelector("#login-feedback");
const params = new URLSearchParams(window.location.search);

if (params.get("access") === "denied") {
  showMessage(feedback, "Esta conta não possui um perfil autorizado para esta área.", true);
} else if (params.get("access") === "error") {
  showMessage(feedback, "Não foi possível verificar a sessão. Confira a conexão e tente entrar novamente.", true);
}

try {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (session) {
    const role = session.user.app_metadata?.role;
    if (role === "paciente") window.location.replace("paciente.html");
    else if (["admin", "recepcao"].includes(role)) window.location.replace("painel.html");
  }
} catch (error) {
  console.error("Falha ao recuperar sessão:", error);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  showMessage(feedback, "Verificando acesso...");

  try {
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;

    const role = data.user?.app_metadata?.role;
    if (role === "paciente") {
      window.location.replace("paciente.html");
      return;
    }
    if (["admin", "recepcao"].includes(role)) {
      window.location.replace("painel.html");
      return;
    }
    await supabase.auth.signOut();
    showMessage(feedback, "Esta conta ainda não possui um perfil autorizado. Solicite ajuda à administração.", true);
    return;
  } catch (error) {
    console.error("Falha no login:", error);
    showMessage(feedback, "Não foi possível entrar. Confira o e-mail, a senha e a conexão.", true);
  } finally {
    button.disabled = false;
  }
});
