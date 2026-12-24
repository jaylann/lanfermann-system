import { Tick02Icon } from "@hugeicons/core-free-icons";
import { type MouseEvent, useRef, useState } from "react";

import { Button } from "@/components/button/button";
import { Card, CardOpens, CardRow } from "@/components/card/card";
import { CardLink } from "@/components/card/card-link";
import { EmptyCard, EmptyText, EmptyTitle } from "@/components/empty/empty";
import { Heading } from "@/components/heading/heading";
import { Icon } from "@/components/icon/icon";
import { LabeledPart } from "@/components/labeled-part/labeled-part";
import { Skeleton, SkeletonGroup } from "@/components/skeleton/skeleton";
import { Text } from "@/components/text/text";
import { cn } from "@/lib/cn";

import { StepProof, StepProofLine, StepProofSkeleton } from "./next-step-proof";
import type { Step } from "./story-next-step";

/**
 * What to do now, the next few after it, and the rest: one thing in three sizes. Each says what, then
 * why, then what it brings, in that order and with the title the loudest. The first is a panel with
 * keys, since it is answered here. The next ones are cards that open, the rest are rows.
 *
 * What the keys do is kept in here, so that the story can be tried: `steps` and `answered` are read
 * once. In an app both are the page's, and the keys write to its data.
 */
export function NextSteps({
  steps: given,
  answered,
}: {
  /** In the order they should be taken. */
  steps: readonly Step[];
  /** The step that was just answered: it keeps the first place until one goes on from it. */
  answered?: string;
}) {
  const [steps, setSteps] = useState(given);
  const [kept, setKept] = useState(answered);
  const [said, setSaid] = useState("");
  const answeredAt = useRef(-Infinity);
  const place = useRef<HTMLElement>(null);

  const first = steps.find(({ key }) => key === kept) ?? steps.find(({ state }) => !state);
  const others = steps.filter((step) => step !== first);
  const open = others.filter(({ state }) => !state);
  const [upcoming] = open;
  const next = open.slice(0, 3);
  const rest = [
    ...open.slice(3),
    ...others.filter(({ state }) => state === "begun"),
    ...others.filter(({ state }) => state === "done"),
  ];

  /**
   * An answer brings other keys to the place of the last ones, and a card may move up to it. The
   * second press of a double one was meant for none of them.
   */
  function holdSecondPress(event: MouseEvent) {
    if (event.timeStamp - answeredAt.current > HOLD) return;
    event.preventDefault();
    event.stopPropagation();
  }
  /** Begun, done, or open again. It stays where it is, so that a slip of the hand can be undone. */
  function answer(step: Step, state: Step["state"]) {
    answeredAt.current = performance.now();
    setSteps(steps.map((one) => (one === step ? { ...step, state } : one)));
    setKept(step.key);
    setSaid(`${ANSWERS[state ?? "open"].said}: ${step.title}`);
    // The main key goes once it is pressed, and the focus would go with it. The page stays put.
    if (state === "begun") place.current?.focus({ preventScroll: true });
  }
  /** The next one takes its place. One that is still open waits behind the others. */
  function goOn(from: Step, to: Step) {
    answeredAt.current = performance.now();
    setKept(undefined);
    setSaid(`Als Nächstes: ${to.title}`);
    // „Zum nächsten Schritt“ goes with the answer. „Nicht jetzt“ is there for the next one too.
    if (from.state) place.current?.focus();
    else setSteps([...steps.filter((one) => one !== from), from]);
  }

  const words = wordsOf(rest);
  // What all rows say stands over them once.
  const shared = words.length === 1 ? words[0] : undefined;
  return (
    <div
      // Large text on a narrow screen breaks a long word before it leaves its card.
      className={cn(
        "@container flex flex-col gap-8 wrap-break-word",
        words.length > 1 ? wideAmounts : amounts,
      )}
      onClickCapture={holdSecondPress}
      // Held down, Enter answers once.
      onKeyDownCapture={(event) => event.repeat && event.key === "Enter" && event.preventDefault()}
    >
      <p role="status" className="sr-only">
        {said}
      </p>
      <LabeledPart
        ref={place}
        tabIndex={-1}
        className="focus:outline-hidden"
        level={2}
        title={
          <>
            {first?.state === "done" && <Tick size={18} className="-ms-0.5 align-[-4px]" />}
            {ANSWERS[first?.state ?? "open"].heading}
          </>
        }
      >
        {first ? (
          <NowCard
            step={first}
            onAnswer={(state) => answer(first, state)}
            onNext={upcoming && (() => goOn(first, upcoming))}
          />
        ) : (
          <EmptyCard>
            <EmptyTitle level={3}>Gerade ist nichts zu tun.</EmptyTitle>
            <EmptyText>Sobald eine Messung etwas zeigt, steht es hier.</EmptyText>
          </EmptyCard>
        )}
      </LabeledPart>
      {next.length > 0 && (
        <LabeledPart level={2} title="Danach">
          <NextCards steps={next} />
        </LabeledPart>
      )}
      {rest.length > 0 && (
        <LabeledPart
          level={2}
          title="Weitere"
          count={shared && <span className={overAmounts}>{shared}</span>}
        >
          <Card>
            <ul>
              {rest.map((step) => (
                <StepRow key={step.key} step={step} short={shared !== undefined} />
              ))}
            </ul>
          </Card>
        </LabeledPart>
      )}
    </div>
  );
}

/** For so many milliseconds after an answer nothing takes a press. */
export const HOLD = 500;

/** What stands over the first step, and what is announced once it was answered. */
const ANSWERS = {
  open: { heading: "Als Nächstes", said: "Wieder offen" },
  begun: { heading: "Jetzt in Arbeit", said: "In Arbeit" },
  done: { heading: "Gerade erledigt", said: "Erledigt" },
};

/** What the amounts of the rows say besides their figures, each once: „spart im Jahr“. */
function wordsOf(steps: readonly Step[]) {
  const all = steps.flatMap(({ brings, state }) =>
    state || "unknown" in brings ? [] : [[brings.verb, brings.after].filter(Boolean).join(" ")],
  );
  return [...new Set(all)];
}

// The proof of the first card stands over those of the rows, which end with an amount (`--amounts`)
// and its arrow (3rem with the room around it, `CardRow`). Written out, an amount takes more room.
const amounts = "[--amounts:11rem] [--proofs:18rem]";
const wideAmounts = "[--amounts:15rem] [--proofs:18rem]";
/** The proof stands beside the words. What it is taller by goes over the amount. */
const beside =
  "gap-x-8 @4xl:grid-cols-[minmax(0,1fr)_24rem] @4xl:grid-rows-[auto_auto_1fr_auto] @5xl:grid-cols-[minmax(0,1fr)_calc(var(--proofs)+var(--amounts)+3rem)]";
const inset = "p-5 @3xl:p-6";
/** By the width of its place and not by the window's: the place may be a column. */
const nowTitle = "text-xl @xl:text-2xl @4xl:col-span-full";
/** Beside a proof the amount stands on the line of the words under that, and as high up without one. */
const nowAmount = "mt-[15px] text-base leading-5 @4xl:self-end";
/** Keys as wide as a phone, whose words go on a second line where the text is set large. */
const keys =
  "*:h-auto *:min-h-(--control-md) *:max-w-full *:py-1 *:whitespace-normal @max-xl:*:grow";

/** The one to do now. It is answered on the spot, so it is no link and lies flat. */
function NowCard({
  step: { key, title, why, proof, brings, action, state },
  onAnswer,
  onNext,
}: {
  step: Step;
  onAnswer: (state: Step["state"]) => void;
  /** Left out where no other one is open. */
  onNext?: () => void;
}) {
  const done = state === "done";
  // Neither its reason nor what was measured holds any longer once it is done.
  const shown = done ? undefined : proof;
  return (
    <Card className={cn("grid grid-cols-1 gap-y-3", inset, shown && beside)}>
      <Heading level={3} size="title" className={cn(nowTitle, done && "text-fg-muted")}>
        {title}
      </Heading>
      <Text tone={done ? "muted" : "body"} className="text-pretty">
        {done ? "Wie viel es wirklich bringt, zeigt die nächste Messung." : why}
      </Text>
      {shown && (
        <div className="pt-2 @4xl:row-span-2 @4xl:pt-0">
          {/* Another step's proof is another drawing: the last one does not move over into it. */}
          <StepProof key={key} proof={shown} large />
        </div>
      )}
      <p className={cn("text-fg-muted", nowAmount)}>
        <Amount
          brings={brings}
          className={cn("text-lg leading-none font-medium @xl:text-xl", done && "text-fg-muted")}
        />
      </p>
      <div className={cn("flex flex-wrap gap-2 pt-3", keys)}>
        {!state && (
          <Button variant="primary" className="@max-xl:w-full" onClick={() => onAnswer("begun")}>
            {action}
          </Button>
        )}
        {state && onNext && <Button onClick={onNext}>Zum nächsten Schritt</Button>}
        {/* One key in both states, so it keeps the focus. */}
        <Button
          variant={state && onNext ? "quiet" : "secondary"}
          onClick={() => onAnswer(state ? undefined : "done")}
        >
          {state ? "Rückgängig machen" : "Schon erledigt"}
        </Button>
        {!state && onNext && (
          <Button variant="quiet" onClick={onNext}>
            Nicht jetzt
          </Button>
        )}
      </div>
    </Card>
  );
}

/** The next few. Cards in a row share their three lines, so drawings and amounts stand level. */
export function NextCards({
  steps,
  opening,
}: {
  steps: readonly Step[];
  /** The step whose page is on its way. */
  opening?: string;
}) {
  return (
    <div className="@container">
      <ul className={cn("grid gap-5", columns[steps.length])}>
        {steps.map((step) => (
          <li key={step.key} className={cn("grid grid-cols-1", level)}>
            <NextCard step={step} loading={step.key === opening} />
          </li>
        ))}
      </ul>
    </div>
  );
}

const columns: Record<number, string> = {
  2: "@3xl:grid-cols-2",
  3: "@3xl:grid-cols-3",
  4: "@3xl:grid-cols-2",
};
const level = "@3xl:row-span-3 @3xl:grid-rows-subgrid";

function NextCard({
  step: { key, title, why, proof, brings },
  loading,
}: {
  step: Step;
  loading: boolean;
}) {
  return (
    <Card className={cn("grid grid-cols-1 gap-y-5", inset, level)}>
      <div className="flex flex-col gap-1.5">
        <Heading level={3} className="font-medium">
          <CardLink href={`#${key}`} loading={loading}>
            {title}
          </CardLink>
        </Heading>
        <p className="text-sm text-pretty text-fg-body">{why}</p>
      </div>
      {/* In a row of cards the room of a proof stays where there is none. */}
      <div className="empty:hidden @3xl:empty:block">{proof && <StepProof proof={proof} />}</div>
      {/* Level by its first line, also where the amount of another card takes two. */}
      <CardOpens className="mt-0 items-start">
        <Amount brings={brings} className="text-base font-medium" />
      </CardOpens>
    </Card>
  );
}

/**
 * One of the rest: what, its proof or else why, and at its end the amount, or how far it is. Of one
 * that is done nothing is left but that.
 */
function StepRow({
  step: { key, title, why, proof, brings, state },
  short,
}: {
  step: Step;
  /** What all amounts say stands over them, so that a row leaves it out. */
  short: boolean;
}) {
  const done = state === "done";
  return (
    <CardRow
      className={cn("@3xl:px-6", done && "text-fg-muted")}
      detail={
        // Its line is that of the row's name, so that words alone stand on it as the figures do.
        // One width in all rows, or their proofs would not stand under each other.
        <div className="pt-1 text-control leading-6 @md:pt-0 @md:text-end @5xl:w-(--amounts)">
          <span className="text-sm leading-6">
            {done && (
              <>
                <Tick size={14} />
                erledigt
              </>
            )}
            {state === "begun" && "in Arbeit"}
            {!state && (
              <Amount brings={brings} short={short} className="text-control tabular-nums" />
            )}
          </span>
        </div>
      }
    >
      <div className="grid grid-cols-1 items-center gap-x-6 gap-y-1 @5xl:grid-cols-[minmax(0,1fr)_var(--proofs)]">
        <span className="font-medium">
          <CardLink href={`#${key}`}>{title}</CardLink>
        </span>
        {!done && (
          <span className="text-sm leading-6 text-fg-muted">
            {proof ? <StepProofLine proof={proof} /> : why}
          </span>
        )}
      </div>
    </CardRow>
  );
}

/**
 * Over the amounts, which end before the rows' arrows, and from the width on at which a row leaves
 * these words out: that is `@md` of its own, within a padding of 20px on each side.
 */
const overAmounts = "hidden pe-[3.25rem] @min-[30.5rem]:inline @3xl:pe-14";

const Tick = ({ size, className }: { size: number; className?: string }) => (
  <Icon
    icon={Tick02Icon}
    size={size}
    stroke={1.6}
    className={cn("me-1.5 inline align-[-2px] text-success", className)}
  />
);

/**
 * What a step brings. It is an upper bound, so the words before the figure are as quiet as those
 * after it, and it is never louder than the title. An amount nobody has checked says so; muted
 * italics stand in the place of one that nobody knows.
 */
function Amount({
  brings,
  short,
  className,
}: Pick<Step, "brings"> & {
  /** In a row with room for one line, over which the words that all of them say stand once. */
  short?: boolean;
  /** The look of the figure. */
  className: string;
}) {
  if ("unknown" in brings)
    return (
      <span className="italic">
        <span className={cn(short && "@md:hidden")}>{brings.unknown} </span>unbekannt
      </span>
    );
  const { verb, bound, value, after, unchecked } = brings;
  // The spaces are the figure's own, or the quiet words would touch a large one.
  const figure = <span className={cn("text-fg", className)}> {value} </span>;
  const full = (
    <>
      {verb} {bound}
      {figure}
      {after}
      {unchecked && " (ungeprüft)"}
    </>
  );
  if (!short) return full;
  return (
    <>
      <span className="@md:hidden">{full}</span>
      {/* The figures stand under each other, so what is said of one comes before it. */}
      <span className="hidden whitespace-nowrap @md:inline">
        {unchecked && "ungeprüft, "}
        {bound}
        {figure}
      </span>
    </>
  );
}

/** While the steps are on their way: the shapes of the first and of the three after it. */
export function NextStepsLoading() {
  return (
    <SkeletonGroup
      label="Die nächsten Schritte werden geladen."
      className={cn("@container flex flex-col gap-8", amounts)}
    >
      <div className="flex flex-col gap-3">
        <Skeleton className="w-28 text-base" />
        <Card className={cn("grid grid-cols-1 gap-y-3", inset, beside)}>
          <div className={nowTitle}>
            <Skeleton className="w-4/5" />
            <Skeleton className="w-3/5 @5xl:hidden" />
          </div>
          <Skeleton className="w-3/4 text-base" />
          <div className="pt-2 @4xl:row-span-2 @4xl:pt-0">
            <StepProofSkeleton large />
          </div>
          <Skeleton className={cn("w-1/2", nowAmount)} />
          <Skeleton
            shape="block"
            className="mt-3 h-[calc(2*var(--control-md)+0.5rem)] @xl:h-(--control-md) @xl:w-48"
          />
        </Card>
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="w-20 text-base" />
        <div className="grid gap-5 @3xl:grid-cols-3">
          {[0, 1, 2].map((card) => (
            <Card key={card} className={cn("gap-5", inset)}>
              <div className="flex flex-col gap-1.5">
                {/* A title takes one line or two. */}
                <Skeleton className="w-4/5 text-lg" />
                <Skeleton className="-mt-1.5 w-1/2 text-lg" />
                <Skeleton className="w-full text-sm" />
              </div>
              <StepProofSkeleton />
              <Skeleton className="w-1/2 text-base" />
            </Card>
          ))}
        </div>
      </div>
    </SkeletonGroup>
  );
}
