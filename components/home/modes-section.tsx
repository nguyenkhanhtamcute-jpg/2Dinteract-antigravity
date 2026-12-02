import { CONVERSATION_MODES } from "@/lib/conversation";

export function ModesSection() {
  return (
    <section
      aria-labelledby="modes-heading"
      className="grid gap-10 rounded-lg bg-secondary/70 p-6 sm:p-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16"
    >
      <div>
        <h2
          id="modes-heading"
          className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
        >
          Three ways to practise
        </h2>
        <p className="mt-3 max-w-[40ch] text-muted-foreground">
          Short turns build fluency. The topic card trains the longer talk you
          need in a speaking test.
        </p>
      </div>
      <ol className="space-y-6">
        {CONVERSATION_MODES.map((mode) => (
          <li key={mode.id} className="grid gap-1 sm:grid-cols-[11rem_1fr] sm:gap-6">
            <div>
              <p className="font-semibold text-foreground">{mode.label}</p>
              <p className="text-sm text-muted-foreground">{mode.hint}</p>
            </div>
            <p className="leading-relaxed text-foreground/85">{mode.description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
