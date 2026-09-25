const SECRET_KEY = process.env.KHALTI_SECRET_KEY as string;
const BASE_URL = process.env.KHALTI_BASE_URL

export const initiateKhaltiPayment = async (params: {
  amount: number;
  purchaseOrderId: string;
  purchaseOrderName: string;
  returnUrl: string;
  websiteUrl: string;
}) => {
  const res = await fetch(`${BASE_URL}/epayment/initiate/`, {
    method: "POST",
    headers: {
      Authorization: `Key ${SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      return_url: params.returnUrl,
      website_url: params.websiteUrl,
      amount: Math.round(params.amount * 100),
      purchase_order_id: params.purchaseOrderId,
      purchase_order_name: params.purchaseOrderName,
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || "Khalti initiate failed");

  return data as { pidx: string; payment_url: string };
};

export const lookupKhaltiPayment = async (pidx: string) => {
  const res = await fetch(`${BASE_URL}/epayment/lookup/`, {
    method: "POST",
    headers: {
      Authorization: `Key ${SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ pidx }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || "Khalti lookup failed");

  return data as { status: string; total_amount: number; transaction_id: string | null };
};