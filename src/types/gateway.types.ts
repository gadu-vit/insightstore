export type PaymentStatus = "pending" | "approved" | "declined" | "failed";

export interface PaymentRequest {
  amount: number;
  currency: "BRL";
  reference: string;
  method: "pix";
}

export interface PaymentResponse {
  id: string;
  status: PaymentStatus;
  amount?: number;
  pix_code?: string;
  environment: string;
  simulated: boolean;
}
