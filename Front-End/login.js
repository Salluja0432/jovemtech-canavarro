import { supabase, showMessage } from "./supabase.js";

const form = document.querySelector("#form-login");
const feedback = document.querySelector("#login-feedback");
const params = new URLSearchParams(window.location.search);

if (params.get("access") === "denied") {
  showMessage(feedback, "Esta conta não possui permissão para acessar o painel da equipe.", true);
}

const { data: { session } } = await supabase.auth.getSession();
if (session && ["admin", "recepcao"].includes(session.user.app_metadata?.role)) {
  window.location.replace("painel.html");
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
    if (!["admin", "recepcao"].includes(role)) {
      await supabase.auth.signOut();
      showMessage(feedback, "Conta sem perfil de equipe autorizado. Solicite ao administrador a configuração do acesso.", true);
      return;
    }

    window.location.replace("painel.html");
  } catch (error) {
    console.error("Falha no login:", error);
    showMessage(feedback, "Não foi possível entrar. Confira o e-mail, a senha e a conexão.", true);
  } finally {
    button.disabled = false;
  }
});
