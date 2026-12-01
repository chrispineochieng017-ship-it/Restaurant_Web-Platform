export function simulatePayment(method) {
  if (method === "mpesa") {
    return {
      status: "Demo payment marked as successful",
      message: "Demonstration only: no Safaricom request or STK Push was made. Never enter an M-Pesa PIN on this website."
    };
  }
  if (method === "cash") {
    return { status: "Payment due on delivery", message: "Cash on delivery is recorded as a demonstration preference." };
  }
  return { status: "Payment due at restaurant", message: "Pay at the restaurant is recorded as a demonstration preference." };
}
