const resumeCloud = (() => {
  const { url, publishableKey } = globalThis.resumeCloudConfig ?? {};
  const project = typeof url === 'string' ? url.trim().replace(/\/+$/, '') : '';
  const key = typeof publishableKey === 'string' ? publishableKey.trim() : '';
  const configured = /^https:\/\/[a-z\d-]+\.supabase\.co$/i.test(project) && key.startsWith('sb_publishable_');
  let editorClient;

  async function read() {
    const response = await fetch(`${project}/rest/v1/resume?select=content,revision&id=eq.1`, {
      cache: 'no-store',
      headers: { apikey: key },
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) throw new Error('Unable to fetch published resume');
    const [resume] = await response.json();
    return resume ?? null;
  }

  function editor() {
    if (editorClient) return editorClient;
    editorClient = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js';
      script.crossOrigin = 'anonymous';
      script.integrity = 'sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p';
      script.onload = () => {
        try {
          resolve(globalThis.supabase.createClient(project, key, {
            auth: { detectSessionInUrl: false }
          }));
        } catch (error) {
          reject(error);
        }
      };
      script.onerror = () => {
        script.remove();
        reject(new Error('Unable to load sign-in component'));
      };
      document.head.appendChild(script);
    }).catch(error => {
      editorClient = undefined;
      throw error;
    });
    return editorClient;
  }

  return { configured, read, editor };
})();
