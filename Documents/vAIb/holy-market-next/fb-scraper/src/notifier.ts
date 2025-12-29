import 'dotenv/config';
import nodemailer from 'nodemailer';

export type MailOptions = {
    subject: string;
    html: string;
};

export async function sendEmail(to: string, { subject, html }: MailOptions): Promise<void> {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.MAIL_FROM || user || 'no-reply@example.com';

    if (!host || !user || !pass) {
        throw new Error('SMTP credentials missing. Set SMTP_HOST, SMTP_USER, SMTP_PASS (and optionally SMTP_PORT, MAIL_FROM).');
    }

    const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
    });

    await transporter.sendMail({ from, to, subject, html });
}

