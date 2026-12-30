import prisma from "../config/prisma";
import { emailPattern, sendEmail } from "./emailService";

const text = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character] || character));
const voucherFrom = (order: any) => Array.isArray(order?.voucherData) ? order.voucherData[0] : undefined;

export const safeOrder = (order: any) => {
  const { voucherData, providerResponse, statusResponse, ...safe } = order || {};
  return safe;
};

export const voucherDetails = (order: any) => {
  const voucher = voucherFrom(order);
  if (!voucher) return null;
  return {
    code: voucher.VoucherGCcode || voucher.VoucherNo || "",
    pin: voucher.Voucherpin || "",
    value: voucher.Value || String(order.denomination || ""),
    expiry: voucher.EndDate || "",
    voucherNumber: voucher.VoucherNo || "",
  };
};

export const canDeliverByEmail = (order: any) => Boolean(order?.recipientEmail && emailPattern.test(order.recipientEmail) && voucherDetails(order)?.code && /success|complete/i.test(order.status));

export const sendVoucherEmail = async (orderId: string) => {
  const order = await (prisma as any).vouchagramOrder.findUnique({ where: { id: orderId } });
  if (!order) throw new Error("Voucher order not found.");
  if (!canDeliverByEmail(order)) throw new Error("A successful voucher and a valid recipient email are required before delivery.");
  const voucher = voucherDetails(order)!;
  const name = text(order.recipientName || "Customer");
  const brand = text(order.brandName || "gift voucher");
  const note = order.deliveryMessage ? `<p>${text(order.deliveryMessage)}</p>` : "";
  try {
    await sendEmail({
      to: order.recipientEmail,
      subject: `${order.brandName || "GYFTR"} gift voucher from GN Alliances`,
      text: `Hello ${order.recipientName || "Customer"},\n\nYour ${order.brandName || "GYFTR"} gift voucher is ready.\nVoucher code: ${voucher.code}\n${voucher.pin ? `PIN: ${voucher.pin}\n` : ""}Value: ${voucher.value}\n${voucher.expiry ? `Valid until: ${voucher.expiry}\n` : ""}${order.deliveryMessage ? `\n${order.deliveryMessage}\n` : ""}\nKeep these details secure.`,
      html: `<div style="font-family:Arial,sans-serif;color:#172033;line-height:1.5"><h2>Your ${brand} voucher is ready</h2><p>Hello ${name},</p>${note}<p><strong>Voucher code:</strong> ${text(voucher.code)}</p>${voucher.pin ? `<p><strong>PIN:</strong> ${text(voucher.pin)}</p>` : ""}<p><strong>Value:</strong> ${text(voucher.value)}</p>${voucher.expiry ? `<p><strong>Valid until:</strong> ${text(voucher.expiry)}</p>` : ""}<p>Please keep these voucher details secure.</p><p>Regards,<br>GN Alliances</p></div>`,
    });
    return await (prisma as any).vouchagramOrder.update({ where: { id: order.id }, data: { emailStatus: "SENT", emailDeliveredAt: new Date(), emailError: null } });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message.replace(/\s+/g, " ").slice(0, 300) : "Email delivery failed.";
    await (prisma as any).vouchagramOrder.update({ where: { id: order.id }, data: { emailStatus: "FAILED", emailError: errorMessage } });
    throw new Error("Voucher was issued, but email delivery failed. Check GN email settings and resend it from Voucher Orders.");
  }
};
