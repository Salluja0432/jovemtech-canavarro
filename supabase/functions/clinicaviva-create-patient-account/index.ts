import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const PROJECT_URL = Deno.env.get("SUPABASE_URL")!;
const PUBLISHABLE_KEYS = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}");
const SECRET_KEYS = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
const publishableKey = PUBLISHABLE_KEYS.default;
const secretKey = SECRET_KEYS.default;

const authClient = createClient(PROJECT_URL, publishableKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const adminClient = createClient(PROJECT_URL, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function validCpf(cpf: string) {
  if (!/^\d{11}$/.test(cpf) || /^([0-9])\1{10}$/.test(cpf)) return false;
  const digits = cpf.split("").map(Number);
  const calc = (length: number) => {
    const sum = digits.slice(0, length).reduce((total, digit, index) => total + digit * (length + 1 - index), 0);
    const remainder = (sum * 10) % 11;
    return remainder === 10 ? 0 : remainder;
  };
  return calc(9) === digits[9] && calc(10) === digits[10];
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!publishableKey || !secretKey) return json({ error: "Server keys unavailable." }, 500);

  const bearer = (req.headers.get("Authorization") ?? "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (!bearer) return json({ error: "Authentication required." }, 401);

  const { data: callerData, error: callerError } = await authClient.auth.getUser(bearer);
  if (callerError || !callerData.user) return json({ error: "Invalid session." }, 401);
  if (!["admin", "recepcao"].includes(String(callerData.user.app_metadata?.role ?? ""))) {
    return json({ error: "Not authorized." }, 403);
  }

  try {
    const body = await req.json();
    const nome = String(body?.nome ?? "").trim().replace(/\s+/g, " ");
    const cpf = String(body?.cpf ?? "").replace(/\D/g, "");
    const nascimento = String(body?.dt_nascimento ?? "");
    const telefone = String(body?.telefone ?? "").trim();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");

    if (nome.length < 3 || nome.length > 150 || nome.split(" ").filter((part: string) => part.length >= 2).length < 2) {
      return json({ error: "Informe nome e sobrenome válidos." }, 400);
    }
    if (!validCpf(cpf)) return json({ error: "CPF inválido." }, 400);
    if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 150) return json({ error: "E-mail inválido." }, 400);
    if (password.length < 8 || password.length > 72) return json({ error: "A senha deve ter entre 8 e 72 caracteres." }, 400);
    if (telefone && telefone.replace(/\D/g, "").length !== 0 &&
      (telefone.replace(/\D/g, "").length < 8 || telefone.replace(/\D/g, "").length > 15)) {
      return json({ error: "Telefone inválido." }, 400);
    }
    if (nascimento && (!/^\d{4}-\d{2}-\d{2}$/.test(nascimento) || nascimento > new Date().toISOString().slice(0, 10))) {
      return json({ error: "Data de nascimento inválida." }, 400);
    }

    const { data: existingCpf, error: cpfError } = await adminClient
      .from("paciente").select("id_paciente").eq("cpf", cpf).maybeSingle();
    if (cpfError) return json({ error: "Não foi possível verificar o CPF." }, 500);
    if (existingCpf) return json({ error: "Já existe um paciente cadastrado com esse CPF. Solicite à recepção o vínculo da conta existente." }, 409);

    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { role: "paciente" },
      user_metadata: { nome, cpf, telefone: telefone || null, nascimento: nascimento || null },
    });
    if (createError || !created.user) {
      const message = /already|registered|exists/i.test(createError?.message ?? "")
        ? "Este e-mail já possui uma conta."
        : "Não foi possível criar a conta de acesso.";
      return json({ error: message }, 409);
    }

    const { data: patient, error: insertError } = await adminClient.from("paciente").insert({
      auth_user_id: created.user.id,
      cpf,
      nome,
      dt_nascimento: nascimento || null,
      telefone: telefone || null,
      email,
    }).select("id_paciente").single();

    if (insertError || !patient) {
      await adminClient.auth.admin.deleteUser(created.user.id);
      const message = insertError?.code === "23505"
        ? "Já existe um paciente cadastrado com esse CPF."
        : "A conta foi revertida porque não foi possível salvar o cadastro do paciente.";
      return json({ error: message }, 409);
    }

    return json({ ok: true, patientId: patient.id_paciente, userId: created.user.id, message: "Paciente e acesso criados com sucesso." });
  } catch {
    return json({ error: "Não foi possível processar os dados enviados." }, 400);
  }
});
