import type { ReactNode } from "react";

import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";

/** The card a figure of the outliers' stories stands on, under its name. */
export function StoryCard({
  title,
  period,
  children,
}: {
  title: string;
  period?: string;
  children: ReactNode;
}) {
  return (
    <Card className="w-[52rem] max-w-full">
      <CardBar>
        <Heading level={2} size="label">
          {title}
        </Heading>
        <span className="ml-auto text-sm text-fg-muted tabular-nums">{period}</span>
      </CardBar>
      <div className="px-5 py-4">{children}</div>
    </Card>
  );
}
