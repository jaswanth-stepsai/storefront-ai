// Every payment and shipping provider a merchant can connect. "ready" ones work today; "soon" ones are listed so
// merchants see what is coming and are not connectable until their integration is built.
export type Field = { key: string; label: string; secret?: boolean; optional?: boolean; hint?: string; options?: string[] };
export type Provider = { id: string; category: "payment" | "shipping"; name: string; blurb: string; status: "ready" | "soon"; fields: Field[]; note?: string };

const SOON = (category: Provider["category"], items: [string, string, string][]): Provider[] =>
  items.map(([id, name, blurb]) => ({ id, category, name, blurb, status: "soon", fields: [] }));

export const CATALOG: Provider[] = [
  // ---- payments
  { id: "razorpay", category: "payment", name: "Razorpay", blurb: "Cards, UPI, netbanking and wallets in India", status: "ready",
    fields: [
      { key: "key_id", label: "Key ID", hint: "Starts with rzp_" },
      { key: "key_secret", label: "Key secret", secret: true },
      { key: "webhook_secret", label: "Webhook secret", secret: true, optional: true, hint: "Needed for payments that finish later" },
      { key: "capture", label: "Take the money", options: ["when the order is placed", "when you mark it paid"], optional: true },
    ] },
  { id: "stripe", category: "payment", name: "Stripe", blurb: "Cards and wallets worldwide", status: "ready",
    fields: [
      { key: "publishable_key", label: "Publishable key", hint: "Starts with pk_" },
      { key: "api_key", label: "Secret key", secret: true, hint: "Starts with sk_" },
      { key: "webhook_secret", label: "Webhook signing secret", secret: true, optional: true, hint: "Starts with whsec_" },
      { key: "capture", label: "Take the money", options: ["when the order is placed", "when you mark it paid"], optional: true },
    ] },
  ...SOON("payment", [["paypal", "PayPal", "PayPal balance and cards"], ["cashfree", "Cashfree", "Cards, UPI and payouts in India"], ["payu", "PayU", "Cards, UPI and EMI in India"], ["phonepe", "PhonePe", "UPI and wallet"],
    ["paytm", "Paytm", "UPI and wallet"], ["ccavenue", "CCAvenue", "Cards and netbanking in India"], ["mollie", "Mollie", "Cards and local methods in Europe"], ["adyen", "Adyen", "Global cards and local methods"],
    ["square", "Square", "Cards in US, Canada, UK, Australia"], ["braintree", "Braintree", "Cards and PayPal"], ["klarna", "Klarna", "Buy now, pay later"]]),
  // ---- shipping
  { id: "delhivery", category: "shipping", name: "Delhivery", blurb: "Live rates and shipment booking across India", status: "ready",
    note: "Rates and booking. Written from Delhivery's integration guide; check with a test shipment first.",
    fields: [
      { key: "api_token", label: "API token", secret: true },
      { key: "pickup_location", label: "Pickup location name", hint: "As registered in Delhivery" },
      { key: "origin_pincode", label: "Pickup pincode" },
    ] },
  { id: "fedex", category: "shipping", name: "FedEx", blurb: "Live international and domestic rates", status: "ready", note: "Live rates. Booking labels is not included yet.",
    fields: [
      { key: "client_id", label: "API key" }, { key: "client_secret", label: "Secret key", secret: true },
      { key: "account_number", label: "Account number" }, { key: "origin_postal", label: "Pickup postal code" },
      { key: "origin_country", label: "Pickup country (2 letters)", optional: true, hint: "Default IN" },
      { key: "environment", label: "Environment", options: ["Live", "Test"], optional: true },
    ] },
  ...SOON("shipping", [["dtdc", "DTDC", "Express and surface in India"], ["velocity", "Velocity", "Courier aggregator in India"], ["shiprocket", "Shiprocket", "Courier aggregator in India"], ["bluedart", "Blue Dart", "Express in India"],
    ["xpressbees", "Xpressbees", "Surface and express in India"], ["ecom", "Ecom Express", "E-commerce delivery in India"], ["dhl", "DHL Express", "International express"], ["ups", "UPS", "Domestic and international"],
    ["shippo", "Shippo", "Multi-carrier rates and labels"], ["easypost", "EasyPost", "Multi-carrier rates and labels"], ["shipstation", "ShipStation", "Multi-carrier shipping"]]),
];
export const providerOf = (id: string) => CATALOG.find((p) => p.id === id);
