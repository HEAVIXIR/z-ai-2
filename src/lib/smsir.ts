import { toEnDigits } from "@/lib/format";

const SMSIR_VERIFY_URL = "https://api.sms.ir/v1/send/verify";

export function isSmsIrConfigured(): boolean {
  const apiKey = process.env.SMSIR_API_KEY?.trim() ?? "";
  const templateId = Number(process.env.SMSIR_OTP_TEMPLATE_ID);
  return Boolean(apiKey) && Number.isSafeInteger(templateId) && templateId > 0;
}

/** Normalize supported Iranian mobile formats to 09xxxxxxxxx. */
export function normalizeSmsIrMobile(input: string): string | null {
  let digits = toEnDigits(input).replace(/\D/g, "");
  if (digits.startsWith("0098")) digits = "0" + digits.slice(4);
  else if (digits.startsWith("98")) digits = "0" + digits.slice(2);
  else if (/^9\d{9}$/.test(digits)) digits = "0" + digits;
  return /^09\d{9}$/.test(digits) ? digits : null;
}

export async function sendSmsIrVerification(mobile: string, code: string): Promise<void> {
  const apiKey = process.env.SMSIR_API_KEY?.trim() ?? "";
  const templateId = Number(process.env.SMSIR_OTP_TEMPLATE_ID);
  const parameterName = process.env.SMSIR_OTP_PARAMETER_NAME?.trim() || "Code";

  if (!apiKey || !Number.isSafeInteger(templateId) || templateId <= 0) {
    throw new Error("SMS.ir is not configured");
  }
  if (!/^09\d{9}$/.test(mobile) || !/^\d{6}$/.test(code)) {
    throw new Error("Invalid SMS verification payload");
  }
  if (!/^[A-Za-z][A-Za-z0-9_]{0,49}$/.test(parameterName)) {
    throw new Error("Invalid SMS.ir template parameter name");
  }

  let response: Response;
  try {
    response = await fetch(SMSIR_VERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/plain",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({
        mobile,
        templateId,
        parameters: [{ name: parameterName, value: code }],
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new Error("SMS.ir delivery failed");
  }

  if (!response.ok) throw new Error("SMS.ir delivery failed");

  let payload: { status?: number } | null = null;
  try {
    payload = JSON.parse(await response.text()) as { status?: number };
  } catch {
    throw new Error("SMS.ir returned an invalid response");
  }
  if (payload?.status !== 1) throw new Error("SMS.ir rejected the verification message");
}
