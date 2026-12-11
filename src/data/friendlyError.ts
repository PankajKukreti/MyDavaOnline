// Turns any technical error into a short, friendly message (English / हिंदी).
export function friendlyError(e: any): string {
  const code = String(e?.code || '');
  const msg = String(e?.message || '');
  if (code.includes('unavailable') || code.includes('network') || !navigator.onLine)
    return "Couldn't save. Check internet and try again. / सेव नहीं हुआ। इंटरनेट जांचें और फिर कोशिश करें।";
  if (code.includes('unauthenticated'))
    return 'Please sign in again. / कृपया फिर से साइन इन करें।';
  if (code.includes('invalid-argument') || msg.includes('exceeds') || msg.includes('too large'))
    return 'Limit reached. Remove a few medicines or use a smaller photo. / सीमा पूरी। कुछ दवा हटाएं या छोटी फोटो लगाएं।';
  return 'Something went wrong. Try again or tap Help. / कुछ गड़बड़ हुई। फिर कोशिश करें या Help दबाएं।';
}
