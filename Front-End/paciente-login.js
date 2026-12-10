import { supabase, showMessage } from "./supabase.js";

const form = document.querySelector("#form-paciente-login");
const feedback = document.querySelector("#patient-login-feedback");
const params = new URLSearchParams(window.location.search);

if (params.get("access") === "denied") {
  showMessage(feedback, "Esta página é exclusiva para contas com perfil de paciente.", true);
} else if (params.get("access") === "error") {
  showMessage(feedback, "Não foi possível verificar a sessão. Tente novamente.", true);
}

try {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (session) {
    const role = session.user.app_metadata?.role;
    if (role === "paciente") window.location.replace("paciente.html");
    else if (["admin", "recepcao"].includes(role)) {
      await supabase.auth.signOut();
      showMessage(feedback, "Sua conta é da equipe. Use o acesso da equipe.", true);
    }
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
    const { data, error } = await supabase.auth.signInWithPassword({
      email: form.elements.email.value.trim(),
      password: form.elements.password.value
    });
    if (error) throw error;
    const role = data.user?.app_metadata?.role;
    if (role === "paciente") {
      window.location.replace("paciente.html");
      return;
    }
    await supabase.auth.signOut();
    showMessage(feedback, "Esta conta não possui perfil de paciente. Use o acesso da equipe, se aplicável.", true);
  } catch (error) {
    console.error("Falha no login do paciente:", error);
    showMessage(feedback, "Não foi possível entrar. Confira o e-mail, a senha e a conexão.", true);
  } finally {
    button.disabled = false;
  }
});