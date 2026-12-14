import type { ReactNode } from "react";

import { PANEL_TITLE_CLASS } from "./admin-dashboard-model";

type PanelHeadingProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export function PanelHeading({ title, description, action }: PanelHeadingProps) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h3 className={PANEL_TITLE_CLASS}>{title}</h3>
        <p className="text-[11px] text-zinc-500">{description}</p>
      </div>
      {action}
    </div>
  );
}
