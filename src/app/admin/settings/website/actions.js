"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";
import { requireAdminAction } from "@/lib/admin/guard";
import { logAdminActivity } from "@/lib/admin/activity";
import { websiteSettingsSchema } from "@/lib/validation/admin";

export async function saveWebsiteSettings(values) {
  let admin;
  try {
    admin = await requireAdminAction("settings.website");
  } catch (error) {
    return { error: error.message ?? "Admin access required." };
  }

  const parsed = websiteSettingsSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the website settings.",
    };
  }

  const data = parsed.data;
  const payload = {
    siteName: data.siteName,
    tagline: data.tagline,
    description: data.description,
    logoUrl: data.logoUrl,
    faviconUrl: data.faviconUrl,
    ogImageUrl: data.ogImageUrl,
    seoTitle: data.seoTitle,
    seoDescription: data.seoDescription,
    contactEmail: data.contactEmail,
    socialLinks: data.socialLinks
      ? data.socialLinks
      : Prisma.JsonNull,
    maintenanceMode: data.maintenanceMode ?? false,
  };

  try {
    await getPrisma().websiteSettings.upsert({
      where: { id: "default" },
      create: { id: "default", ...payload },
      update: payload,
    });
  } catch (error) {
    console.error(
      "[admin] website settings save failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { error: "Could not save website settings. Try again." };
  }

  await logAdminActivity({
    adminId: admin.id,
    action: "websiteSettings.updated",
    entityType: "WebsiteSettings",
    entityId: "default",
    metadata: { maintenanceMode: payload.maintenanceMode },
  });

  revalidatePath("/admin/settings/website");
  revalidatePath("/admin");
  return { ok: true };
}
