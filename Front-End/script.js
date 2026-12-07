// ClínicaViva — validação demonstrativa do formulário
// Este código valida os campos no navegador; não envia nem armazena dados.

const formulario = document.getElementById("form-cadastro");
const mensagemStatus = document.getElementById("mensagem-status");

const mensagensErro = {
  nome: {
    valueMissing: "Informe o nome completo.",
    tooShort: "O nome deve ter pelo menos 3 caracteres."
  },
  cpf: {
    valueMissing: "Informe o CPF fictício para a demonstração.",
    patternMismatch: "O CPF deve conter exatamente 11 números, sem pontos ou traços."
  },
  telefone: {
    valueMissing: "Informe um telefone fictício.",
    tooShort: "O telefone deve ter pelo menos 8 caracteres.",
    patternMismatch: "Use somente números, espaços, parênteses, + ou - (de 8 a 20 caracteres)."
  },
  email: {
    valueMissing: "Informe o e-mail.",
    typeMismatch: "Digite um endereço de e-mail válido."
  }
};

function validarCampo(campo) {
  const mensagemErro = document.getElementById("erro-" + campo.id);

  if (campo.validity.valid) {
    mensagemErro.textContent = "";
    mensagemErro.hidden = true;
    campo.setAttribute("aria-invalid", "false");
    return true;
  }

  const errosDoCampo = mensagensErro[campo.id] || {};
  const tipoErro = Object.keys(errosDoCampo).find((tipo) => campo.validity[tipo]);
  mensagemErro.textContent = errosDoCampo[tipoErro] || "Confira o valor informado.";
  mensagemErro.hidden = false;
  campo.setAttribute("aria-invalid", "true");
  return false;
}

formulario.addEventListener("focusout", (evento) => {
  if (evento.target.matches("input")) {
    validarCampo(evento.target);
  }
});

formulario.addEventListener("input", (evento) => {
  if (evento.target.matches("input") &&
      evento.target.getAttribute("aria-invalid") === "true") {
    validarCampo(evento.target);
  }

  mensagemStatus.textContent = "";
});

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();
  mensagemStatus.textContent = "";

  let primeiroCampoInvalido = null;
  const campos = formulario.querySelectorAll("input");

  campos.forEach((campo) => {
    if (!validarCampo(campo) && primeiroCampoInvalido === null) {
      primeiroCampoInvalido = campo;
    }
  });

  if (primeiroCampoInvalido) {
    primeiroCampoInvalido.focus();
    mensagemStatus.textContent = "Revise os campos indicados antes de continuar.";
    return;
  }

  mensagemStatus.textContent =
    "Demonstração concluída: os campos foram validados. Nenhum dado foi enviado ou salvo.";
});
