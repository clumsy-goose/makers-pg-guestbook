export type Locale = "zh" | "en";

export const LOCALE_LABELS: Record<Locale, string> = {
  zh: "\u4e2d",
  en: "EN",
};

export interface Dictionary {
  metaTitle: string;
  nav: {
    subtitle: string;
    pill: string;
    signOut: string;
    signedInFallback: string;
  };
  hero: {
    badge: string;
    titleLine1: string;
    titleLine2: string;
    leadPrefix: string;
    leadSuffix: string;
    facts: [string, string, string];
  };
  auth: {
    kicker: string;
    title: string;
    desc: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordHint: string;
    passwordPlaceholder: string;
    showPassword: string;
    hidePassword: string;
    submit: string;
    submitting: string;
    footPrefix: string;
    footMid: string;
    footSuffix: string;
    bannerRegister: string;
    bannerLogin: string;
    bannerRestored: string;
    badgeRegister: string;
    badgeLogin: string;
    badgeRestored: string;
    flowLabel: string;
    flowRegister: string;
    flowLogin: string;
    flowRestored: string;
    userIdLabel: string;
    copy: string;
    copied: string;
    copyFailed: string;
    roleLabel: string;
    expiresLabel: string;
    expiresFallback: string;
    dbLabel: string;
    dbVerifying: string;
    dbVerified: string;
    dbIssued: string;
    sessionNotePrefix: string;
    sessionNoteSuffix: string;
    signOut: string;
    errors: {
      invalidEmail: string;
      shortPassword: string;
      invalidInput: string;
      invalidCredentials: string;
      tryLater: string;
      dbNotBound: string;
      dbNotMigrated: string;
      unauthorized: string;
      emailTaken: string;
      invalidJson: string;
      fallback: string;
    };
  };
  how: {
    eyebrow: string;
    title: string;
    lead: string;
    cards: Array<{ tag: string; title: string; desc: string }>;
  };
  code: {
    eyebrow: string;
    titleLine1: string;
    titleLine2: string;
    lead: string;
    tabs: {
      sql: string;
      config: string;
      routes: string;
    };
  };
  footer: {
    left: string;
    right: string;
  };
}

export const DICT: Record<Locale, Dictionary> = {
  zh: {
    metaTitle: "Makers PostgreSQL · Next.js 全栈示例",
    nav: {
      subtitle: "nextjs-starter",
      pill: "自动建表 · 统一认证",
      signOut: "退出登录",
      signedInFallback: "已登录",
    },
    hero: {
      badge: "EdgeOne Makers · Next.js + PostgreSQL",
      titleLine1: "部署即建表，",
      titleLine2: "登录即验全链路",
      leadPrefix: "通过 ",
      leadSuffix: " 声明迁移目录，部署自动完成建表与 RLS。右侧输入邮箱即可自动注册或登录，本页实时展示状态。",
      facts: [
        "CI 自动执行 db/migrations/0001_init.sql",
        "注册登录合一：未注册自动创建，已注册校验登录",
        "后端保留受 RLS 保护的 /api/messages 留言接口",
      ],
    },
    auth: {
      kicker: "POST /api/auth · 统一入口",
      title: "登录或注册",
      desc: "新邮箱自动创建账号并登录，已有邮箱直接核验密码登录。",
      emailLabel: "邮箱",
      emailPlaceholder: "you@example.com",
      passwordLabel: "密码",
      passwordHint: "至少 6 位",
      passwordPlaceholder: "输入密码（新邮箱将以此注册）",
      showPassword: "显示密码",
      hidePassword: "隐藏密码",
      submit: "登录 / 注册",
      submitting: "正在验证…",
      footPrefix: "密码经 ",
      footMid: " 加盐哈希存储，认证后签发 1 小时 ",
      footSuffix: " 角色 JWT。",
      bannerRegister: "注册并登录成功",
      bannerLogin: "登录成功",
      bannerRestored: "已保持登录状态",
      badgeRegister: "NEW",
      badgeLogin: "SIGNED IN",
      badgeRestored: "ACTIVE",
      flowLabel: "方式",
      flowRegister: "自动注册并登录",
      flowLogin: "密码校验登录",
      flowRestored: "本地会话恢复",
      userIdLabel: "用户 ID",
      copy: "复制",
      copied: "已复制",
      copyFailed: "失败",
      roleLabel: "角色",
      expiresLabel: "有效期",
      expiresFallback: "1 小时有效",
      dbLabel: "数据库",
      dbVerifying: "正在核验 RLS 会话…",
      dbVerified: "public.users (RLS) 已验证",
      dbIssued: "JWT 已签发",
      sessionNotePrefix: "已在本页完成认证。后端保留 ",
      sessionNoteSuffix: " 留言接口供扩展。",
      signOut: "退出登录",
      errors: {
        invalidEmail: "请输入有效的邮箱地址",
        shortPassword: "密码长度至少为 6 位",
        invalidInput: "请输入有效的邮箱和至少 6 位密码",
        invalidCredentials: "该邮箱已注册，密码不正确，请重新输入",
        tryLater: "尝试次数过多，请稍后再试",
        dbNotBound: "数据库尚未绑定，请在控制台绑定 PostgreSQL 数据库后重新部署",
        dbNotMigrated: "数据表尚未初始化，请确认已绑定数据库并完成迁移",
        unauthorized: "登录状态已过期，请重新登录",
        emailTaken: "该邮箱已注册，请直接输入密码登录",
        invalidJson: "请求格式无效，请刷新页面后重试",
        fallback: "请求失败，请稍后重试",
      },
    },
    how: {
      eyebrow: "核心链路",
      title: "自动迁移、统一认证、行级隔离",
      lead: "标准 Next.js App Router 全栈架构，与 Makers PostgreSQL 协同完成全链路。",
      cards: [
        {
          tag: "01 · edgeone.json",
          title: "部署自动建表",
          desc: "CI 构建完成后幂等执行 db/migrations/*.sql，自动创建 users、credentials 与 messages 表并开启 RLS。",
        },
        {
          tag: "02 · /api/auth",
          title: "注册登录合一",
          desc: "Next.js 路由使用私钥（sk_）查表：首次访问写入 scrypt 哈希注册，已有账号核密并签发 JWT。",
        },
        {
          tag: "03 · /api/messages",
          title: "保留 RLS 留言接口",
          desc: "后端保留 /api/register、/api/login 与 /api/messages，凭 pk_ 与 JWT 读写，越权由数据库拦截。",
        },
      ],
    },
    code: {
      eyebrow: "配置与策略",
      titleLine1: "声明即迁移，",
      titleLine2: "权限写进数据库",
      lead: "在仓库维护 edgeone.json 与幂等 SQL，重复部署安全无副作用；业务数据由 PostgreSQL RLS 兜底。",
      tabs: {
        sql: "db/migrations/0001_init.sql",
        config: "edgeone.json",
        routes: "src/app/api",
      },
    },
    footer: {
      left: "EdgeOne Makers · Next.js + @edgeone/makers-pg",
      right: "edgeone.json · db/migrations/0001_init.sql · src/app/api",
    },
  },
  en: {
    metaTitle: "Makers PostgreSQL · Next.js Starter",
    nav: {
      subtitle: "nextjs-starter",
      pill: "Auto-migrate · Unified Auth",
      signOut: "Sign out",
      signedInFallback: "Signed in",
    },
    hero: {
      badge: "EdgeOne Makers · Next.js + PostgreSQL",
      titleLine1: "Auto-migrated Postgres,",
      titleLine2: "ready on first deploy.",
      leadPrefix: "Declare migrations in ",
      leadSuffix: " for zero-touch schema and RLS setup on deploy. Enter an email on the right to sign up or sign in in-place.",
      facts: [
        "CI auto-runs db/migrations/0001_init.sql on deploy",
        "Unified auth: auto sign-up for new emails, sign-in for existing",
        "Retains RLS-protected /api/messages CRUD endpoints",
      ],
    },
    auth: {
      kicker: "POST /api/auth · Unified entry",
      title: "Sign in or sign up",
      desc: "New emails create an account automatically; existing emails sign in directly.",
      emailLabel: "Email",
      emailPlaceholder: "you@example.com",
      passwordLabel: "Password",
      passwordHint: "Min. 6 chars",
      passwordPlaceholder: "Enter password (registers new email)",
      showPassword: "Show password",
      hidePassword: "Hide password",
      submit: "Continue",
      submitting: "Verifying…",
      footPrefix: "Passwords hashed with ",
      footMid: "; issues a 1-hour ",
      footSuffix: " JWT.",
      bannerRegister: "Account created & signed in",
      bannerLogin: "Signed in successfully",
      bannerRestored: "Session active",
      badgeRegister: "NEW",
      badgeLogin: "SIGNED IN",
      badgeRestored: "ACTIVE",
      flowLabel: "Flow",
      flowRegister: "Auto sign-up",
      flowLogin: "Password sign-in",
      flowRestored: "Restored session",
      userIdLabel: "User ID",
      copy: "Copy",
      copied: "Copied",
      copyFailed: "Failed",
      roleLabel: "Role",
      expiresLabel: "Expires",
      expiresFallback: "Valid for 1 hour",
      dbLabel: "Database",
      dbVerifying: "Verifying RLS session…",
      dbVerified: "public.users (RLS) verified",
      dbIssued: "JWT issued",
      sessionNotePrefix: "Authenticated in-place. Backend retains ",
      sessionNoteSuffix: " for extension.",
      signOut: "Sign out",
      errors: {
        invalidEmail: "Please enter a valid email address",
        shortPassword: "Password must be at least 6 characters",
        invalidInput: "Valid email and password (6+ chars) are required",
        invalidCredentials: "Account exists, but password is incorrect",
        tryLater: "Too many attempts. Please try again later",
        dbNotBound: "Database not bound. Bind a PostgreSQL instance and redeploy",
        dbNotMigrated: "Tables not initialized. Bind a database and run migrations",
        unauthorized: "Session expired. Please sign in again",
        emailTaken: "Email already registered. Enter your password to sign in",
        invalidJson: "Invalid request payload. Please try again",
        fallback: "Request failed. Please try again",
      },
    },
    how: {
      eyebrow: "How it works",
      title: "Auto-migrate, unify auth, enforce RLS",
      lead: "Standard Next.js App Router full-stack setup paired with Makers PostgreSQL.",
      cards: [
        {
          tag: "01 · edgeone.json",
          title: "Auto-migrate on deploy",
          desc: "CI runs idempotent db/migrations/*.sql after build to create users, credentials, and messages with RLS.",
        },
        {
          tag: "02 · /api/auth",
          title: "Unified auth flow",
          desc: "Route handler checks email via sk_—registers new users with scrypt or verifies existing passwords and mints a JWT.",
        },
        {
          tag: "03 · /api/messages",
          title: "RLS API retained",
          desc: "Standalone /api/register, /api/login, and /api/messages remain ready; Postgres enforces auth.uid() per row.",
        },
      ],
    },
    code: {
      eyebrow: "Schema & config",
      titleLine1: "Declare migrations,",
      titleLine2: "enforce in Postgres.",
      lead: "Keep edgeone.json and idempotent SQL in Git—CI handles setup while PostgreSQL RLS protects every row.",
      tabs: {
        sql: "db/migrations/0001_init.sql",
        config: "edgeone.json",
        routes: "src/app/api",
      },
    },
    footer: {
      left: "EdgeOne Makers · Next.js + @edgeone/makers-pg",
      right: "edgeone.json · db/migrations/0001_init.sql · src/app/api",
    },
  },
};

export function formatExpiry(exp: number | undefined, locale: Locale): string {
  if (!exp) return DICT[locale].auth.expiresFallback;
  const d = new Date(exp * 1000);
  if (Number.isNaN(d.getTime())) return DICT[locale].auth.expiresFallback;
  const mins = Math.max(1, Math.round((d.getTime() - Date.now()) / 60000));
  const hhmm = d.toLocaleTimeString(locale === "zh" ? "zh-CN" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return locale === "zh" ? `至 ${hhmm}（约 ${mins} 分钟）` : `Until ${hhmm} (~${mins}m)`;
}

export function resolveAuthError(
  err: { message?: string; code?: string } | null,
  locale: Locale,
): string | null {
  if (!err) return null;
  const t = DICT[locale].auth.errors;
  const msg = err.message || "";
  const code = err.code || "";
  if (
    code === "PGRST205" ||
    code === "42P01" ||
    /relation .* does not exist|could not find the table/i.test(msg)
  ) {
    return t.dbNotMigrated;
  }
  const map: Record<string, string> = {
    "invalid email": t.invalidEmail,
    "short password": t.shortPassword,
    "invalid input": t.invalidInput,
    "invalid credentials": t.invalidCredentials,
    "try later": t.tryLater,
    "database not bound": t.dbNotBound,
    unauthorized: t.unauthorized,
    "email taken": t.emailTaken,
    "invalid json": t.invalidJson,
  };
  return map[msg] || msg || t.fallback;
}
