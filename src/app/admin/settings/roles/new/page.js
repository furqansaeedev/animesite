import { requireAdminPage } from "@/lib/admin/guard";
import AdminPageHeader from "../../../_components/AdminPageHeader";
import RoleForm from "../../admins/_components/RoleForm";

export const metadata = {
  title: "New admin role",
};


// Session- and permission-scoped; blocking is intended.
export const instant = false;
export default async function NewAdminRolePage() {
  await requireAdminPage("admins.manage");

  return (
    <div className="mx-auto w-full max-w-4xl">
      <AdminPageHeader
        eyebrow="Admin settings"
        title="New role"
        description="Name the role and choose which admin features it can use. Roles only apply to accounts with the admin role."
      />
      <div className="mt-8">
        <RoleForm
          initialValues={{
            name: "",
            key: "",
            description: "",
            permissionKeys: [],
          }}
        />
      </div>
    </div>
  );
}
