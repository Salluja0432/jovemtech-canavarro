import { supabase, showMessage } from "./supabase.js";
import { isCpfValid, isFullNameValid, isPhoneValid, isDatePastOrToday, isDateTodayOrLater, validateFields } from "./validation.js";

const feedback = document.querySelector("#patient-feedback");
const profileSetup = document.querySelector("#profile-setup");
const profileForm = document.querySelector("#profile-form");
const dashboard = document.querySelector("#patient-dashboard");
const bookingForm = document.querySelector("#booking-form");
const appointmentsTarget = document.querySelector("#patient-appointments");

const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
if (sessionError || !sessionData.session) {
  window.location.replace("paciente-login.html");
  throw new Error("Sessão não encontrada.");
}

const session = sessionData.session;
const user = session.user;
if (user.app_metadata?.role !== "paciente") {
  const destination = ["admin", "recepcao"].includes(user.app_metadata?.role) ? "painel.html" : "login.html?access=denied";
  window.location.replace(destination);
  throw new Error("Perfil não autorizado.");
}

document.querySelector("#patient-identity").textContent = "Paciente";
document.querySelector("#patient-email").textContent = user.email ?? "";
document.querySelector("#logout").addEventListener("click", async () => {
  await supabase.auth.signOut();
  window.location.replace("paciente-login.html");
});

let patient = null;
let clinics = [];
let doctors = [];

function localDateISO() {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
}

function makeOption(value, label) {
  const option = document.createElement("option");
  option.value = String(value);
  option.textContent = label;
  return option;
}

function safeCell(value, header = false) {
  const cell = document.createElement(header ? "th" : "td");
  cell.textContent = value ?? "—";
  return cell;
}

async function loadPatient() {
  const { data, error } = await supabase.from("paciente")
    .select("id_paciente,nome,cpf,dt_nascimento,telefone,email,endereco")
    .eq("auth_user_id", user.id).maybeSingle();
  if (error) throw error;
  patient = data;
  if (!patient) {
    profileSetup.hidden = false;
    dashboard.hidden = true;
    showMessage(feedback, "Complete seu cadastro para acessar os agendamentos.");
    return false;
  }
  profileSetup.hidden = true;
  dashboard.hidden = false;
  document.querySelector("#profile-summary").textContent =
    patient.nome + " · CPF " + patient.cpf + (patient.telefone ? " · " + patient.telefone : "");
  return true;
}

async function loadBookingOptions() {
  const [clinicResult, doctorResult] = await Promise.all([
    supabase.from("clinica").select("id_clinica,nome_fantasia,razao_social").order("nome_fantasia"),
    supabase.from("medico").select("id_medico,nome,crm").order("nome")
  ]);
  if (clinicResult.error) throw clinicResult.error;
  if (doctorResult.error) throw doctorResult.error;
  clinics = clinicResult.data ?? [];
  doctors = doctorResult.data ?? [];

  const clinicSelect = bookingForm.elements.id_clinica;
  clinicSelect.replaceChildren(makeOption("", "Selecione a clínica"));
  clinics.forEach((clinic) => clinicSelect.append(makeOption(clinic.id_clinica, clinic.nome_fantasia || clinic.razao_social)));

  const doctorSelect = bookingForm.elements.id_medico;
  doctorSelect.replaceChildren(makeOption("", "Selecione o médico"));
  doctors.forEach((doctor) => doctorSelect.append(makeOption(doctor.id_medico, doctor.nome + " — CRM " + doctor.crm)));

  if (!clinics.length || !doctors.length) {
    showMessage(feedback, "Ainda não há clínicas ou médicos disponíveis para agendamento.", true);
  }
}

async function loadAppointments() {
  const { data, error } = await supabase.from("consulta")
    .select("id_consulta,id_paciente,id_medico,id_clinica,data_consulta,hora_consulta,status,motivo")
    .eq("id_paciente", patient.id_paciente)
    .order("data_consulta", { ascending: false })
    .order("hora_consulta", { ascending: false });
  if (error) throw error;

  const doctorById = new Map(doctors.map((row) => [String(row.id_medico), row]));
  const clinicById = new Map(clinics.map((row) => [String(row.id_clinica), row]));
  appointmentsTarget.replaceChildren();
  if (!data?.length) {
    appointmentsTarget.textContent = "Você ainda não possui consultas registradas.";
    return;
  }

  const table = document.createElement("table");
  const head = document.createElement("tr");
  ["Data", "Horário", "Médico", "Clínica", "Situação"].forEach((label) => head.append(safeCell(label, true)));
  const thead = document.createElement("thead");
  thead.append(head);
  const tbody = document.createElement("tbody");
  data.forEach((appointment) => {
    const doctor = doctorById.get(String(appointment.id_medico));
    const clinic = clinicById.get(String(appointment.id_clinica));
    const row = document.createElement("tr");
    row.append(
      safeCell(new Date(appointment.data_consulta + "T12:00:00").toLocaleDateString("pt-BR")),
      safeCell(String(appointment.hora_consulta).slice(0, 5)),
      safeCell(doctor?.nome || "Médico"),
      safeCell(clinic?.nome_fantasia || clinic?.razao_social || "Clínica"),
      safeCell(appointment.status)
    );
    tbody.append(row);
  });
  table.append(thead, tbody);
  appointmentsTarget.append(table);
}

profileForm.addEventListener("input", (event) => event.target.setCustomValidity(""));

profileForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!validateFields(profileForm, [
    ["nome", isFullNameValid, "Informe nome e sobrenome, usando letras."],
    ["cpf", isCpfValid, "Informe um CPF válido, com 11 dígitos verificadores corretos."],
    ["telefone", (value) => !value.trim() || isPhoneValid(value), "Informe um telefone com 8 a 15 números."],
    ["dt_nascimento", isDatePastOrToday, "Informe uma data de nascimento válida, que não esteja no futuro."]
  ])) {
    showMessage(document.querySelector("#profile-feedback"), "Revise os campos destacados antes de salvar.", true);
    return;
  }
  const button = profileForm.querySelector('button[type="submit"]');
  button.disabled = true;
  const profileFeedback = document.querySelector("#profile-feedback");
  showMessage(profileFeedback, "Salvando cadastro...");
  try {
    const payload = {
      auth_user_id: user.id,
      cpf: profileForm.elements.cpf.value.replace(/\D/g, ""),
      nome: profileForm.elements.nome.value.trim(),
      dt_nascimento: profileForm.elements.dt_nascimento.value,
      telefone: profileForm.elements.telefone.value.trim() || null,
      email: user.email ?? null,
      endereco: profileForm.elements.endereco.value.trim() || null
    };
    const { error } = await supabase.from("paciente").insert(payload);
    if (error) {
      if (error.code === "23505") throw new Error("Este CPF já está cadastrado ou esta conta já possui um registro. Procure a recepção para vincular seu cadastro existente.");
      if (error.code === "42501") throw new Error("O banco bloqueou o cadastro por permissão. Entre em contato com a administração.");
      throw error;
    }
    profileForm.reset();
    await initializeDashboard();
    showMessage(feedback, "Cadastro concluído. Sua área do paciente está pronta.");
  } catch (error) {
    console.error("Falha ao salvar perfil do paciente:", error);
    showMessage(profileFeedback, error.message || "Não foi possível salvar o cadastro. Confira os dados e tente novamente.", true);
  } finally {
    button.disabled = false;
  }
});

bookingForm.addEventListener("input", (event) => event.target.setCustomValidity(""));

bookingForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!validateFields(bookingForm, [["data_consulta", isDateTodayOrLater, "A data da consulta deve ser hoje ou uma data futura."]])) {
    showMessage(document.querySelector("#booking-feedback"), "Escolha uma data válida para a consulta.", true);
    return;
  }
  const button = bookingForm.querySelector('button[type="submit"]');
  button.disabled = true;
  const bookingFeedback = document.querySelector("#booking-feedback");
  showMessage(bookingFeedback, "Registrando solicitação...");
  try {
    const payload = {
      id_paciente: patient.id_paciente,
      id_medico: Number(bookingForm.elements.id_medico.value),
      id_clinica: Number(bookingForm.elements.id_clinica.value),
      data_consulta: bookingForm.elements.data_consulta.value,
      hora_consulta: bookingForm.elements.hora_consulta.value,
      motivo: bookingForm.elements.motivo.value.trim() || null
    };
    const { error } = await supabase.from("consulta").insert(payload);
    if (error) {
      if (error.code === "23505") throw new Error("Este horário já está ocupado para o médico selecionado. Escolha outro horário.");
      if (error.code === "42501") throw new Error("A solicitação foi bloqueada pelas permissões do banco.");
      throw error;
    }
    bookingForm.reset();
    bookingForm.elements.data_consulta.min = localDateISO();
    await loadAppointments();
    showMessage(bookingFeedback, "Consulta solicitada e registrada na sua área.");
  } catch (error) {
    console.error("Falha ao solicitar consulta:", error);
    showMessage(bookingFeedback, error.message || "Não foi possível solicitar a consulta. Verifique os dados e tente novamente.", true);
  } finally {
    button.disabled = false;
  }
});

async function initializeDashboard() {
  const hasPatient = await loadPatient();
  if (!hasPatient) return;
  await loadBookingOptions();
  await loadAppointments();
}

try {
  bookingForm.elements.data_consulta.min = localDateISO();
  await initializeDashboard();
  if (patient) showMessage(feedback, "Acesso autenticado. Seus dados são carregados de forma individual.");
} catch (error) {
  console.error("Erro ao carregar área do paciente:", error);
  showMessage(feedback, "Não foi possível carregar sua área. Verifique a conexão e tente novamente.", true);
}
