import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { AuthForm } from "./AuthForm";
import { RegisterView } from "./RegisterView";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { Card } from "./ui";
import { afterAuthPath, entryQuery, type Entry } from "@/lib/entry";

export async function AuthScreen({
  mode,
  entry,
  verifyEmail = false,
}: {
  mode: "login" | "register";
  entry: Entry;
  verifyEmail?: boolean;
}) {
  const t = await getTranslations("auth");
  const c = await getTranslations("common");
  const isLogin = mode === "login";

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6 py-12">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="font-serif text-lg font-medium text-accent-strong"
        >
          {c("appName")}
        </Link>
        <LocaleSwitcher preserveHash={verifyEmail} />
      </div>

      <Card className="space-y-6 p-7">
        <header className="space-y-1.5">
          <h1 className="font-serif text-2xl text-ink">
            {verifyEmail ? t("submitVerification") : isLogin ? t("signInTitle") : t("signUpTitle")}
          </h1>
          <p className="text-sm text-muted">
            {verifyEmail ? t("verificationSubtitle") : entry.invite
              ? t("inviteSubtitle")
              : entry.pricing && !entry.therapist
                ? t(isLogin ? "pricingSignInSubtitle" : "pricingSignUpSubtitle")
                : isLogin
                  ? t("signInSubtitle")
                  : entry.therapist
                    ? t("therapistSubtitle")
                    : t("signUpSubtitle")}
          </p>
        </header>

        {isLogin ? null : <RegisterView therapist={entry.therapist} />}
        <AuthForm
          mode={mode}
          sitekey={process.env.TURNSTILE_SITEKEY || ""}
          nextPath={afterAuthPath(entry)}
          entryParams={entryQuery(entry)}
          emailFallbackEnabled={process.env.MINDWINK_SIGNUP_FALLBACK === "1"}
          verifyEmail={verifyEmail}
        />

        <p className="text-sm text-muted">
          {isLogin ? t("noAccount") : t("hasAccount")}{" "}
          <Link
            href={{
              pathname: isLogin ? "/register" : "/login",
              query: entryQuery(entry),
            }}
            className="font-medium text-accent-strong underline-offset-4 hover:underline"
          >
            {isLogin ? t("goSignUp") : t("goSignIn")}
          </Link>
        </p>
      </Card>
    </main>
  );
}
