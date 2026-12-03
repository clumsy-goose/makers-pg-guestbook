"use client";

import { useCallback, useEffect, useState } from "react";
import { DICT, LOCALE_LABELS, type Locale } from "@/lib/i18n";
import {
  AuthCard,
  type AuthAction,
  type AuthErrorState,
  type JwtPayload,
  type SessionUser,
} from "./auth-card";
import { CodeShowcase } from "./code-showcase";
import { CheckIcon, DbIcon } from "./icons";

const TOKEN_KEY = "pg_token";
const USER_KEY = "pg_user";
const LOCALE_KEY = "pg_locale";

function decodeJwtPayload(token: string | null): JwtPayload | null {
  if (!token) return null;
  try {
    const raw = token.split(".")[1];
    if (!raw) return null;
    const payload = JSON.parse(
      atob(raw.replace(/-/g, "+").replace(/_/g, "/")),
    ) as JwtPayload;
    if (payload.exp && payload.exp < Date.now() / 1000) return null;
    return payload;
  } catch {
    return null;
  }
}

function initialChar(name: string): string {
  return (String(name || "?").trim()[0] || "?").toUpperCase();
}

export function StarterPage({ initialLocale = "en" }: { initialLocale?: Locale }) {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [tokenPayload, setTokenPayload] = useState<JwtPayload | null>(null);
  const [lastAction, setLastAction] = useState<AuthAction>(null);
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<AuthErrorState | null>(null);

  const t = DICT[locale];

  const clearSession = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    setUser(null);
    setTokenPayload(null);
    setLastAction(null);
    setVerified(false);
    setVerifying(false);
  }, []);

  const verifySession = useCallback(
    async (accessToken: string) => {
      setVerifying(true);
      try {
        const res = await fetch("/api/auth", {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (sessionStorage.getItem(TOKEN_KEY) !== accessToken) return;
        if (res.status === 401) {
          clearSession();
          setError({ message: "unauthorized" });
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as { user?: SessionUser };
          if (data?.user) {
            setUser(data.user);
            sessionStorage.setItem(USER_KEY, JSON.stringify(data.user));
          }
          setVerified(true);
        }
      } catch {
        // Keep current signed-in UI if background check hits transient network error
      } finally {
        setVerifying(false);
      }
    },
    [clearSession],
  );

  // Restore saved locale preference or fall back to hostname rule (.cool -> zh, otherwise en)
  useEffect(() => {
    const savedLocale = localStorage.getItem(LOCALE_KEY);
    if (savedLocale === "en" || savedLocale === "zh") {
      setLocale(savedLocale);
    } else {
      setLocale(window.location.hostname.toLowerCase().includes(".cool") ? "zh" : "en");
    }

    const storedToken = sessionStorage.getItem(TOKEN_KEY);
    const payload = decodeJwtPayload(storedToken);
    if (!storedToken || !payload || !payload.sub) {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
      return;
    }

    let savedUser: SessionUser | null = null;
    try {
      savedUser = JSON.parse(sessionStorage.getItem(USER_KEY) || "null") as SessionUser | null;
    } catch {
      savedUser = null;
    }

    setTokenPayload(payload);
    setUser({
      id: payload.sub,
      email: savedUser?.id === payload.sub ? savedUser.email : "",
      display_name: savedUser?.id === payload.sub ? savedUser.display_name : "",
      created_at: savedUser?.id === payload.sub ? savedUser.created_at : null,
    });
    setLastAction("restored");
    void verifySession(storedToken);
  }, [verifySession]);

  useEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
    document.title = DICT[locale].metaTitle;
  }, [locale]);

  function handleLocaleChange(next: Locale) {
    setLocale(next);
    try {
      localStorage.setItem(LOCALE_KEY, next);
    } catch {
      // Ignore storage quota errors
    }
  }

  function handleAuthSuccess(payload: {
    action: "register" | "login";
    access_token: string;
    user: SessionUser;
  }) {
    sessionStorage.setItem(TOKEN_KEY, payload.access_token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(payload.user));
    setUser(payload.user);
    setTokenPayload(decodeJwtPayload(payload.access_token));
    setLastAction(payload.action);
    setVerified(false);
    setError(null);
    void verifySession(payload.access_token);
  }

  function handleSignOut() {
    clearSession();
    setError(null);
  }

  const navLabel = user?.email || user?.display_name || t.nav.signedInFallback;

  return (
    <div id="app">
      <header className="nav">
        <div className="container">
          <div className="nav-brand">
            <span className="mark">
              <DbIcon />
            </span>
            <span>Makers PostgreSQL</span>
            <span className="sep hidden-sm">/</span>
            <span className="path mono hidden-sm">{t.nav.subtitle}</span>
          </div>

          <div className="nav-right" id="nav-status">
            {user ? (
              <>
                <span className="nav-user hidden-sm" title={navLabel}>
                  <span className="avatar xs">
                    {initialChar(user.display_name || user.email)}
                  </span>
                  <span className="nav-email">{navLabel}</span>
                  <span className="status-dot ok" />
                </span>
                <button
                  type="button"
                  className="btn-secondary btn-xs"
                  data-act="signout"
                  onClick={handleSignOut}
                >
                  {t.nav.signOut}
                </button>
              </>
            ) : (
              <span className="nav-pill hidden-sm">
                <span className="status-dot" />
                <span>{t.nav.pill}</span>
              </span>
            )}

            <div className="lang-switch" role="group" aria-label="Language">
              <button
                type="button"
                className={locale === "zh" ? "on" : ""}
                data-lang="zh"
                aria-pressed={locale === "zh"}
                onClick={() => handleLocaleChange("zh")}
              >
                {LOCALE_LABELS.zh}
              </button>
              <button
                type="button"
                className={locale === "en" ? "on" : ""}
                data-lang="en"
                aria-pressed={locale === "en"}
                onClick={() => handleLocaleChange("en")}
              >
                {LOCALE_LABELS.en}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="container">
            <div className="hero-copy">
              <span className="badge">
                <span className="dot" />
                {t.hero.badge}
              </span>
              <h1>
                {t.hero.titleLine1}
                <br />
                {t.hero.titleLine2}
              </h1>
              <p className="lead">
                {t.hero.leadPrefix}
                <code>edgeone.json</code>
                {t.hero.leadSuffix}
              </p>
              <ul className="facts">
                {t.hero.facts.map((item) => (
                  <li key={item}>
                    <span className="fact-icon">
                      <CheckIcon />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <AuthCard
              locale={locale}
              user={user}
              tokenPayload={tokenPayload}
              lastAction={lastAction}
              verifying={verifying}
              verified={verified}
              error={error}
              onClearError={() => setError(null)}
              onError={setError}
              onAuthSuccess={handleAuthSuccess}
              onSignOut={handleSignOut}
            />
          </div>
        </section>

        <section className="section">
          <div className="container">
            <p className="eyebrow">{t.how.eyebrow}</p>
            <h2>{t.how.title}</h2>
            <p className="lead">{t.how.lead}</p>
            <div className="grid-3">
              {t.how.cards.map((card) => (
                <div className="card feature" key={card.tag}>
                  <span className="tag">{card.tag}</span>
                  <h3>{card.title}</h3>
                  <p>{card.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="band-dark">
          <div className="container">
            <div>
              <p className="eyebrow">{t.code.eyebrow}</p>
              <h2>
                {t.code.titleLine1}
                <br />
                {t.code.titleLine2}
              </h2>
              <p className="lead">{t.code.lead}</p>
              <div className="api-chips">
                <span className="api-chip">
                  <span className="verb">POST</span> /api/auth
                </span>
                <span className="api-chip">
                  <span className="verb">GET</span> /api/auth
                </span>
                <span className="api-chip">/api/register</span>
                <span className="api-chip">/api/login</span>
                <span className="api-chip">/api/messages</span>
              </div>
            </div>
            <CodeShowcase locale={locale} />
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container">
          <p>{t.footer.left}</p>
          <p className="mono">{t.footer.right}</p>
        </div>
      </footer>
    </div>
  );
}
