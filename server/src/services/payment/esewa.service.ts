import crypto from "crypto";

const SECRET_KEY = process.env.ESEWA_SECRET_KEY as string;
const PRODUCT_CODE = process.env.ESEWA_PRODUCT_CODE;
const FORM_URL = process.env.ESEWA_FORM_URL;
const STATUS_URL = process.env.ESEWA_STATUS_URL;

const sign = (message: string) =>
  crypto.createHmac("sha256", SECRET_KEY).update(message).digest("base64");

export const buildEsewaFormFields = (
  amount: number,
  transactionUuid: string,
  successUrl: string,
  failureUrl: string,
) => {
  const totalAmount = amount.toFixed(2);
  const signature = sign(
    `total_amount=${totalAmount},transaction_uuid=${transactionUuid},product_code=${PRODUCT_CODE}`,
  );

  return {
    formUrl: FORM_URL,
    fields: {
      amount: totalAmount,
      tax_amount: "0",
      total_amount: totalAmount,
      transaction_uuid: transactionUuid,
      product_code: PRODUCT_CODE,
      product_service_charge: "0",
      product_delivery_charge: "0",
      success_url: successUrl,
      failure_url: failureUrl,
      signed_field_names: "total_amount,transaction_uuid,product_code",
      signature,
    },
  };
};

export const decodeEsewaResponse = (data: string) => {
  return JSON.parse(Buffer.from(data, "base64").toString("utf-8"));
};

export const verifyEsewaSignature = (payload: any) => {
  const fields: string[] = payload.signed_field_names.split(",");
  const message = fields.map((f) => `${f}=${payload[f]}`).join(",");
  return sign(message) === payload.signature;
};

export const checkEsewaStatus = async (
  transactionUuid: string,
  totalAmount: number,
) => {
  const url = `${STATUS_URL}?product_code=${PRODUCT_CODE}&total_amount=${totalAmount}&transaction_uuid=${transactionUuid}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("eSewa status check failed");
  const data = await res.json();
  return data;
};
