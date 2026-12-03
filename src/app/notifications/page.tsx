import { ownerSession } from "@/lib/supabase/server";
import { NotificationSettings } from "@/components/stash/notification-settings";
export default async function Notifications() {
  await ownerSession();
  return (
    <main>
      <NotificationSettings />
    </main>
  );
}
