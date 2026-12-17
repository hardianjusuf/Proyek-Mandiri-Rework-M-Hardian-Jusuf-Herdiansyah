export async function health() {
  const r = await fetch('/health');
  if (!r.ok) throw new Error('Health check failed');
  return r.json();
}