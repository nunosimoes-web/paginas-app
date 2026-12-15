import { isCanonicalDeploy } from "@/lib/site";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/session";
import { parseEntry, signedInPath } from "@/lib/entry";
import { AuthScreen } from "@/components/AuthScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return {
    title: t("signUpTitle"),
    ...(!isCanonicalDeploy() ? { robots: { index: false, follow: false } } : {}),
  };
}

export default async function RegisterPage({
  params,
  searchParams,
}: PageProps<"/[locale]/register">) {
  const { locale } = await params;
  const user = await getCurrentUser();
  const entry = parseEntry(await searchParams);
  if (user) {
    redirect({ href: signedInPath(entry), locale });
  }

  return <AuthScreen mode="register" entry={entry} />;
}
