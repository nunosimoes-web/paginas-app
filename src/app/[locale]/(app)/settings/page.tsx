import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireOnboardedUser } from "@/lib/session";
import { SettingsForm } from "@/components/SettingsForm";
import { SignOutButton } from "@/components/SignOutButton";
import { DeleteAccountButton } from "@/components/DeleteAccountButton";
import { UnlinkTherapistButton } from "@/components/UnlinkTherapistButton";
import { prisma } from "@/lib/prisma";
import { Card, PageHeader, styles } from "@/components/ui";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");
  return { title: t("title") };
}

export default async function SettingsPage({
  params,
}: PageProps<"/[locale]/settings">) {
  const { locale } = await params;
  const user = await requireOnboardedUser(locale);
  const t = await getTranslations("settings");
  const connect = await getTranslations("connect");

  // Só quem tem uma ligação ativa vê «O teu terapeuta»; as outras contas
  // (incluindo as dos amigos, que não têm ligações) veem a página de sempre.
  const therapistLinks = await prisma.clientLink.findMany({
    where: { clientId: user.id, status: "active" },
    select: {
      id: true,
      therapist: { select: { displayName: true, email: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="space-y-7">
      <PageHeader kicker={t("title")} title={t("title")} />

      <SettingsForm
        initial={{
          displayName: user.displayName ?? "",
          email: user.email,
          promptHour: user.promptHour,
          emailDaily: user.emailDaily,
          role: user.role,
        }}
      />

      {therapistLinks.length > 0 ? (
        <Card className="space-y-4 p-6">
          <h2 className="font-serif text-lg text-ink">
            {t("therapistSection")}
          </h2>
          {therapistLinks.map((link) => {
            const name = link.therapist.displayName || link.therapist.email;
            return (
              <div
                key={link.id}
                className="space-y-3 border-t border-line pt-4 first-of-type:border-t-0 first-of-type:pt-0"
              >
                <p className="text-sm text-ink">
                  {t("therapistLinked", { name })}
                </p>
                <p className="text-sm text-muted">
                  {t("therapistSees", { name })}
                </p>
                <UnlinkTherapistButton linkId={link.id} name={name} />
              </div>
            );
          })}
        </Card>
      ) : null}

      <Card className="space-y-2 p-6">
        <h2 className="font-serif text-lg text-ink">{connect("title")}</h2>
        <p className="text-sm text-muted">{connect("subtitle")}</p>
        <Link href="/connect" className={`${styles.btnGhost} mt-1 w-fit`}>
          {connect("submit")}
        </Link>
      </Card>

      <Card className="space-y-3 p-6">
        <h2 className="font-serif text-lg text-ink">{t("dangerSection")}</h2>
        <p className="text-sm text-muted">{t("dataNote")}</p>
        <SignOutButton className={`${styles.btnGhost} w-fit`} />
        <div className="space-y-3 border-t border-line pt-4">
          <p className="text-sm text-muted">{t("deleteNote")}</p>
          <DeleteAccountButton />
        </div>
      </Card>
    </div>
  );
}
