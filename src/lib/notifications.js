import { Bell, Clapperboard, Megaphone, User } from "lucide-react";

export const NOTIFICATION_META = {
  EPISODE: { label: "Episode", Icon: Clapperboard },
  ANNOUNCEMENT: { label: "Announcement", Icon: Megaphone },
  ACCOUNT: { label: "Account", Icon: User },
  SYSTEM: { label: "System", Icon: Bell },
};

export function getNotificationMeta(type) {
  return NOTIFICATION_META[type] ?? NOTIFICATION_META.SYSTEM;
}
