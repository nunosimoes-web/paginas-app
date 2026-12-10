// Immutable consent edition. To change the text, add a new edition and update
// the server's current version; keep this file to interpret historical records.
export const THERAPIST_CONSENT_VERSION = "therapist-link-2026-12-09-v1";
export const THERAPIST_CONSENT_PURPOSE = "therapist_link";
export const therapistConsentText = {
  "pt-PT": {
    title: "Autorizar a ligação ao terapeuta",
    introduction: "Esta ligação mostra que tens acompanhamento com esta pessoa. Serve apenas para o terapeuta escolher temas que ganham prioridade nas tuas próximas peças.",
    visible: "O terapeuta vê o nome que escolheste (ou o teu email, se não indicaste nome), a data em que criou o convite, os temas que escolhe para ti e a data da última escolha de temas.",
    private: "Não vê o teu diário, os teus registos de humor nem se leste as peças.",
    withdrawal: "Podes retirar esta autorização a qualquer momento em Definições → O teu terapeuta → Desligar. O terapeuta deixa de te ver na lista e de escolher temas. Esses temas deixam de contar nas próximas peças; a peça já escolhida para hoje mantém-se. A tua conta, o diário e o humor ficam como estão. Para voltar a ligar, precisas de um código novo e de uma nova autorização.",
    proof: "Guardamos a tua autorização com a ligação, a finalidade, a data, o idioma e a versão deste texto. Ao desligar, guardamos também a data da retirada.",
    checkbox: "Autorizo expressamente a ligação a {name} e a partilha dos dados descritos acima para esta finalidade.",
    accept: "Autorizar e ligar",
    decline: "Não autorizo — continuar sem ligar",
    back: "Usar outro código",
  },
  en: {
    title: "Authorise the therapist connection",
    introduction: "This connection shows that you receive care from this person. Its only purpose is to let the therapist choose themes that get priority in your next pieces.",
    visible: "The therapist sees the name you chose (or your email if you gave no name), the date they created the invite, the themes they choose for you and the date they last chose themes.",
    private: "They cannot see your journal, your mood check-ins or whether you read the pieces.",
    withdrawal: "You can withdraw this permission at any time in Settings → Your therapist → Disconnect. The therapist can no longer see you in their list or choose themes. Those themes stop counting for your next pieces; the piece already chosen for today stays the same. Your account, journal and check-ins stay as they are. Reconnecting requires a new code and new permission.",
    proof: "We keep your permission with the connection, purpose, date, language and version of this text. When you disconnect, we also keep the withdrawal date.",
    checkbox: "I explicitly authorise the connection to {name} and the sharing of the data described above for this purpose.",
    accept: "Authorise and connect",
    decline: "I do not authorise — continue without connecting",
    back: "Use another code",
  },
} as const;

export type ConsentLocale = keyof typeof therapistConsentText;
export type TherapistConsentPreview = {
  code: string;
  linkId: string;
  therapistId: string;
  therapistName: string;
  locale: ConsentLocale;
  textVersion: typeof THERAPIST_CONSENT_VERSION;
};
