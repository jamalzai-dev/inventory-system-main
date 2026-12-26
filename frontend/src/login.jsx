import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { setLanguage, t } from '../../app/i18n.js';
import './login.css';

const html = document.documentElement;
// The public entry reads only explicit display preferences.
let preference;
try {
  preference = JSON.parse(localStorage.getItem('university_it_preferences'));
} catch {
  /* Storage can be unavailable. */
}
html.lang = preference?.lang === 'ps' ? 'ps' : 'en';
html.dir = html.lang === 'ps' ? 'rtl' : 'ltr';
setLanguage(html.lang);
if (typeof preference?.dark === 'boolean') html.dataset.theme = preference.dark ? 'dark' : 'light';
else {
  const systemTheme = matchMedia('(prefers-color-scheme:dark)');
  const sync = () => {
    html.dataset.theme = systemTheme.matches ? 'dark' : 'light';
  };
  sync();
  systemTheme.addEventListener('change', sync);
}

async function authenticate(username, password) {
  const token = await fetch('/api/auth/csrf', { cache: 'no-store', credentials: 'same-origin' });
  if (!token.ok) throw Error();
  const { csrfToken } = await token.json();
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
    body: JSON.stringify({ username, password }),
  });
  if (response.ok && (await response.json()).authenticated === true) return null;
  return response.status === 401 ? 'wrongLogin' : response.status === 429 ? 'limitLogin' : 'failedLogin';
}

function Login() {
  const [lang, setLang] = useState(html.lang);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  function language() {
    const next = lang === 'en' ? 'ps' : 'en';
    html.lang = next;
    html.dir = next === 'ps' ? 'rtl' : 'ltr';
    setLanguage(next);
    setLang(next);
    try {
      const dark = html.dataset.theme
        ? html.dataset.theme === 'dark'
        : matchMedia('(prefers-color-scheme: dark)').matches;
      localStorage.setItem('university_it_preferences', JSON.stringify({ lang: next, dark }));
    } catch {
      /* Sign-in still works when preferences cannot be saved. */
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (pending.current) return;
    const { username, password } = e.currentTarget.elements;
    const missing = [username, password].filter((input) => !input.value.trim());
    if (missing.length) {
      setError('missingLogin');
      missing.forEach((input) => input.setAttribute('aria-invalid', 'true'));
      missing[0].focus();
      return;
    }
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      const failure = await authenticate(username.value.trim(), password.value);
      if (!failure) {
        location.replace('/' + location.hash);
        return;
      }
      setError(failure);
    } catch {
      setError('failedLogin');
    }
    password.value = '';
    pending.current = false;
    setBusy(false);
  }
  return (
    <main className="login-shell">
      <section className="login-card" aria-labelledby="login-title">
        <button type="button" className="locale" onClick={language} lang={lang === 'en' ? 'ps' : 'en'}>
          {lang === 'en' ? 'پښتو' : 'English'}
        </button>
        <div className="logo-space">
          <img src="/assets/IT_Logo.png" width="96" height="96" alt="" />
        </div>
        <p className="intro">{t('university')}</p>
        <h1 id="login-title">{t('brand')}</h1>
        <form
          id="login-form"
          noValidate
          onSubmit={submit}
          aria-busy={busy}
          onInput={(e) => e.target.removeAttribute('aria-invalid')}
        >
          <label htmlFor="username">{t('username')}</label>
          <input
            id="username"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck="false"
            maxLength={100}
            required
            dir="auto"
          />
          <label htmlFor="password">{t('password')}</label>
          <div className="password-field">
            <input
              id="password"
              name="password"
              type={visible ? 'text' : 'password'}
              autoComplete="current-password"
              required
              dir="ltr"
            />
            <button
              id="show-password"
              type="button"
              aria-controls="password"
              aria-pressed={visible}
              aria-label={t(visible ? 'hidePassword' : 'showPassword')}
              onClick={() => setVisible(!visible)}
            >
              {t(visible ? 'hide' : 'show')}
            </button>
          </div>
          <p id="login-error" role="alert" hidden={!error}>
            {error && t(error)}
          </p>
          <button type="submit" className="submit" id="login-submit" disabled={busy}>
            <span id="submit-label">{t(busy ? 'signingIn' : 'signIn')}</span>
          </button>
        </form>
        <p>{t('authorized')}</p>
      </section>
    </main>
  );
}
createRoot(document.getElementById('app')).render(<Login />);
