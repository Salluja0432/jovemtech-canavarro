import { supabase, requireStaff, showMessage } from "./supabase.js";
import { onlyDigits, isCpfValid, isCnpjValid, isCrmValid, isFullNameValid, isPhoneValid, validateFields } from "./validation.js";

const access = await requireStaff();
if (!access) throw new Error("Acesso não autorizado.");
if (access.role !== "admin") {
  window.location.replace("painel.html?access=admin-required");
  throw new Error("Esta área exige perfil administrador.");
}

const feedback = document.querySelector("#admin-feedback");
const associationFeedback = document.querySelector("#association-feedback");
const associationForm = document.querySelector("#association-form");

const resources = {
  clinic: {
    table: "clinica",
    formId: "clinic-form",
    feedbackId: "clinic-feedback",
    cancelId: "clinic-cancel",
    key: "id_clinica",
    fields: ["cnpj", "cnes", "razao_social", "nome_fantasia", "telefone", "email", "endereco"],
    label: "clínica",
    successCreate: "Clínica cadastrada.",
    successUpdate: "Clínica atualizada.",
    normalize: (field, value) => field === "cnpj" ? onlyDigits(value) : value
  },
  doctor: {
    table: "medico",
    formId: "doctor-form",
    feedbackId: "doctor-feedback",
    cancelId: "doctor-cancel",
    key: "id_medico",
    fields: ["nome", "cpf", "crm", "telefone", "email"],
    editFields: ["nome", "crm"],
    label: "médico",
    successCreate: "Médico cadastrado.",
    successUpdate: "Médico atualizado.",
    normalize: (field, value) => field === "cpf" ? onlyDigits(value) : field === "crm" ? value.trim().toUpperCase().replace(/\s+/g, "") : value
  },
  specialty: {
    table: "especialidade",
    formId: "specialty-form",
    feedbackId: "specialty-feedback",
    cancelId: "specialty-cancel",
    key: "id_especialidade",
    fields: ["nome", "descricao"],
    label: "especialidade",
    successCreate: "Especialidade cadastrada.",
    successUpdate: "Especialidade atualizada.",
    normalize: (_field, value) => value
  }
};

const state = { clinics: [], doctors: [], specialties: [], associations: [] };

document.querySelector("#logout").addEventListener("click", async () => {
  try {
    await supabase.auth.signOut();
  } finally {
    window.location.replace("login.html");
  }
});

function cell(value, header = false) {
  const element = document.createElement(header ? "th" : "td");
  element.textContent = value ?? "—";
  return element;
}

function actionButton(label, className, handler, ariaLabel = label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.setAttribute("aria-label", ariaLabel);
  button.addEventListener("click", handler);
  return button;
}

function renderTable(targetId, rows, columns, emptyText, config) {
  const target = document.querySelector("#" + targetId);
  target.replaceChildren();
  if (!rows.length) {
    target.textContent = emptyText;
    return;
  }

  const table = document.createElement("table");
  const head = document.createElement("tr");
  columns.forEach(([, label]) => head.append(cell(label, true)));
  head.append(cell("Ações", true));
  const thead = document.createElement("thead");
  thead.append(head);
  const tbody = document.createElement("tbody");

  rows.forEach((row) => {
    const tr = document.createElement("tr");
    columns.forEach(([key]) => tr.append(cell(row[key])));
    const actions = document.createElement("td");
    actions.className = "table-actions";
    actions.append(
      actionButton("Editar", "table-action", () => beginEdit(config, row), "Editar " + (row.nome_fantasia || row.nome || row.razao_social || config.label)),
      actionButton("Excluir", "table-action table-action--danger", () => deleteRecord(config, row), "Excluir " + (row.nome_fantasia || row.nome || row.razao_social || config.label))
    );
    tr.append(actions);
    tbody.append(tr);
  });

  table.append(thead, tbody);
  target.append(table);
}

function formPayload(config, form) {
  const payload = {};
  const fields = form.dataset.editId ? (config.editFields ?? config.fields) : config.fields;
  fields.forEach((field) => {
    const value = form.elements[field].value.trim();
    payload[field] = value ? config.normalize(field, value) : null;
  });
  return payload;
}

function describeError(error) {
  if (error?.code === "23505") return "Já existe um cadastro com um dos identificadores informados.";
  if (error?.code === "23503") return "Não é possível excluir este registro porque ele está vinculado a consultas, contratos ou associações existentes.";
  if (error?.code === "42501") return "A operação foi bloqueada pelas permissões do banco.";
  if (error?.message?.toLowerCase().includes("failed to fetch")) return "Falha de conexão. Verifique a internet e tente novamente.";
  return "Não foi possível concluir a operação. Confira os dados e as permissões.";
}

function resetEdit(config) {
  const form = document.querySelector("#" + config.formId);
  delete form.dataset.editId;
  form.reset();
  config.fields.forEach((field) => { form.elements[field].disabled = false; });
  form.querySelector('button[type="submit"]').textContent =
    config.label === "clínica" ? "Salvar clínica" :
    config.label === "médico" ? "Salvar médico" : "Salvar especialidade";
  document.querySelector("#" + config.cancelId).hidden = true;
}

function beginEdit(config, row) {
  const form = document.querySelector("#" + config.formId);
  form.dataset.editId = row[config.key];
  const editableFields = config.editFields ?? config.fields;
  config.fields.forEach((field) => {
    form.elements[field].disabled = !editableFields.includes(field);
    form.elements[field].value = editableFields.includes(field) ? (row[field] ?? "") : "";
  });
  form.querySelector('button[type="submit"]').textContent = "Salvar alterações";
  document.querySelector("#" + config.cancelId).hidden = false;
  const editNote = config.label === "médico"
    ? "Editando médico. CPF, telefone e e-mail não são carregados para a interface; somente nome e CRM podem ser alterados aqui."
    : "Editando " + config.label + ". Faça as alterações e salve.";
  showMessage(document.querySelector("#" + config.feedbackId), editNote);
  form.querySelector("input, select").focus();
}

async function saveRecord(config, event) {
  event.preventDefault();
  const form = event.currentTarget;
  const message = document.querySelector("#" + config.feedbackId);
  const rules = config.label === "clínica"
    ? [["cnpj", isCnpjValid, "Informe um CNPJ numérico válido, com 14 dígitos verificadores corretos."]]
    : config.label === "médico"
      ? [
          ["nome", isFullNameValid, "Informe nome e sobrenome, usando letras."],
          ["cpf", isCpfValid, "Os 11 dígitos informados não formam um CPF válido. Confira os dois dígitos verificadores."],
          ["crm", isCrmValid, "Use o formato CRM-UF-NÚMERO, por exemplo CRM-SE-12345."],
          ["telefone", (value) => !value.trim() || isPhoneValid(value), "Informe um telefone com 8 a 15 números."]
        ]
      : [];
  if (!validateFields(form, rules)) {
    showMessage(message, "Revise os campos destacados antes de salvar.", true);
    return;
  }

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  showMessage(message, "Salvando...");

  try {
    const payload = formPayload(config, form);
    const editId = form.dataset.editId;
    let result;
    if (editId) {
      result = await supabase.from(config.table).update(payload).eq(config.key, Number(editId)).select(config.key).maybeSingle();
    } else {
      result = await supabase.from(config.table).insert(payload);
    }
    if (result.error) throw result.error;
    if (editId && !result.data) throw new Error("Registro não encontrado ou sem permissão para atualização.");

    resetEdit(config);
    showMessage(message, editId ? config.successUpdate : config.successCreate);
    try {
      await refresh();
    } catch (refreshError) {
      console.error("Falha ao atualizar as listagens:", refreshError);
      showMessage(feedback, "Registro salvo, mas as listagens não puderam ser atualizadas. Recarregue a página.", true);
    }
  } catch (error) {
    console.error("Falha ao salvar " + config.label + ":", error);
    showMessage(message, describeError(error), true);
  } finally {
    button.disabled = false;
  }
}

async function deleteRecord(config, row) {
  if (!window.confirm("Excluir este cadastro de " + config.label + "? Esta ação não pode ser desfeita.")) return;
  try {
    const { data, error } = await supabase
      .from(config.table)
      .delete()
      .eq(config.key, row[config.key])
      .select(config.key)
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("Registro não encontrado ou sem permissão para exclusão.");
    showMessage(feedback, "Cadastro excluído.");
    await refresh();
  } catch (error) {
    console.error("Falha ao excluir " + config.label + ":", error);
    showMessage(feedback, describeError(error), true);
  }
}

function fillSelect(select, rows, valueKey, labelFn, placeholder) {
  const selected = select.value;
  select.replaceChildren(new Option(placeholder, ""));
  rows.forEach((row) => select.add(new Option(labelFn(row), String(row[valueKey]))));
  if (rows.some((row) => String(row[valueKey]) === selected)) select.value = selected;
}

function renderAssociations() {
  const target = document.querySelector("#association-list");
  target.replaceChildren();
  if (!state.associations.length) {
    target.textContent = "Nenhuma associação cadastrada.";
    return;
  }

  const doctors = new Map(state.doctors.map((row) => [row.id_medico, row.nome]));
  const specialties = new Map(state.specialties.map((row) => [row.id_especialidade, row.nome]));
  const table = document.createElement("table");
  const head = document.createElement("tr");
  head.append(cell("Médico", true), cell("Especialidade", true), cell("Ações", true));
  const thead = document.createElement("thead");
  thead.append(head);
  const tbody = document.createElement("tbody");

  state.associations.forEach((association) => {
    const row = document.createElement("tr");
    row.append(
      cell(doctors.get(association.id_medico) ?? "Médico"),
      cell(specialties.get(association.id_especialidade) ?? "Especialidade")
    );
    const actions = document.createElement("td");
    actions.append(actionButton("Desvincular", "table-action table-action--danger", () => removeAssociation(association), "Desvincular " + (doctors.get(association.id_medico) ?? "médico") + " de " + (specialties.get(association.id_especialidade) ?? "especialidade")));
    row.append(actions);
    tbody.append(row);
  });

  table.append(thead, tbody);
  target.append(table);
}

async function removeAssociation(association) {
  if (!window.confirm("Remover a associação entre este médico e esta especialidade?")) return;
  try {
    const { error } = await supabase.from("medico_especialidade")
      .delete()
      .eq("id_medico", association.id_medico)
      .eq("id_especialidade", association.id_especialidade);
    if (error) throw error;
    showMessage(associationFeedback, "Associação removida.");
    await refresh();
  } catch (error) {
    console.error("Falha ao remover associação:", error);
    showMessage(associationFeedback, describeError(error), true);
  }
}

async function refresh() {
  const [clinics, doctors, specialties, associations] = await Promise.all([
    supabase.from("clinica").select("id_clinica,cnpj,cnes,razao_social,nome_fantasia,telefone,email,endereco").order("id_clinica"),
    supabase.from("medico").select("id_medico,nome,crm").order("nome"),
    supabase.from("especialidade").select("id_especialidade,nome,descricao").order("nome"),
    supabase.from("medico_especialidade").select("id_medico,id_especialidade").order("id_medico")
  ]);
  const error = clinics.error || doctors.error || specialties.error || associations.error;
  if (error) throw error;

  state.clinics = clinics.data ?? [];
  state.doctors = doctors.data ?? [];
  state.specialties = specialties.data ?? [];
  state.associations = associations.data ?? [];

  document.querySelector("#count-clinics").textContent = state.clinics.length;
  document.querySelector("#count-doctors").textContent = state.doctors.length;
  document.querySelector("#count-specialties").textContent = state.specialties.length;

  renderTable("clinic-list", state.clinics,
    [["nome_fantasia", "Nome fantasia"], ["razao_social", "Razão social"], ["cnpj", "CNPJ"]],
    "Nenhuma clínica cadastrada.", resources.clinic);
  const doctorRows = state.doctors.map((doctor) => ({
    ...doctor,
    crm_status: isCrmValid(doctor.crm) ? "Formato conferido" : "Revisar formato do CRM"
  }));
  renderTable("doctor-list", doctorRows,
    [["nome", "Médico"], ["crm", "CRM"], ["crm_status", "Validação"]],
    "Nenhum médico cadastrado.", resources.doctor);
  renderTable("specialty-list", state.specialties,
    [["nome", "Especialidade"], ["descricao", "Descrição"]],
    "Nenhuma especialidade cadastrada.", resources.specialty);

  fillSelect(document.querySelector("#association-doctor"), state.doctors, "id_medico",
    (row) => row.nome + " — CRM " + row.crm, "Selecione o médico");
  fillSelect(document.querySelector("#association-specialty"), state.specialties, "id_especialidade",
    (row) => row.nome, "Selecione a especialidade");
  renderAssociations();
}

Object.values(resources).forEach((config) => {
  const form = document.querySelector("#" + config.formId);
  form.addEventListener("input", (event) => event.target.setCustomValidity(""));
  form.addEventListener("submit", (event) => saveRecord(config, event));
  document.querySelector("#" + config.cancelId).addEventListener("click", () => {
    resetEdit(config);
    showMessage(document.querySelector("#" + config.feedbackId), "Edição cancelada.");
  });
});

associationForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = associationForm.querySelector('button[type="submit"]');
  button.disabled = true;
  showMessage(associationFeedback, "Salvando associação...");
  try {
    const payload = {
      id_medico: Number(associationForm.elements.id_medico.value),
      id_especialidade: Number(associationForm.elements.id_especialidade.value)
    };
    const { error } = await supabase.from("medico_especialidade").insert(payload);
    if (error) throw error;
    associationForm.reset();
    showMessage(associationFeedback, "Especialidade vinculada ao médico.");
    await refresh();
  } catch (error) {
    console.error("Falha ao vincular especialidade:", error);
    showMessage(associationFeedback, describeError(error), true);
  } finally {
    button.disabled = false;
  }
});

try {
  await refresh();
  showMessage(feedback, "Acesso de administrador confirmado. Dados carregados do Supabase.");
} catch (error) {
  console.error("Erro na administração:", error);
  showMessage(feedback, describeError(error), true);
}
