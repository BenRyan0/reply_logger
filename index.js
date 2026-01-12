// ============================================
// FILE 1: webhook-receiver/index.js
// ============================================
import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import chalk from 'chalk';
import Reply from './models/Reply.js';

dotenv.config();

const app = express();
app.use(express.json({ limit: '10mb' }));

const PORT = process.env.PORT || 3030;

/* ======================
   MongoDB connection
====================== */
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log(chalk.green('✓ MongoDB connected (Webhook Receiver)')))
  .catch((err) => {
    console.error(chalk.red('MongoDB connection error'), err);
    process.exit(1);
  });

/* ======================
   Webhook Receiver
====================== */
app.post('/webhook/replies', async (req, res) => {
  res.sendStatus(200); // respond immediately

  try {
    const body = req.body;

    const extracted = {
      campaign_id: body.campaign_id,

      email: body.email,
      email_account: body.email_account,
      to_email: body.to_email || body.email_account,

      company_name: body.companyName || '',

      reply_text: body.reply_text || 'No previous messages',
      reply_text_snippet: body.reply_text_snippet || '',

      lead_email: body.lead_email,

      campaign_name: body.campaign_name,
      reply_subject:
        body.payload?.reply_subject ||
        body.reply_subject ||
        'Business Funding Inquiry',

      email_id: body.id || body.email_id || 'none',

      display_name:
        body.firstName || body.lastName
          ? [body.firstName, body.lastName].filter(Boolean).join(' ')
          : body.company || body.companyName || '',

      isProcessed: false,
    };

    await Reply.updateOne(
      { email_id: extracted.email_id },
      { $setOnInsert: extracted },
      { upsert: true }
    );

    console.log(chalk.gray(`📥 Received reply from: ${extracted.lead_email}`));
  } catch (err) {
    console.error(chalk.red('Failed to save reply'), err);
  }
});

/* ======================
   Health Check
====================== */
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'webhook-receiver',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

/* ======================
   Start Server
====================== */
app.listen(PORT, () => {
  console.log(chalk.green(`✓ Webhook Receiver running on port ${PORT}`));
  console.log(chalk.gray(`  Endpoint: POST /webhook/replies`));
});
