const widths = ["w-2/5", "w-3/5", "w-1/2", "w-2/3", "w-2/5", "w-1/2"];

/** Holds the place of a searchable list. The label is announced, the shapes are not. */
export function ListSkeleton({ label, field = true }: { label: string; field?: boolean }) {
  return (
    <div>
      <p role="status" className="sr-only">
        {label}
      </p>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        {field ? <div className="mb-6 h-12 rounded-xl bg-line" /> : null}
        {widths.map((width, index) => (
          <div key={index} className="flex h-14 items-center justify-between border-b border-line">
            <div className={`h-4 rounded-full bg-line ${width}`} />
            <div className="h-4 w-10 rounded-full bg-line" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Holds the place of the four team cards. */
export function TeamsSkeleton({ label }: { label: string }) {
  return (
    <div>
      <p role="status" className="sr-only">
        {label}
      </p>
      <div
        aria-hidden="true"
        className="-mx-3 mt-10 grid grid-cols-2 gap-2 motion-safe:animate-pulse sm:mx-0 sm:gap-4"
      >
        {[1, 2, 3, 4].map((team) => (
          <div key={team} className="h-58 rounded-xl bg-line sm:h-85" />
        ))}
      </div>
    </div>
  );
}
