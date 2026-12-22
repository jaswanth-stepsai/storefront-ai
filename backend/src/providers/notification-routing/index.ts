import { AbstractNotificationProviderService, ModuleProvider, Modules } from "@medusajs/framework/utils";
import sendgrid from "@medusajs/notification-sendgrid";
import { oneAtATime, storeConfig } from "../route";

const SendGrid: any = (sendgrid as any).services[0];

// Emails are sent by the platform (SENDGRID_API_KEY and SENDGRID_FROM in the backend environment). Without them it only logs,
// so orders never fail on email.
class EmailRouter extends AbstractNotificationProviderService {
  static identifier = "sendgrid";
  constructor(protected cradle_: { logger: { info: (m: string) => void } }) { super(); }
  async send(n: any): Promise<any> {
    const { slug } = await storeConfig("email", "Order emails");
    const cfg = { api_key: process.env.SENDGRID_API_KEY, from: process.env.SENDGRID_FROM };
    if (!cfg.api_key || !cfg.from) { this.cradle_.logger.info(`[${slug}] email to ${n?.to} not sent: no email provider connected`); return {}; }
    return oneAtATime(() => new SendGrid(this.cradle_, cfg).send(n));
  }
}
export default ModuleProvider(Modules.NOTIFICATION, { services: [EmailRouter as any] });
