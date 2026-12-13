import express from 'express';
import { verifyWebhookEvent } from '../lib/webhookVerify.js';
import connectDB from '../lib/db.js';
import { User } from '../models/user.js';

const router = express.Router();

router.post('/clerk', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const result = await verifyWebhookEvent({
      body: req.body,
      headers: req.headers,
      secret: process.env.CLERK_WEBHOOK_SECRET,
    });
    if (!result.ok) {
      if (result.reason === 'missing-secret') {
        throw new Error(result.message);
      }
      if (result.reason === 'invalid-signature') {
        console.error('❌ Error verifying webhook:', result.error.message);
      }
      return res.status(result.status).send(result.message);
    }
    const evt = result.event;

    // Handle the event
    if (evt.type === 'user.created') {
      const email = evt.data.email_addresses?.[0]?.email_address;
      const fullName = `${evt.data.first_name || ''} ${evt.data.last_name || ''}`.trim();

      if (!email) {
        return res.status(400).json({ error: 'Missing email in webhook data' });
      }

      await connectDB();
      await User.findOneAndUpdate(
        { email },
        {
          email,
          name: fullName,
          role: 'user',
          image: evt.data.image_url,
        },
        { upsert: true, new: true }
      );

      console.log(`✅ User created/updated: ${email}`);
    }

    res.status(200).json({ message: 'Webhook processed successfully' });

  } catch (err) {
    console.error('❌ Webhook handler failed:', err.message);
    res.status(500).send('Internal Server Error');
  }
});

export default router;