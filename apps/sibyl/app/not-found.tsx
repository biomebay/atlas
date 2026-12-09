import Link from 'next/link';
import { getLocale } from '@/lib/i18n/locale';
import { m } from '@/paraglide/messages';

export default async function NotFound() {
  const locale = await getLocale();

  return (
    <section className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-24">
      <h1 className="text-2xl font-semibold">{m['not-found.title']({}, { locale })}</h1>
      <p className="text-fd-muted-foreground">
        {m['not-found.description']({}, { locale })}
      </p>
      <Link
        href="/"
        className="rounded-md bg-fd-primary px-4 py-2 text-sm font-medium text-fd-primary-foreground"
      >
        {m['not-found.home']({}, { locale })}
      </Link>
    </section>
  );
}
