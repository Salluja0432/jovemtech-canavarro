import { supabase, showMessage } from "./supabase.js";

const form = document.querySelector("#form-login");
const feedback = document.querySelector("#login-feedback");
const params = new URLSearchParams(window.location.search);

if (params.get("access") === "denied") {
  showMessage(feedback, "Esta página é exclusiva para administradores e recepção.", true);
} else if (params.get("access") === "error") {
  showMessage(feedback, "Não foi possível verificar a sessão. Tente novamente.", true);
}

try {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (session) {
    const role = session.user.app_metadata?.role;
    if (["admin", "recepcao"].includes(role)) window.location.replace("painel.html");
    else if (role === "paciente") {
      await supabase.auth.signOut();
      showMessage(feedback, "Sua conta é de paciente. Use o acesso exclusivo do paciente.", true);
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
    if (["admin", "recepcao"].includes(role)) {
      window.location.replace("painel.html");
      return;
    }
    await supabase.auth.signOut();
    showMessage(feedback, "Esta conta não possui perfil de equipe. Pacientes devem usar o acesso próprio.", true);
  } catch (error) {
    console.error("Falha no login da equipe:", error);
    showMessage(feedback, "Não foi possível entrar. Confira o e-mail, a senha e a conexão.", true);
  } finally {
    button.disabled = false;
  }
});