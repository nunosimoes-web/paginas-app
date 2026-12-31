import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/session";
import { parseEntry, signedInPath } from "@/lib/entry";
import { AuthScreen } from "@/components/AuthScreen";

export async function generateMetadata({ searchParams }: PageProps<"/[locale]/login">): Promise<Metadata> {
  const t = await getTranslations("auth");
  const verifyEmail = (await searchParams).verify === "1";
  return verifyEmail
    ? { title: t("submitVerification"), robots: { index: false, follow: false } }
    : { title: t("signInTitle") };
}

export default async function LoginPage({
  params,
  searchParams,
}: PageProps<"/[locale]/login">) {
  const { locale } = await params;
  const user = await getCurrentUser();
  const query = await searchParams;
  const entry = parseEntry(query);
  if (user) {
    redirect({ href: signedInPath(entry), locale });
  }

  return <AuthScreen mode="login" entry={entry} verifyEmail={query.verify === "1"} />;
}
