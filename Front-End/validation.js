// Validações compartilhadas dos formulários da ClínicaViva.
// A aplicação é demonstrativa: estas verificações não comprovam identidade ou registro profissional.
export function onlyDigits(value) {
  return String(value ?? "").replace(/\D/g, "");
}

export function isCpfValid(value) {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const calculate = (base, factor) => {
    let sum = 0;
    for (const digit of base) sum += Number(digit) * factor--;
    const remainder = (sum * 10) % 11;
    return remainder === 10 ? 0 : remainder;
  };
  const first = calculate(cpf.slice(0, 9), 10);
  const second = calculate(cpf.slice(0, 10), 11);
  return first === Number(cpf[9]) && second === Number(cpf[10]);
}

export function isCnpjValid(value) {
  const cnpj = onlyDigits(value);
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;
  const calculate = (base, weights) => {
    const sum = base.split("").reduce((total, digit, index) => total + Number(digit) * weights[index], 0);
    const remainder = sum % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };
  const first = calculate(cnpj.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const second = calculate(cnpj.slice(0, 12) + first, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return first === Number(cnpj[12]) && second === Number(cnpj[13]);
}

export function isCrmValid(value) {
  return /^CRM[-/]?[A-Z]{2}[-/]?\d{1,10}$/i.test(String(value ?? "").trim().replace(/\s+/g, ""));
}

export function isFullNameValid(value) {
  const parts = String(value ?? "").trim().split(/\s+/).filter(Boolean);
  return parts.length >= 2 && parts.every((part) => /^[\p{L}][\p{L}'’-]{1,}$/u.test(part));
}

export function isPhoneValid(value) {
  const digits = onlyDigits(value);
  return digits.length >= 8 && digits.length <= 15 && !/^(\d)\1+$/.test(digits);
}

export function isDateTodayOrLater(value) {
  if (!value) return false;
  const today = new Date();
  const localToday = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");
  return value >= localToday;
}

export function validateFields(form, rules) {
  let firstInvalid = null;
  for (const [name, rule, message] of rules) {
    const field = form.elements[name];
    if (!field || field.disabled) continue;
    field.setCustomValidity(rule(field.value) ? "" : message);
    if (!field.validity.valid && firstInvalid === null) firstInvalid = field;
  }
  if (firstInvalid) {
    firstInvalid.reportValidity();
    firstInvalid.focus();
    return false;
  }
  return form.reportValidity();
}

export function isDatePastOrToday(value) {
  if (!value) return false;
  const today = new Date();
  const localToday = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");
  return value <= localToday;
}
