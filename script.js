// ClínicaViva — validação demonstrativa do formulário
// A validação ocorre no navegador; nenhum dado é enviado ou armazenado.

const formulario = document.getElementById("form-cadastro");
const mensagemStatus = document.getElementById("mensagem-status");

const mensagensErro = {
  nome: {
    valueMissing: "Informe o nome completo.",
    tooShort: "Informe nome e sobrenome, com pelo menos 2 letras em cada parte.",
    customError: "Digite um nome completo válido, com nome e sobrenome."
  },
  nascimento: {
    valueMissing: "Informe a data de nascimento.",
    customError: "A data de nascimento não pode estar no futuro."
  },
  cpf: {
    valueMissing: "Informe um CPF fictício para a demonstração.",
    patternMismatch: "O CPF deve conter exatamente 11 números, sem pontos ou traços.",
    customError: "O CPF informado é inválido. Confira os números e os dígitos verificadores."
  },
  telefone: {
    valueMissing: "Informe um telefone fictício.",
    customError: "O telefone deve conter de 8 a 15 números e não pode ser formado pelo mesmo número repetido.",
    patternMismatch: "Use somente números, espaços, parênteses, + ou -."
  },
  email: {
    valueMissing: "Informe o e-mail.",
    typeMismatch: "Digite um endereço de e-mail em formato válido.",
    customError: "O e-mail deve possuir um domínio com extensão, por exemplo, exemplo.com."
  }
};

function cpfValido(cpf) {
  if (!/^[0-9]{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) {
    return false;
  }

  const calcularDigito = (base, pesos) => {
    const soma = base
      .split("")
      .reduce((total, numero, indice) => total + Number(numero) * pesos[indice], 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };

  const primeiro = calcularDigito(cpf.slice(0, 9), [10, 9, 8, 7, 6, 5, 4, 3, 2]);
  const segundo = calcularDigito(cpf.slice(0, 10), [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);

  return primeiro === Number(cpf[9]) && segundo === Number(cpf[10]);
}

function nomeCompletoValido(valor) {
  const nome = valor.trim().replace(/\s+/g, " ");
  const partes = nome.split(" ");
  const formatoPermitido = /^[\p{L}]+(?:[-'][\p{L}]+)*$/u;

  return partes.length >= 2 &&
    partes.every((parte) => formatoPermitido.test(parte) &&
      parte.replace(/[-']/g, "").length >= 2);
}

function dataLocalISO(data = new Date()) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

// Impede datas futuras usando a data local do navegador.
const campoNascimento = document.getElementById("nascimento");
const hoje = dataLocalISO();
campoNascimento.max = hoje;

function validarCampo(campo) {
  const mensagemErro = document.getElementById("erro-" + campo.id);

  // Limpa a validação personalizada anterior antes de reavaliar o campo.
  campo.setCustomValidity("");

  if (campo.id === "nascimento" && campo.value !== "" && campo.value > hoje) {
    campo.setCustomValidity("A data de nascimento não pode estar no futuro.");
  }

  if (campo.id === "nome" && campo.value.trim() !== "" &&
      !nomeCompletoValido(campo.value)) {
    campo.setCustomValidity("Nome completo inválido.");
  }

  if (campo.id === "cpf" && campo.value !== "" && campo.validity.valid &&
      !cpfValido(campo.value)) {
    campo.setCustomValidity("CPF inválido.");
  }

  if (campo.id === "telefone" && campo.value.trim() !== "" &&
      /^[0-9()+ -]+$/.test(campo.value)) {
    const digitos = campo.value.replace(/\D/g, "");
    if (digitos.length < 8 || digitos.length > 15 || /^(\d)\1+$/.test(digitos)) {
      campo.setCustomValidity("Telefone inválido.");
    }
  }

  if (campo.id === "email" && campo.value.trim() !== "" &&
      campo.validity.valid && !/^[^\s@]+@[^\s@]+\.[^\s@.]+$/.test(campo.value)) {
    campo.setCustomValidity("Domínio de e-mail incompleto.");
  }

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

// O evento invalid não borbulha: a captura permite atualizar os erros acessíveis
// quando a validação nativa do navegador impede o envio do formulário.
formulario.addEventListener("invalid", (evento) => {
  if (evento.target.matches("input")) {
    validarCampo(evento.target);
  }
}, true);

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
    "Demonstração concluída: os campos passaram pelas verificações locais. Nenhum dado foi enviado ou salvo. A existência do e-mail e a identidade do titular não foram verificadas.";
});
