export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = req.body;

    // Estrai dati utente dal webhook Tidycal
    const userEmail = body?.attendee?.email || body?.email || null;
    const userName = body?.attendee?.name || body?.name || null;

    // Prepara evento per Meta Conversions API
    const eventData = {
      data: [
        {
          event_name: 'Schedule',
          event_time: Math.floor(Date.now() / 1000),
          action_source: 'website',
          user_data: {
            em: userEmail ? [await hashData(userEmail)] : [],
            fn: userName ? [await hashData(userName.split(' ')[0].toLowerCase())] : [],
          },
        },
      ],
    };

    // Invia a Meta Conversions API
    const metaResponse = await fetch(
      `https://graph.facebook.com/v19.0/${process.env.META_PIXEL_ID}/events?access_token=${process.env.META_ACCESS_TOKEN}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData),
      }
    );

    const metaResult = await metaResponse.json();

    if (!metaResponse.ok) {
      console.error('Meta API error:', metaResult);
      return res.status(500).json({ error: 'Meta API error', details: metaResult });
    }

    console.log('Evento Schedule inviato a Meta:', metaResult);
    return res.status(200).json({ success: true, meta: metaResult });

  } catch (error) {
    console.error('Errore webhook:', error);
    return res.status(500).json({ error: error.message });
  }
}

// Hash SHA-256 richiesto da Meta per i dati utente
async function hashData(value) {
  const encoder = new TextEncoder();
  const data = encoder.encode(value.trim().toLowerCase());
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
