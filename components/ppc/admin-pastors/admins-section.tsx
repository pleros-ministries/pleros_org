import type { AdminForPastorFlag } from "@/lib/db/queries/pastor-followups";

import { AdminSection, AdminTable, Banner, PersonCell } from "./admin-table";

const columns = ["Admin", "Role", "Also a pastor"];

function AdminRow({
  admin,
  disabled,
  onTogglePastor,
}: {
  admin: AdminForPastorFlag;
  disabled: boolean;
  onTogglePastor: (userId: string, isPastor: boolean) => void;
}) {
  return (
    <tr>
      <PersonCell
        name={<p className="font-medium text-zinc-900">{admin.name}</p>}
        detail={admin.email}
      />
      <td className="px-4 py-3 capitalize">{admin.role.replaceAll("_", " ")}</td>
      <td className="px-4 py-3">
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={admin.isPastor}
            disabled={disabled}
            onChange={(event) => onTogglePastor(admin.id, event.target.checked)}
          />
          {admin.isPastor ? "Yes" : "No"}
        </label>
      </td>
    </tr>
  );
}

export function AdminsSection({
  admins,
  error,
  disabled,
  onTogglePastor,
}: {
  admins: AdminForPastorFlag[];
  error: string | null;
  disabled: boolean;
  onTogglePastor: (userId: string, isPastor: boolean) => void;
}) {
  return (
    <AdminSection
      title="Admins"
      description={
        <>
          Mark an admin as also acting as a pastor to make them assignable
          above — they keep full admin access either way.
        </>
      }
    >
      <Banner tone="error">{error}</Banner>
      <AdminTable columns={columns} emptyText="No admins yet.">
        {admins.map((admin) => (
          <AdminRow
            key={admin.id}
            admin={admin}
            disabled={disabled}
            onTogglePastor={onTogglePastor}
          />
        ))}
      </AdminTable>
    </AdminSection>
  );
}
