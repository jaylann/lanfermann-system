"use client";

import {
  Button,
  type DateRange,
  DateRangeField,
  Field,
  FieldDescription,
  FieldLabel,
  formatDate,
  formatMoney,
  formatPercent,
  formatRelativeTime,
  lastDays,
  MediaFrame,
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderTitle,
  RelativeTime,
  StoredSecretField,
  Text,
  useActivity,
  useNow,
} from "@lanfermann/ui";
import { useState } from "react";

import { COVER } from "./pictures";

const LOOK_BACK = [lastDays(7), lastDays(28), lastDays(90)];

const SENT = "2026-11-20T18:00:00+01:00";
const OPENED = "2026-11-21T09:12:00+01:00";

/**
 * Ends a sentence with a full stop, unless its last word already ends in one: a moment more than
 * a week back is written as a date („21. Nov.“), and its dot then ends the sentence too.
 */
function sentence(text: string): string {
  return text.endsWith(".") ? text : `${text}.`;
}

/**
 * How a page of an app opens, and what such a page writes, from the built library: the header
 * with its range, a stored secret, figures and times in German. A client component: the range
 * and the secret hold state.
 *
 * It is also the check that a page prerendered with `cacheComponents` survives the parts that
 * need the clock: the range's presets and a `RelativeTime` without `now` read it in the browser
 * only, so the build does not refuse the page and nothing differs on hydration. `useNow`
 * without a server's moment is the same case: it gives `undefined` until the page has started,
 * and the dates stand in for the words until then.
 */
export function AppPage({ ground }: { ground: string }) {
  const [range, setRange] = useState<DateRange>({ from: "", to: "" });
  // One clock for both moments below, read again on the minute.
  const now = useNow(60_000);
  // Someone is at the controls: the key over the picture stays for 2.5 seconds after a move.
  const [active] = useActivity(2500);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader>
        <PageHeaderTitle>Auswertung ({ground}).</PageHeaderTitle>
        <PageHeaderDescription>
          {formatMoney(117_074, { maximumFractionDigits: 0 })} im November,{" "}
          {formatPercent(0.18, { signDisplay: "exceptZero" })} zum Vormonat.
        </PageHeaderDescription>
        <PageHeaderActions>
          <DateRangeField
            aria-label={`Zeitraum (${ground})`}
            value={range}
            onValueChange={setRange}
            presets={LOOK_BACK}
            className="w-60"
          />
          <Button variant="primary">Bericht senden</Button>
        </PageHeaderActions>
      </PageHeader>

      <Field>
        <FieldLabel>Signatur-Secret ({ground})</FieldLabel>
        <StoredSecretField ending="7c1e" />
        <FieldDescription>Anfragen mit dem alten Secret werden danach abgelehnt.</FieldDescription>
      </Field>

      <Text tone="muted">
        Zuletzt gespeichert <RelativeTime value="2026-11-21T13:55:00+01:00" />, geprüft{" "}
        <RelativeTime value="2026-11-21T10:30:00+01:00" now="2026-11-21T14:00:00+01:00" />.
      </Text>
      <Text tone="muted">
        {formatRelativeTime("2026-11-20T18:00:00+01:00", { now: "2026-11-21T14:00:00+01:00" })}
      </Text>
      <Text tone="muted">Fällig am {formatDate("2026-11-30")}.</Text>
      <Text tone="muted">
        {now === undefined
          ? `Gesendet am ${formatDate("2026-11-20")}, geöffnet am ${formatDate("2026-11-21")}.`
          : sentence(
              `Gesendet ${formatRelativeTime(SENT, { now })}, geöffnet ${formatRelativeTime(OPENED, { now })}`,
            )}
      </Text>

      {/* A picture at a fixed ratio, and a key over it that steps aside while nobody moves. It
          stays while the keyboard is on it. */}
      <div className="relative w-64 max-w-full">
        <MediaFrame src={COVER} alt="Titelfolie: Angebot Website-Relaunch" />
        <div
          data-shown={active ? "" : undefined}
          className="pointer-events-none absolute right-2 bottom-2 opacity-0 transition-opacity spring-leave focus-within:pointer-events-auto focus-within:opacity-100 data-shown:pointer-events-auto data-shown:opacity-100 data-shown:spring-settle"
        >
          <Button size="sm">Folien ansehen</Button>
        </div>
      </div>
    </div>
  );
}
