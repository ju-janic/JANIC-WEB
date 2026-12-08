export const CERTIFICATE_CONFIG = {
  title: "CERTIFICATE",
  subtitle: "OF ACHIEVEMENT",
  presentedTo: "THIS CERTIFICATE IS PROUDLY PRESENTED TO",
  thanks: "Thank you for being a part of ",
  brand: "JANIC",
  // Logos in public/images (swap if the wrong one shows)
  topLogoFile: "janic-new-blue.png",
  bottomLogoFile: "janic-new-with-jazeera-blue.png",
  // Optional flat design (no name) at public/certificates/template.png
  templateFile: "certificates/template.png",
  // Add a name when you have it. Signature PNG: public/certificates/signature-1.png
  director: { label: "DIRECTOR", name: "", image: "signature-1.png" },
};

export function siteBaseUrl() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://janic.jazeerauniversity.edu.so"
  ).replace(/\/+$/, "");
}

export function verifyUrl(code: string) {
  return `${siteBaseUrl()}/verify/certificate/${code}`;
}
