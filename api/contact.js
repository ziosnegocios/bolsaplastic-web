// Serverless function for Vercel
// Handles contact form submissions and sends email via Resend

export default async function handler(req, res) {
  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { name, email, phone, message } = req.body;

  // Validation
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Nombre, correo y mensaje son requeridos' });
  }

  if (!email.includes('@')) {
    return res.status(400).json({ error: 'Correo inválido' });
  }

  const RESEND_API_KEY = process.env.RESEND_API_KEY;
  const TO_EMAIL = process.env.TO_EMAIL || 'ventas@bolsaplastic.com';
  const FROM_EMAIL = process.env.FROM_EMAIL || 'contacto@bolsaplastic.com';

  // Build email HTML
  const html = `
    <h2>Nuevo lead de BolsaPlastic</h2>
    <table style="border-collapse:collapse;width:100%;max-width:600px;">
      <tr><td style="padding:10px;border:1px solid #ddd;font-weight:bold;">Nombre</td><td style="padding:10px;border:1px solid #ddd;">${name}</td></tr>
      <tr><td style="padding:10px;border:1px solid #ddd;font-weight:bold;">Correo</td><td style="padding:10px;border:1px solid #ddd;"><a href="mailto:${email}">${email}</a></td></tr>
      ${phone ? `<tr><td style="padding:10px;border:1px solid #ddd;font-weight:bold;">Teléfono</td><td style="padding:10px;border:1px solid #ddd;">${phone}</td></tr>` : ''}
      <tr><td style="padding:10px;border:1px solid #ddd;font-weight:bold;">Mensaje</td><td style="padding:10px;border:1px solid #ddd;white-space:pre-wrap;">${message}</td></tr>
    </table>
    <hr>
    <p style="color:#888;font-size:12px;">Enviado desde el formulario de contacto de BolsaPlastic</p>
  `;

  // If no API key configured, fall back to a simple log + mailto response
  if (!RESEND_API_KEY) {
    console.log('=== NEW LEAD (no Resend key) ===');
    console.log({ name, email, phone, message });
    return res.status(200).json({
      message: 'Mensaje recibido. Pronto te contactaremos.',
      note: 'Modo desarrollo — sin email enviado. Configura RESEND_API_KEY en Vercel.'
    });
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: TO_EMAIL,
        subject: `Nuevo lead: ${name} - BolsaPlastic`,
        html,
        reply_to: email,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error('Resend error:', result);
      return res.status(500).json({ error: 'Error al enviar el mensaje. Intenta de nuevo.' });
    }

    return res.status(200).json({ message: 'Mensaje enviado con éxito. Te contactaremos pronto.' });
  } catch (err) {
    console.error('Resend fetch error:', err);
    return res.status(500).json({ error: 'Error al enviar el mensaje. Intenta de nuevo.' });
  }
}
