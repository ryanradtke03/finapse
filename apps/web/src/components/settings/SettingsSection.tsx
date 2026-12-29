import type { ReactNode } from "react";
import { Panel } from "../ui/Panel";

interface SettingsSectionProps {
  title: string;
  description: string;
  children: ReactNode;
}

/** One panel of settings: what it is on the left, controls on the right. */
export function SettingsSection({
  title,
  description,
  children,
}: SettingsSectionProps) {
  return (
    <Panel>
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:gap-12">
        <div className="flex flex-col gap-2">
          <h2 className="font-heading text-[21px] md:text-[26px]">{title}</h2>
          <p className="text-[15px] leading-relaxed text-muted">
            {description}
          </p>
        </div>
        <div className="flex max-w-110 flex-col gap-5 md:items-start">
          {children}
        </div>
      </div>
    </Panel>
  );
}
