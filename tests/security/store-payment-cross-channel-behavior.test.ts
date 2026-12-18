import { beforeEach, describe, expect, it, vi } from "vitest";

let mockUser: any = { id: "buyer-1", mobile: "09120000000", mobileVerified: true, isAdmin: false };
let transactionDepth = 0;
let mockOrder: any = {
  id: "order-1",
  orderNumber: "HV-ORDER-1",
  userId: "buyer-1",
  customerId: "customer-1",
  customer: { id: "customer-1", phone: "09120000000" },
  status: "PENDING",
  paymentStatus: "UNPAID",
  totalIrr: 1000000,
  currencyRateAtOrder: 100000,
  marginPercentAtOrder: 0,
  payments: [],
};

const mockStoreDb = {
  order: {
    findUnique: vi.fn(async () => mockOrder),
    update: vi.fn(async (args: any) => ({ id: "order-1", ...args.data })),
  },
  payment: {
    findFirst: vi.fn(async () => null),
    findUnique: vi.fn(async () => ({ status: "APPROVED" })),
    findMany: vi.fn(async () => []),
    create: vi.fn(async (args: any) => ({ id: "payment-1", ...args.data })),
    updateMany: vi.fn(async () => ({ count: 1 })),
  },
  auditOutbox: { create: vi.fn(async () => ({ id: "audit-1" })) },
  $queryRawUnsafe: vi.fn(async () => []),
  $transaction: vi.fn(async (fn: any) => { transactionDepth += 1; try { return await fn(mockStoreDb); } finally { transactionDepth -= 1; } }),
};

vi.mock("@/lib/store-db", () => ({ storeDb: mockStoreDb }));
vi.mock("@/lib/store-auth", () => ({ getStoreUserWithRole: async () => mockUser }));
vi.mock("@/lib/csrf", () => ({ checkCsrf: () => true }));
vi.mock("@/lib/store-audit-outbox", () => ({ enqueueAuditOutbox: vi.fn(async () => undefined) }));
vi.mock("@/lib/store-zarinpal", () => ({
  requestPayment: vi.fn(async () => ({
    authority: "authority-1",
    gatewayUrl: "https://gateway.example.test/pay/authority-1",
    method: "ZARINPAL",
  })),
  verifyPayment: vi.fn(async () => ({ success: true, refId: "ref-verified-1" })),
}));

const manualRoute = await import("@/app/api/store/payments/manual/route");
const callbackRoute = await import("@/app/api/store/payments/gateway/callback/route");
const gatewayRequestRoute = await import("@/app/api/store/payments/gateway/request/route");
const zarinpal = await import("@/lib/store-zarinpal");

function post(url: string, body: unknown) {
  return new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  mockUser = { id: "buyer-1", mobile: "09120000000", mobileVerified: true, isAdmin: false };
  mockOrder = {
    id: "order-1", orderNumber: "HV-ORDER-1", userId: "buyer-1", customerId: "customer-1",
    customer: { id: "customer-1", phone: "09120000000" }, status: "PENDING", paymentStatus: "UNPAID",
    totalIrr: 1000000, currencyRateAtOrder: 100000, marginPercentAtOrder: 0, payments: [],
  };
  vi.clearAllMocks();
  mockStoreDb.order.findUnique.mockImplementation(async () => mockOrder);
  mockStoreDb.order.update.mockImplementation(async (args: any) => ({ id: "order-1", ...args.data }));
  mockStoreDb.payment.findFirst.mockResolvedValue(null);
  mockStoreDb.payment.findUnique.mockResolvedValue({ status: "APPROVED" });
  mockStoreDb.payment.findMany.mockResolvedValue([]);
  mockStoreDb.payment.create.mockImplementation(async (args: any) => ({ id: "payment-1", ...args.data }));
  mockStoreDb.payment.updateMany.mockResolvedValue({ count: 1 });
  mockStoreDb.$queryRawUnsafe.mockResolvedValue([]);
  transactionDepth = 0;
  mockStoreDb.$transaction.mockImplementation(async (fn: any) => { transactionDepth += 1; try { return await fn(mockStoreDb); } finally { transactionDepth -= 1; } });
});

describe("Store payment cross-channel safety", () => {
  it("charges only the remaining balance after approved manual payments", async () => {
    mockOrder.payments = [{ id: "manual-approved", method: "CARD", status: "APPROVED", amountIrr: 400000 }];
    const response = await gatewayRequestRoute.POST(post("https://heavix.test/api/store/payments/gateway/request", { orderId: "order-1" }));
    expect(response.status).toBe(200);
    expect(zarinpal.requestPayment).toHaveBeenCalledWith(expect.objectContaining({ amount: 600000 }));
    expect(mockStoreDb.payment.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ amountIrr: 600000, method: "GATEWAY", status: "PENDING", authority: null, gatewayUrl: null }),
    }));
    expect(mockStoreDb.payment.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "payment-1", status: "PENDING", authority: null, gatewayUrl: null },
      data: expect.objectContaining({ authority: "authority-1", gatewayUrl: "https://gateway.example.test/pay/authority-1" }),
    }));
  });

  it("refuses a gateway request while a manual receipt is pending", async () => {
    mockOrder.payments = [{ id: "manual-pending", method: "CARD", status: "PENDING", amountIrr: 400000 }];
    const response = await gatewayRequestRoute.POST(post("https://heavix.test/api/store/payments/gateway/request", { orderId: "order-1" }));
    expect(response.status).toBe(409);
    expect(zarinpal.requestPayment).not.toHaveBeenCalled();
    expect(mockStoreDb.payment.create).not.toHaveBeenCalled();
  });

  it("refuses a manual receipt while a gateway payment is pending", async () => {
    mockOrder.payments = [{ id: "gateway-pending", method: "GATEWAY", status: "PENDING", amountIrr: 600000 }];
    const response = await manualRoute.POST(post("https://heavix.test/api/store/payments/manual", {
      orderId: "order-1", method: "CARD", amountIrr: 400000,
    }));
    expect(response.status).toBe(409);
    expect(mockStoreDb.payment.create).not.toHaveBeenCalled();
  });

  it("keeps the provider network request outside the database transaction", async () => {
    vi.mocked(zarinpal.requestPayment).mockImplementationOnce(async () => {
      expect(transactionDepth).toBe(0);
      return {
        authority: "authority-1",
        gatewayUrl: "https://gateway.example.test/pay/authority-1",
        method: "ZARINPAL",
      };
    });
    mockStoreDb.payment.findUnique.mockResolvedValue({
      id: "payment-1", status: "PENDING", gateway: "ZARINPAL",
      authority: "authority-1", gatewayUrl: "https://gateway.example.test/pay/authority-1",
    });
    const response = await gatewayRequestRoute.POST(post("https://heavix.test/api/store/payments/gateway/request", { orderId: "order-1" }));
    expect(response.status).toBe(200);
    expect(transactionDepth).toBe(0);
  });

  it("returns a retryable conflict while another gateway intent is still being prepared", async () => {
    mockOrder.payments = [{
      id: "intent-1", method: "GATEWAY", status: "PENDING",
      authority: null, gatewayUrl: null, createdAt: new Date(),
    }];
    const response = await gatewayRequestRoute.POST(post("https://heavix.test/api/store/payments/gateway/request", { orderId: "order-1" }));
    expect(response.status).toBe(409);
    expect(zarinpal.requestPayment).not.toHaveBeenCalled();
    expect(mockStoreDb.payment.create).not.toHaveBeenCalled();
  });

  it("rejects a reserved intent when the provider request fails", async () => {
    vi.mocked(zarinpal.requestPayment).mockRejectedValueOnce(new Error("provider unavailable"));
    const response = await gatewayRequestRoute.POST(post("https://heavix.test/api/store/payments/gateway/request", { orderId: "order-1" }));
    expect(response.status).toBe(502);
    expect(mockStoreDb.payment.updateMany).toHaveBeenCalledWith({
      where: { id: "payment-1", status: "PENDING", authority: null, gatewayUrl: null },
      data: { status: "REJECTED" },
    });
  });

  it("uses the same parameterized order lock for both initiation paths", async () => {
    await gatewayRequestRoute.POST(post("https://heavix.test/api/store/payments/gateway/request", { orderId: "order-1" }));
    expect(mockStoreDb.$queryRawUnsafe).toHaveBeenCalledWith(
      "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", "order-1",
    );
    vi.clearAllMocks();
    mockStoreDb.order.findUnique.mockImplementation(async () => mockOrder);
    mockStoreDb.payment.create.mockImplementation(async (args: any) => ({ id: "payment-1", ...args.data }));
    mockStoreDb.$transaction.mockImplementation(async (fn: any) => fn(mockStoreDb));
    await manualRoute.POST(post("https://heavix.test/api/store/payments/manual", {
      orderId: "order-1", method: "CARD", amountIrr: 100000,
    }));
    expect(mockStoreDb.$queryRawUnsafe).toHaveBeenCalledWith(
      "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", "order-1",
    );
  });
  it("records a verified late gateway capture without reopening a cancelled order", async () => {
    mockOrder.status = "CANCELLED";
    mockOrder.payments = [{
      id: "payment-1", authority: "authority-1", status: "PENDING",
      method: "GATEWAY", gateway: "ZARINPAL", amountIrr: 1000000,
    }];
    mockStoreDb.payment.findMany.mockResolvedValue([{ amountIrr: 1000000 }]);
    const response = await callbackRoute.GET(new Request(
      "https://heavix.test/api/store/payments/gateway/callback?orderId=order-1&Authority=authority-1&Status=OK",
    ));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("review=1");
    expect(mockStoreDb.$queryRawUnsafe).toHaveBeenCalledWith(
      "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", "order-1",
    );
    expect(mockStoreDb.order.update).toHaveBeenCalledWith({
      where: { id: "order-1" },
      data: { paymentStatus: "PAID", status: "CANCELLED" },
    });
    expect(zarinpal.verifyPayment).toHaveBeenCalledWith({
      authority: "authority-1", status: "OK", amount: 1000000,
    });
  });

  it("does not apply a duplicate callback after the payment is already settled", async () => {
    mockOrder.payments = [{
      id: "payment-1", authority: "authority-1", status: "PENDING",
      method: "GATEWAY", gateway: "ZARINPAL", amountIrr: 1000000,
    }];
    mockStoreDb.payment.updateMany.mockResolvedValue({ count: 0 });
    mockStoreDb.payment.findUnique.mockResolvedValue({ status: "APPROVED" });
    const response = await callbackRoute.GET(new Request(
      "https://heavix.test/api/store/payments/gateway/callback?orderId=order-1&Authority=authority-1&Status=OK",
    ));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("payment=success");
    expect(mockStoreDb.order.update).not.toHaveBeenCalled();
  });

});
