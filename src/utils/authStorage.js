/**
 * Shared Auth Storage across subdomains (*.dineviq.com)
 * Handles localStorage, sessionStorage and cross-subdomain cookie synchronization.
 */

// Helper to determine the top domain for cookie setting (.dineviq.com or .dev-dineviq.com)
const getCookieDomain = () => {
  if (typeof window === 'undefined') return '';
  const host = window.location.hostname.toLowerCase();
  // Isolate dev cookies so dev session never overrides or conflicts with production
  if (host.includes('dev-dineviq.com')) {
    return '; domain=.dev-dineviq.com';
  }
  if (host.startsWith('dev.')) {
    // Isolate specifically to the dev subdomain
    return `; domain=${host}`;
  }
  if (host.includes('dineviq.com')) {
    return '; domain=.dineviq.com';
  }
  return '';
};

// Airtight cookie obliteration across all domains, subdomains, paths, and SameSite policies
const obliterateCookie = (name) => {
  if (typeof document === 'undefined') return;
  const host = window.location.hostname.toLowerCase();
  const domainParts = host.split('.');

  // Collect all domain variations: empty (host-only), host, .host, parent domains, .dineviq.com, etc.
  const domains = ['', host, `.${host}`];
  for (let i = 0; i < domainParts.length - 1; i++) {
    const parent = domainParts.slice(i).join('.');
    if (parent && !domains.includes(parent)) domains.push(parent);
    if (parent && !domains.includes(`.${parent}`)) domains.push(`.${parent}`);
  }
  domains.push('.dineviq.com', 'dineviq.com', '.dev-dineviq.com', 'dev-dineviq.com');

  const paths = ['/', window.location.pathname, ''];
  const sameSites = ['Lax', 'Strict', 'None'];

  domains.forEach((d) => {
    paths.forEach((p) => {
      const dAttr = d ? `; domain=${d}` : '';
      const pAttr = p ? `; path=${p}` : '; path=/';

      sameSites.forEach((s) => {
        const secureStr = s === 'None' || window.location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = `${name}=;${dAttr}${pAttr}; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=${s}${secureStr}`;
      });
      document.cookie = `${name}=;${dAttr}${pAttr}; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
    });
  });
};

export const setSharedAuth = (token, user) => {
  if (!token) return;
  try {
    const userStr = typeof user === 'string' ? user : JSON.stringify(user);
    localStorage.setItem('token', token);
    if (userStr) localStorage.setItem('user', userStr);

    if (typeof document !== 'undefined') {
      const domainAttr = getCookieDomain();
      const secureAttr = window.location.protocol === 'https:' ? '; Secure' : '';
      const maxAge = 60 * 60 * 24 * 30; // 30 days
      document.cookie = `dineviq_token=${encodeURIComponent(token)}${domainAttr}; path=/; max-age=${maxAge}; SameSite=Lax${secureAttr}`;
      if (userStr) {
        document.cookie = `dineviq_user=${encodeURIComponent(userStr)}${domainAttr}; path=/; max-age=${maxAge}; SameSite=Lax${secureAttr}`;
      }
    }
  } catch (err) {
    console.error('[authStorage] Failed to set shared auth:', err);
  }
};

export const getSharedAuth = () => {
  let token = null;
  let user = null;
  const isDineviqDomain = typeof window !== 'undefined' && window.location.hostname.toLowerCase().includes('dineviq.com');

  // 1. Read cookies first (shared source of truth across *.dineviq.com)
  let cookieToken = null;
  let cookieUser = null;

  if (typeof document !== 'undefined') {
    try {
      const cookies = document.cookie ? document.cookie.split(';') : [];
      for (const cookie of cookies) {
        const [rawKey, ...valParts] = cookie.trim().split('=');
        const key = rawKey.trim();
        const val = valParts.join('=');
        if (key === 'dineviq_token' && val) {
          cookieToken = decodeURIComponent(val);
        }
        if (key === 'dineviq_user' && val) {
          try {
            cookieUser = JSON.parse(decodeURIComponent(val));
          } catch (_) {}
        }
      }
    } catch (err) {
      console.error('[authStorage] Error reading cookies:', err);
    }
  }

  // If on dineviq.com domain and shared cookie is absent/cleared:
  // User is logged out! Clear any stale localStorage on this subdomain to prevent ghost sessions & loops
  if (isDineviqDomain && !cookieToken) {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('token_exp');
      sessionStorage.clear();
    } catch (_) {}
    return { token: null, user: null };
  }

  // 2. Read localStorage
  try {
    token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    if (userStr) {
      user = JSON.parse(userStr);
    }
  } catch (err) {
    console.error('[authStorage] Error reading localStorage:', err);
  }

  // 3. If cookieToken exists but not in this subdomain's localStorage, sync it into localStorage immediately
  if (cookieToken && (!token || !user)) {
    token = cookieToken;
    user = cookieUser || user;
    try {
      localStorage.setItem('token', token);
      if (user) {
        localStorage.setItem('user', JSON.stringify(user));
      }
    } catch (_) {}
  }

  return { token, user };
};

export const clearSharedAuth = () => {
  try {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('token_exp');
    localStorage.removeItem('serviq_auth_token');
    localStorage.removeItem('adminToken');
    
    // Preserve any flash message for login redirect
    const flashMsg = sessionStorage.getItem('logout_message');
    const flashReason = sessionStorage.getItem('logout_reason');
    sessionStorage.clear();
    if (flashMsg) sessionStorage.setItem('logout_message', flashMsg);
    if (flashReason) sessionStorage.setItem('logout_reason', flashReason);
  } catch (err) {
    console.error('[authStorage] Error clearing storage:', err);
  }

  if (typeof document !== 'undefined') {
    // 1. Specifically obliterate our auth cookies across all domain & path permutations
    obliterateCookie('dineviq_token');
    obliterateCookie('dineviq_user');
    obliterateCookie('token');
    obliterateCookie('user');

    // 2. Also dynamically scan all cookies in document.cookie and obliterate any matching auth keys
    try {
      if (document.cookie) {
        const cookies = document.cookie.split(';');
        for (const cookie of cookies) {
          const rawKey = cookie.trim().split('=')[0]?.trim();
          if (rawKey && (rawKey.includes('token') || rawKey.includes('user') || rawKey.includes('dineviq'))) {
            obliterateCookie(rawKey);
          }
        }
      }
    } catch (_) {}
  }
};


