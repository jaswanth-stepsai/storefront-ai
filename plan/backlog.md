# Backlog (not scheduled)

- Worker nodes: agent on extra hosts, placement of instances across them
- Custom domains and automatic SSL per storefront
- Billing and plans per store; usage metering
- Real payment go-live checklist per provider; webhooks per store
- Storefront templates marketplace; more section types; image generation for products
- Store import from Shopify/CSV
- Audit log in the backend; SSO/SAML for merchants
- Pre-started process pool for faster wake

- More payment providers (PayPal, Cashfree, PayU, Mollie, Adyen etc.) and carriers (DTDC, Velocity, Shiprocket, Blue Dart, Shippo, EasyPost): each needs an adapter and, for payments, a storefront payment step.
- FedEx shipment booking/labels (rates only today); verify Delhivery/Razorpay against real accounts.
- Redis event bus: carry the store in each queued event.
- Per-store migration runner for Medusa upgrades.
- Check provider keys on save (a test call to Stripe/SendGrid/S3).
- Design engine: video and countdown sections, thumbnails in the layout picker, dragging inside the preview, per-page header/footer, clean up unused uploaded images, self-hosted fonts (Google Fonts today).
