import { supabase, requireStaff, showMessage } from "./supabase.js";
import { isCpfValid, isFullNameValid, isPhoneValid, isDatePastOrToday, isDateTodayOrLater, validateFields } from "./validation.js";

const access = await requireStaff();
if (!access) throw new Error("Acesso não autorizado.");

const feedback = document.querySelector("#painel-feedback");
const patientFeedback = document.querySelector("#patient-feedback");
const appointmentFeedback = document.querySelector("#appointment-feedback");
const patientForm = document.querySelector("#form-paciente");
const appointmentForm = document.querySelector("#form-consulta");
const appointmentList = document.querySelector("#consultas-list");
const patientsList = document.querySelector("#pacientes-list");

function localDateISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

document.querySelector("#user-role").textContent =
  access.role === "admin" ? "Administrador" : "Recepção";
if (access.role === "admin") document.querySelector("#admin-nav").hidden = false;

document.querySelector("#logout").addEventListener("click", async () => {
  await supabase.auth.signOut();
  window.location.replace("login.html");
});

let patients = [];
let doctors = [];
let clinics = [];

function option(value, label) {
  const element = document.createElement("option");
  element.value = value;
  element.textContent = label;
  return element;
}

function fillSelect(select, rows, valueKey, labelFn, placeholder) {
  select.replaceChildren(option("", placeholder));
  rows.forEach((row) => select.append(option(row[valueKey], labelFn(row))));
}

function safeCell(value) {
  const cell = document.createElement("td");
  cell.textContent = value ?? "—";
  return cell;
}

function renderPatients() {
  patientsList.replaceChildren();
  if (!patients.length) {
    patientsList.textContent = "Nenhum paciente cadastrado.";
    return;
  }
  const table = document.createElement("table");
  const head = document.createElement("tr");
  ["Paciente", "CPF", "Telefone", "E-mail"].forEach((label) => {
    const th = document.createElement("th");
    th.textContent = label;
    head.append(th);
  });
  const thead = document.createElement("thead");
  thead.append(head);
  const tbody = document.createElement("tbody");
  patients.forEach((patient) => {
    const row = document.createElement("tr");
    row.append(
      safeCell(patient.nome),
      safeCell(patient.cpf),
      safeCell(patient.telefone),
      safeCell(patient.email)
    );
    tbody.append(row);
  });
  table.append(thead, tbody);
  patientsList.append(table);
}

async function loadReferenceData() {
  const [patientResult, doctorResult, clinicResult] = await Promise.all([
    supabase.from("paciente").select("id_paciente,nome,cpf,telefone,email").order("nome"),
    supabase.from("medico").select("id_medico,nome,crm").order("nome"),
    supabase.from("clinica").select("id_clinica,razao_social,nome_fantasia").order("razao_social")
  ]);

  const firstError = patientResult.error || doctorResult.error || clinicResult.error;
  if (firstError) throw firstError;

  patients = patientResult.data ?? [];
  doctors = doctorResult.data ?? [];
  clinics = clinicResult.data ?? [];

  fillSelect(
    appointmentForm.elements.id_paciente,
    patients,
    "id_paciente",
    (row) => row.nome + " — CPF " + row.cpf,
    "Selecione o paciente"
  );
  fillSelect(
    appointmentForm.elements.id_medico,
    doctors,
    "id_medico",
    (row) => row.nome + " — CRM " + row.crm,
    "Selecione o médico"
  );
  fillSelect(
    appointmentForm.elements.id_clinica,
    clinics,
    "id_clinica",
    (row) => row.nome_fantasia || row.razao_social,
    "Selecione a clínica"
  );

  renderPatients();
}

async function loadAppointments() {
  const { data, error } = await supabase
    .from("consulta")
    .select("id_consulta,id_paciente,id_medico,id_clinica,data_consulta,hora_consulta,status,motivo")
    .order("data_consulta", { ascending: true })
    .order("hora_consulta", { ascending: true });

  if (error) throw error;

  const patientById = new Map(patients.map((row) => [String(row.id_paciente), row]));
  const doctorById = new Map(doctors.map((row) => [String(row.id_medico), row]));
  const clinicById = new Map(clinics.map((row) => [String(row.id_clinica), row]));

  appointmentList.replaceChildren();
  if (!data?.length) {
    appointmentList.textContent = "Nenhuma consulta cadastrada.";
    return;
  }

  const table = document.createElement("table");
  const head = document.createElement("tr");
  ["Data", "Horário", "Paciente", "Médico", "Clínica", "Situação"].forEach((label) => {
    const th = document.createElement("th");
    th.textContent = label;
    head.append(th);
  });
  const thead = document.createElement("thead");
  thead.append(head);
  const tbody = document.createElement("tbody");

  data.forEach((appointment) => {
    const row = document.createElement("tr");
    row.append(
      safeCell(new Date(appointment.data_consulta + "T12:00:00").toLocaleDateString("pt-BR")),
      safeCell(String(appointment.hora_consulta).slice(0, 5)),
      safeCell(patientById.get(String(appointment.id_paciente))?.nome || "Paciente"),
      safeCell(doctorById.get(String(appointment.id_medico))?.nome || "Médico"),
      safeCell(
        clinicById.get(String(appointment.id_clinica))?.nome_fantasia ||
        clinicById.get(String(appointment.id_clinica))?.razao_social || "Clínica"
      ),
      safeCell(appointment.status)
    );
    tbody.append(row);
  });

  table.append(thead, tbody);
  appointmentList.append(table);
}

patientForm.addEventListener("input", (event) => {
  event.target.setCustomValidity("");
  if (event.target.name === "password" || event.target.name === "password_confirmation") {
    patientForm.elements.password_confirmation.setCustomValidity("");
  }
});

patientForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const valid = validateFields(patientForm, [
    ["nome", isFullNameValid, "Informe nome e sobrenome, usando letras."],
    ["cpf", isCpfValid, "Informe um CPF válido, com 11 dígitos verificadores corretos."],
    ["telefone", (value) => !value.trim() || isPhoneValid(value), "Informe um telefone com 8 a 15 números."],
    ["dt_nascimento", (value) => !value || isDatePastOrToday(value), "A data de nascimento não pode estar no futuro."]
  ]);
  if (!valid) {
    showMessage(patientFeedback, "Revise os campos destacados antes de continuar.", true);
    return;
  }

  const password = patientForm.elements.password.value;
  const confirmation = patientForm.elements.password_confirmation.value;
  if (password.length < 8 || password.length > 72) {
    patientForm.elements.password.setCustomValidity("A senha deve ter entre 8 e 72 caracteres.");
    patientForm.elements.password.reportValidity();
    patientForm.elements.password.focus();
    return;
  }
  if (password !== confirmation) {
    patientForm.elements.password_confirmation.setCustomValidity("As senhas não coincidem.");
    patientForm.elements.password_confirmation.reportValidity();
    patientForm.elements.password_confirmation.focus();
    return;
  }

  const button = patientForm.querySelector('button[type="submit"]');
  button.disabled = true;
  showMessage(patientFeedback, "Criando a conta de acesso e cadastrando o paciente...");

  try {
    const payload = {
      nome: patientForm.elements.nome.value.trim().replace(/\\s+/g, " "),
      cpf: patientForm.elements.cpf.value.replace(/\\D/g, ""),
      dt_nascimento: patientForm.elements.dt_nascimento.value || null,
      telefone: patientForm.elements.telefone.value.trim() || null,
      email: patientForm.elements.email.value.trim(),
      password
    };

    const { data, error } = await supabase.functions.invoke("clinicaviva-create-patient-account", { body: payload });
    if (error) {
      const details = data?.error || error.message;
      throw new Error(details || "Não foi possível criar o paciente e sua conta.");
    }
    if (data?.error || !data?.ok) throw new Error(data?.error || "Não foi possível concluir o cadastro.");

    patientForm.reset();
    showMessage(patientFeedback, "Paciente cadastrado e conta de acesso criada. Entregue a senha inicial ao paciente por um canal seguro.");
    try {
      await refresh();
    } catch (refreshError) {
      console.error("Paciente criado, mas o painel não foi atualizado:", refreshError);
      showMessage(patientFeedback, "Paciente e conta criados, mas a listagem não foi atualizada. Recarregue a página.", true);
    }
  } catch (error) {
    console.error("Falha ao criar paciente e conta:", error);
    showMessage(patientFeedback, error.message || "Não foi possível concluir o cadastro.", true);
  } finally {
    button.disabled = false;
  }
});

appointmentForm.addEventListener("input", (event) => event.target.setCustomValidity(""));

appointmentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = appointmentForm.querySelector('button[type="submit"]');
  button.disabled = true;
  showMessage(appointmentFeedback, "Agendando consulta...");

  try {
    const payload = {
      id_paciente: Number(appointmentForm.elements.id_paciente.value),
      id_medico: Number(appointmentForm.elements.id_medico.value),
      id_clinica: Number(appointmentForm.elements.id_clinica.value),
      data_consulta: appointmentForm.elements.data_consulta.value,
      hora_consulta: appointmentForm.elements.hora_consulta.value,
      status: "agendada",
      motivo: appointmentForm.elements.motivo.value.trim() || null
    };
    const { error } = await supabase.from("consulta").insert(payload);
    if (error) throw error;
    appointmentForm.reset();
    appointmentForm.elements.data_consulta.min = localDateISO();
    showMessage(appointmentFeedback, "Consulta registrada com sucesso.");
    try {
      await refresh();
    } catch (refreshError) {
      console.error("Consulta salva, mas houve falha ao atualizar o painel:", refreshError);
      showMessage(appointmentFeedback, "Consulta salva, mas a listagem não foi atualizada. Recarregue a página.", true);
    }
  } catch (error) {
    console.error("Falha ao agendar consulta:", error);
    const message = error.code === "23505"
      ? "Esse médico já possui uma consulta nesse dia e horário."
      : error.code === "23503"
        ? "Paciente, médico ou clínica não encontrado. Atualize a página e tente novamente."
        : error.code === "42501"
          ? "A operação foi bloqueada pelas permissões do banco."
          : "Não foi possível agendar. Verifique a conexão, os dados e as permissões.";
    showMessage(appointmentFeedback, message, true);
  } finally {
    button.disabled = false;
  }
});

async function refresh() {
  await loadReferenceData();
  await loadAppointments();
}

try {
  appointmentForm.elements.data_consulta.min = localDateISO();
  await refresh();
  showMessage(feedback, "Conectado ao banco de dados. Acesso autenticado e autorizado.");
} catch (error) {
  console.error("Erro ao carregar painel:", error);
  showMessage(feedback, "Não foi possível carregar os dados. Verifique a conexão, o banco e as permissões.", true);
}
