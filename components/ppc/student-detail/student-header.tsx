import { getAppRoleLabel } from "@/lib/app-role";

import { joinedDateFormat, type StudentDetailStudent } from "./student-detail-model";

export function StudentHeader({ student }: { student: StudentDetailStudent }) {
  return (
    <div className="rounded-sm border border-zinc-200 bg-white px-4 py-3">
      <p className="text-sm font-medium text-zinc-900">{student.name}</p>
      <p className="text-xs text-zinc-500">{student.email}</p>
      <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-zinc-400">
        <span>Role: {getAppRoleLabel(student.role)}</span>
        {student.location && <span>· {student.location}</span>}
        <span>· Joined {joinedDateFormat.format(new Date(student.createdAt))}</span>
      </div>
    </div>
  );
}
