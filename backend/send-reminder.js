import { Resend } from 'resend';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const resend = new Resend(process.env.RESEND_API_KEY);

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

export async function sendReminder(reminder) {
    const { user_email, title } = reminder;

    // 1) Στείλε email
    await resend.emails.send({
        from: 'Reminders App <no-reply@yourdomain.com>',
        to: user_email,
        subject: 'Υπενθύμιση',
        html: `<p>Μην ξεχάσεις: <strong>${title}</strong></p>`
    });

    // 2) Μαρκάρουμε το reminder ως sent
    await supabase
        .from('reminders')
        .update({ sent: true })
        .eq('id', reminder.id);
}
