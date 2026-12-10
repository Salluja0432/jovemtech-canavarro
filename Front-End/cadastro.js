import { supabase, showMessage } from "./supabase.js";
import { isCpfValid, isFullNameValid, isPhoneValid, isDatePastOrToday, validateFields } from "./validation.js";

const form = document.querySelector("#form-cadastro");
const feedback = document.querySelector("#mensagem-status");
const birthField = form.elements.nascimento;
const today = new Date();
birthField.max = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");

form.addEventListener("input", (event) => {
  event.target.setCustomValidity("");
  if (event.target.name === "password" || event.target.name === "password_confirmation") {
    form.elements.password_confirmation.setCustomValidity("");
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  feedback.textContent = "";

  const valid = validateFields(form, [
    ["nome", isFullNameValid, "Informe nome e sobrenome válidos."],
    ["cpf", isCpfValid, "Informe um CPF válido, com 11 dígitos verificadores corretos."],
    ["telefone", isPhoneValid, "Informe um telefone com 8 a 15 números."],
    ["nascimento", isDatePastOrToday, "Informe uma data de nascimento válida, que não esteja no futuro."]
  ]);
  if (!valid) {
    showMessage(feedback, "Revise os campos destacados antes de continuar.", true);
    return;
  }

  const password = form.elements.password.value;
  const confirmation = form.elements.password_confirmation.value;
  if (password.length < 8 || password.length > 72) {
    form.elements.password.setCustomValidity("A senha deve ter entre 8 e 72 caracteres.");
    form.elements.password.reportValidity();
    form.elements.password.focus();
    return;
  }
  if (password !== confirmation) {
    form.elements.password_confirmation.setCustomValidity("As senhas não coincidem.");
    form.elements.password_confirmation.reportValidity();
    form.elements.password_confirmation.focus();
    return;
  }

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  showMessage(feedback, "Criando sua conta e vinculando o cadastro ao portal...");
  try {
    const { data, error } = await supabase.auth.signUp({
      email: form.elements.email.value.trim(),
      password,
      options: {
        data: {
          clinicaviva_registration: "patient",
          nome: form.elements.nome.value.trim(),
          cpf: form.elements.cpf.value.replace(/\D/g, ""),
          telefone: form.elements.telefone.value.trim(),
          nascimento: form.elements.nascimento.value
        }
      }
    });
    if (error) {
      console.error("Falha no cadastro do paciente:", error);
      const message = /already registered|already exists/i.test(error.message)
        ? "Este e-mail já possui uma conta. Acesse o portal do paciente ou recupere sua senha."
        : "Não foi possível concluir o cadastro. Confira os dados, verifique se o CPF já está cadastrado e tente novamente.";
      throw new Error(message);
    }

    if (!data.user || (data.user.identities && data.user.identities.length === 0)) {
      form.reset();
      showMessage(feedback, "Se o e-mail puder ser cadastrado, você receberá as instruções para continuar. Se já possui conta, entre no portal.");
      return;
    }

    form.reset();
    if (data.session) {
      const { data: refreshed } = await supabase.auth.refreshSession();
      if (refreshed.session?.user?.app_metadata?.role === "paciente") {
        showMessage(feedback, "Conta criada. Abrindo sua área do paciente...");
        window.location.replace("paciente.html");
        return;
      }
    }
    showMessage(feedback, "Cadastro criado! Se a confirmação de e-mail estiver habilitada, confira sua caixa de entrada e confirme o endereço. Depois, entre no portal com seu e-mail e senha.");
  } catch (error) {
    showMessage(feedback, error.message || "Não foi possível concluir o cadastro. Tente novamente.", true);
  } finally {
    button.disabled = false;
  }
});