"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  DICT,
  formatExpiry,
  resolveAuthError,
  type Locale,
} from "@/lib/i18n";
import {
  AlertIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeOffIcon,
  LogoutIcon,
} from "./icons";

export interface SessionUser {
  id: string;
  email: string;
  display_name?: string | null;
  created_at?: string | null;
}

export interface JwtPayload {
  sub?: string;
  role?: string;
  exp?: number;
}

export type AuthAction = "register" | "login" | "restored" | null;

export interface AuthErrorState {
  message?: string;
  code?: string;
}

interface AuthCardProps {
  locale: Locale;
  user: SessionUser | null;
  tokenPayload: JwtPayload | null;
  lastAction: AuthAction;
  verifying: boolean;
  verified: boolean;
  error: AuthErrorState | null;
  onClearError: () => void;
  onError: (err: AuthErrorState) => void;
  onAuthSuccess: (payload: {
    action: "register" | "login";
    access_token: string;
    user: SessionUser;
  }) => void;
  onSignOut: () => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function initialChar(name: string): string {
  return (String(name || "?").trim()[0] || "?").toUpperCase();
}

function shortUuid(id: string): string {
  if (id.length <= 16) return id;
  return `${id.slice(0, 8)}…${id.slice(-6)}`;
}

export function AuthCard({
  locale,
  user,
  tokenPayload,
  lastAction,
  verifying,
  verified,
  error,
  onClearError,
  onError,
  onAuthSuccess,
  onSignOut,
}: AuthCardProps) {
  const t = DICT[locale].auth;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const passwordRef = useRef<HTMLInputElement>(null);

  const errorText = resolveAuthError(error, locale);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    const trimmedEmail = email.trim();
    onClearError();

    if (!EMAIL_RE.test(trimmedEmail)) {
      onError({ message: "invalid email" });
      return;
    }
    if (password.length < 6) {
      onError({ message: "short password" });
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });
      const text = await res.text();
      let body: {
        action?: "register" | "login";
        access_token?: string;
        user?: SessionUser;
        error?: string;
        code?: string;
      } = {};
      if (text) {
        try {
          body = JSON.parse(text);
        } catch {
          body = { error: text };
        }
      }
      if (!res.ok || !body.access_token || !body.user) {
        onError({ message: body.error || `Request failed (${res.status})`, code: body.code });
        setPassword("");
        setTimeout(() => passwordRef.current?.focus(), 0);
        return;
      }

      setPassword("");
      setShowPassword(false);
      onAuthSuccess({
        action: body.action === "register" ? "register" : "login",
        access_token: body.access_token,
        user: body.user,
      });
    } catch (err) {
      onError({ message: err instanceof Error ? err.message : undefined });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyId() {
    if (!user?.id) return;
    try {
      await navigator.clipboard.writeText(user.id);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
    setTimeout(() => setCopyState("idle"), 1500);
  }

  function handleSignOutClick() {
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setCopyState("idle");
    onSignOut();
  }

  if (user) {
    const displayName = user.display_name || user.email?.split("@")[0] || t.badgeRestored;
    const role = tokenPayload?.role || "authenticated";

    const bannerText =
      lastAction === "register"
        ? t.bannerRegister
        : lastAction === "login"
          ? t.bannerLogin
          : t.bannerRestored;
    const badgeText =
      lastAction === "register"
        ? t.badgeRegister
        : lastAction === "login"
          ? t.badgeLogin
          : t.badgeRestored;
    const flowText =
      lastAction === "register"
        ? t.flowRegister
        : lastAction === "login"
          ? t.flowLogin
          : t.flowRestored;

    return (
      <div className="card auth-card is-authed" id="auth-panel">
        <div className="panel-body is-entering" key={`authed-${user.id}`}>
          <div className="status-banner" role="status">
            <span className="status-banner-main">
              <CheckCircleIcon />
              <span>{bannerText}</span>
            </span>
            <span className="status-tag">{badgeText}</span>
          </div>

          <div className="user-hero">
            <span className="avatar">
              {initialChar(displayName)}
              <span className="online-badge" />
            </span>
            <div className="user-meta">
              <div className="user-name">{displayName}</div>
              <div className="user-email">{user.email}</div>
            </div>
          </div>

          <div className="session-grid">
            <div className="session-row">
              <span className="session-key">{t.flowLabel}</span>
              <span className="session-val">{flowText}</span>
            </div>
            <div className="session-row">
              <span className="session-key">{t.userIdLabel}</span>
              <span className="session-val">
                <span className="mono" title={user.id}>
                  {shortUuid(user.id)}
                </span>
                <button type="button" className="copy-btn" onClick={handleCopyId}>
                  {copyState === "copied"
                    ? t.copied
                    : copyState === "failed"
                      ? t.copyFailed
                      : t.copy}
                </button>
              </span>
            </div>
            <div className="session-row">
              <span className="session-key">{t.roleLabel}</span>
              <span className="session-val">
                <span className="pill-mono">{role}</span>
              </span>
            </div>
            <div className="session-row">
              <span className="session-key">{t.expiresLabel}</span>
              <span className="session-val">{formatExpiry(tokenPayload?.exp, locale)}</span>
            </div>
            <div className="session-row">
              <span className="session-key">{t.dbLabel}</span>
              <span className="session-val" id="verify-status">
                {verifying ? (
                  <span className="verify-text is-pending">{t.dbVerifying}</span>
                ) : verified ? (
                  <span className="verify-text">
                    <span className="status-dot ok" />
                    {t.dbVerified}
                  </span>
                ) : (
                  <span className="verify-text">
                    <span className="status-dot ok" />
                    {t.dbIssued}
                  </span>
                )}
              </span>
            </div>
          </div>

          <p className="session-note">
            {t.sessionNotePrefix}
            <span className="mono">/api/messages</span>
            {t.sessionNoteSuffix}
          </p>

          <div className="session-actions">
            <button
              type="button"
              className="btn-secondary btn-block"
              data-act="signout"
              onClick={handleSignOutClick}
            >
              <LogoutIcon />
              <span>{t.signOut}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card auth-card" id="auth-panel">
      <div className="panel-body is-entering" key="guest">
        <span className="card-kicker">{t.kicker}</span>
        <h2>{t.title}</h2>
        <p className="card-desc">{t.desc}</p>

        <form className="auth-form" data-form="auth" onSubmit={handleSubmit} noValidate>
          <label className="field">
            <span className="field-label">{t.emailLabel}</span>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder={t.emailPlaceholder}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) onClearError();
              }}
            />
          </label>

          <div className="field">
            <div className="field-head">
              <label className="field-label" htmlFor="auth-password">
                {t.passwordLabel}
              </label>
              <span className="field-hint">{t.passwordHint}</span>
            </div>
            <div className="input-wrap">
              <input
                ref={passwordRef}
                id="auth-password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete="current-password"
                placeholder={t.passwordPlaceholder}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) onClearError();
                }}
              />
              <button
                type="button"
                className="input-toggle"
                data-act="toggle-pw"
                aria-label={showPassword ? t.hidePassword : t.showPassword}
                onClick={() => {
                  setShowPassword((prev) => !prev);
                  passwordRef.current?.focus();
                }}
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
          </div>

          {errorText ? (
            <div className="alert alert-error" role="alert">
              <AlertIcon />
              <span>{errorText}</span>
            </div>
          ) : null}

          <button type="submit" className="btn btn-block" disabled={submitting}>
            {submitting ? (
              <>
                <span className="spinner" aria-hidden="true" />
                <span>{t.submitting}</span>
              </>
            ) : (
              <>
                <span>{t.submit}</span>
                <ArrowRightIcon />
              </>
            )}
          </button>
        </form>

        <p className="auth-foot">
          {t.footPrefix}
          <span className="mono">scrypt</span>
          {t.footMid}
          <span className="mono">authenticated</span>
          {t.footSuffix}
        </p>
      </div>
    </div>
  );
}
