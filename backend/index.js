import express from 'express';
import cors from 'cors';
import { Resend } from 'resend';

const app = express();
app.use(cors());
app.use(express.json());

const resend = new Resend(process.env.RESEND_API_KEY);

app.post('/send-reminder', async (req, res) => {
    const { to, subject, html } = req.body;

    try {
        const data = await resend.emails.send({
            from: 'Reminders <reminder@yourdomain.com>',
            to,
            subject,
            html,
        });

        res.json({ success: true, data });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, error: error.message });
    }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
    console.log(`Reminder API running on port ${PORT}`);
});
