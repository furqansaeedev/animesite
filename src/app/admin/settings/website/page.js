import { requireAdminPage } from "@/lib/admin/guard";
import { getPrisma } from "@/lib/prisma";
import AdminPageHeader from "../../_components/AdminPageHeader";
import WebsiteSettingsForm from "./_components/WebsiteSettingsForm";

export const metadata = {
  title: "Website settings",
};

function asObject(value) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value
    : {};
}


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function WebsiteSettingsPage() {
  await requireAdminPage("settings.website");

  const settings = await getPrisma().websiteSettings.findUnique({
    where: { id: "default" },
  });
  const social = asObject(settings?.socialLinks);

  return (
    <div className="mx-auto w-full max-w-4xl">
      <AdminPageHeader
        eyebrow="System"
        title="Website settings"
        description="Brand identity, default SEO metadata and social profiles stored in the database."
      />

      <div className="mt-8">
        <WebsiteSettingsForm
          initialValues={{
            siteName: settings?.siteName ?? "AIME",
            tagline: settings?.tagline ?? "",
            description: settings?.description ?? "",
            logoUrl: settings?.logoUrl ?? "",
            faviconUrl: settings?.faviconUrl ?? "",
            ogImageUrl: settings?.ogImageUrl ?? "",
            seoTitle: settings?.seoTitle ?? "",
            seoDescription: settings?.seoDescription ?? "",
            contactEmail: settings?.contactEmail ?? "",
            socialLinks: {
              x: social.x ?? "",
              instagram: social.instagram ?? "",
              youtube: social.youtube ?? "",
              discord: social.discord ?? "",
              tiktok: social.tiktok ?? "",
            },
            maintenanceMode: settings?.maintenanceMode ?? false,
          }}
        />
      </div>
    </div>
  );
}
