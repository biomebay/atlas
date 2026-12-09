'use client';

import { reatomComponent } from '@reatom/npm-react';
import { m } from '@/paraglide/messages';
import { $locale } from '@/shared/models/locale.model';

type Props = {
  error: Error & { digest?: string };
  reset: () => void;
};

/** Segment error boundary: the layout stays, the article is replaced. */
export default reatomComponent<Props>(({ ctx, reset }) => {
  const locale = ctx.spy($locale);

  return (
    <section className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-24">
      <h1 className="text-2xl font-semibold">{m['error.title']({}, { locale })}</h1>
      <p className="text-fd-muted-foreground">
        {m['error.description']({}, { locale })}
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-md bg-fd-primary px-4 py-2 text-sm font-medium text-fd-primary-foreground"
      >
        {m['error.retry']({}, { locale })}
      </button>
    </section>
  );
});
