import Link from "next/link";
import { TRACKS, type StepState, type Track } from "@/lib/requests";

function Chevron() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 20" className="h-5 w-3 shrink-0 fill-coral">
      <path d="M1.5 0 12 10 1.5 20 0 18.5 9 10 0 1.5Z" />
    </svg>
  );
}

function StepNumber({ n, state }: { n: number; state: StepState }) {
  const tone =
    state === "upcoming"
      ? "bg-white text-muted ring-1 ring-line"
      : state === "stopped"
        ? "bg-stone-400 text-white"
        : "bg-crimson text-white";
  return (
    <span
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${tone}`}
    >
      {state === "done" ? (
        <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current">
          <path d="M6.2 11.6 2.6 8l1.1-1.1 2.5 2.5 6.1-6.1L13.4 4.4z" />
        </svg>
      ) : (
        n
      )}
    </span>
  );
}

const STATE_NOTE: Record<StepState, string | null> = {
  done: "Done",
  current: "In progress",
  upcoming: null,
  stopped: "Stopped",
};

// One track drawn like the slide: a dark label block, then three numbered step cards.
// Pass `states` to show a request's progress; leave it out for the plain overview.
export function TrackSteps({
  track,
  states,
  href,
}: {
  track: Track;
  states?: [StepState, StepState, StepState];
  href?: string;
}) {
  const def = TRACKS[track];

  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-stretch">
      <div className="flex min-h-24 flex-col justify-between gap-3 rounded-lg bg-ink p-5 text-white md:w-48 md:shrink-0">
        <h3 className="font-serif text-2xl leading-tight">{def.label}</h3>
        {href && (
          <Link
            href={href}
            className="self-start text-sm font-semibold text-coral underline-offset-4 hover:underline"
          >
            Start a request →
          </Link>
        )}
      </div>

      <ol className="flex flex-1 flex-col gap-2 md:flex-row md:items-center">
        {def.steps.map((step, i) => {
          const state = states?.[i] ?? "done";
          const dim = states && (state === "upcoming" || state === "stopped");
          return (
            <li key={i} className="flex flex-1 flex-col gap-2 md:flex-row md:items-center">
              <div
                className={`h-full flex-1 rounded-lg p-4 ${
                  state === "current" && states ? "bg-white ring-2 ring-coral" : "bg-paper"
                } ${dim ? "opacity-60" : ""}`}
              >
                <div className="flex items-center gap-2.5">
                  <StepNumber n={i + 1} state={states ? state : "current"} />
                  <span className="font-semibold">{step.actor}</span>
                </div>
                <p className="mt-2 text-sm leading-snug text-muted">{step.text}</p>
                {states && STATE_NOTE[state] && (
                  <p
                    className={`mt-2 text-xs font-bold uppercase tracking-wider ${
                      state === "stopped" ? "text-stone-500" : "text-coral"
                    }`}
                  >
                    {STATE_NOTE[state]}
                  </p>
                )}
              </div>
              {i < 2 && (
                <span className="hidden md:block">
                  <Chevron />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
