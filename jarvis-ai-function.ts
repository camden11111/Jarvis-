// Supabase Edge Function. Secrets needed: GROQ_API_KEY and JARVIS_CODE
const cors = { 'Access-Control-Allow-Origin': 'https://camden11111.github.io', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const code = Deno.env.get('JARVIS_CODE');
  if (!code || new URL(req.url).searchParams.get('code') !== code) return json({ reply: 'Wrong JARVIS code.' }, 401);
  const { message = '', context = '', memory = '' } = await req.json();
  const prompt = `Saved notes:\n${String(context).slice(-12000)}\n\nRecent conversation:\n${String(memory).slice(-4000)}\n\nUser: ${String(message).slice(0, 2000)}`;
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Deno.env.get('GROQ_API_KEY')}` },
    body: JSON.stringify({
      model: 'openai/gpt-oss-20b',
      messages: [
        { role: 'system', content: 'You are JARVIS, a calm, confident assistant. Answer in one to three short sentences unless asked for more. Never claim you did an action.' },
        { role: 'user', content: prompt },
      ],
    }),
  });
  const data = await r.json();
  if (!r.ok) return json({ reply: `The AI service returned error ${r.status}.` });
  return json({ reply: data.choices?.[0]?.message?.content || 'I have no answer for that.' });
});
