import { supabase, requireStaff, showMessage } from "./supabase.js";

const access = await requireStaff();
if (!access) throw new Error("Acesso não autorizado.");
if (access.role !== "admin") {
  window.location.replace("painel.html?access=admin-required");
  throw new Error("Esta área exige perfil administrador.");
}

const feedback = document.querySelector("#admin-feedback");
document.querySelector("#logout").addEventListener("click", async () => {
  await supabase.auth.signOut();
  window.location.replace("login.html");
});

function cell(value, header = false) {
  const element = document.createElement(header ? "th" : "td");
  element.textContent = value ?? "—";
  return element;
}

function renderTable(targetId, rows, columns, emptyText) {
  const target = document.querySelector("#" + targetId);
  target.replaceChildren();
  if (!rows.length) {
    target.textContent = emptyText;
    return;
  }
  const table = document.createElement("table");
  const head = document.createElement("tr");
  columns.forEach(([, label]) => head.append(cell(label, true)));
  const thead = document.createElement("thead");
  thead.append(head);
  const tbody = document.createElement("tbody");
  rows.forEach((row) => {
    const tr = document.createElement("tr");
    columns.forEach(([key]) => tr.append(cell(row[key])));
    tbody.append(tr);
  });
  table.append(thead, tbody);
  target.append(table);
}

async function refresh() {
  const [clinics, doctors, specialties] = await Promise.all([
    supabase.from("clinica").select("id_clinica,nome_fantasia,razao_social,cnpj").order("id_clinica"),
    supabase.from("medico").select("id_medico,nome,crm,cpf").order("nome"),
    supabase.from("especialidade").select("id_especialidade,nome,descricao").order("nome")
  ]);
  const error = clinics.error || doctors.error || specialties.error;
  if (error) throw error;
  const clinicRows = clinics.data ?? [];
  const doctorRows = doctors.data ?? [];
  const specialtyRows = specialties.data ?? [];
  document.querySelector("#count-clinics").textContent = clinicRows.length;
  document.querySelector("#count-doctors").textContent = doctorRows.length;
  document.querySelector("#count-specialties").textContent = specialtyRows.length;
  renderTable("clinic-list", clinicRows, [["nome_fantasia","Nome fantasia"],["razao_social","Razão social"],["cnpj","CNPJ"]], "Nenhuma clínica cadastrada.");
  renderTable("doctor-list", doctorRows, [["nome","Médico"],["crm","CRM"]], "Nenhum médico cadastrado.");
  renderTable("specialty-list", specialtyRows, [["nome","Especialidade"],["descricao","Descrição"]], "Nenhuma especialidade cadastrada.");
}

function bindInsert(formId, table, fields, feedbackId, successText, normalize = (value) => value) {
  const form = document.querySelector("#" + formId);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    showMessage(document.querySelector("#" + feedbackId), "Salvando...");
    const payload = {};
    fields.forEach((field) => {
      const value = form.elements[field].value.trim();
      payload[field] = normalize(field, value) || null;
    });
    const { error } = await supabase.from(table).insert(payload);
    if (error) {
      const message = error.code === "23505"
        ? "Já existe um cadastro com um dos identificadores informados."
        : "Não foi possível salvar. Confira os dados e as permissões.";
      showMessage(document.querySelector("#" + feedbackId), message, true);
    } else {
      form.reset();
      showMessage(document.querySelector("#" + feedbackId), successText);
      try { await refresh(); } catch (refreshError) {
        console.error(refreshError);
        showMessage(feedback, "Registro salvo, mas não foi possível atualizar a listagem.", true);
      }
    }
    button.disabled = false;
  });
}

bindInsert("clinic-form", "clinica", ["cnpj","cnes","razao_social","nome_fantasia","telefone","email","endereco"], "clinic-feedback", "Clínica cadastrada.", (field, value) => field === "cnpj" ? value.replace(/\D/g, "") : value);
bindInsert("doctor-form", "medico", ["nome","cpf","crm","telefone","email"], "doctor-feedback", "Médico cadastrado.", (field, value) => field === "cpf" ? value.replace(/\D/g, "") : value);
bindInsert("specialty-form", "especialidade", ["nome","descricao"], "specialty-feedback", "Especialidade cadastrada.");

try {
  await refresh();
  showMessage(feedback, "Acesso de administrador confirmado. Dados carregados do Supabase.");
} catch (error) {
  console.error("Erro na administração:", error);
  showMessage(feedback, "Não foi possível carregar os cadastros. Verifique a conexão e as permissões.", true);
}
