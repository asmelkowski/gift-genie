import { FileQuestion } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  const { t } = useTranslation('common');

  return (
    <section
      className="min-h-[60vh] flex items-center justify-center px-4 py-12"
      aria-labelledby="not-found-title"
    >
      <div className="max-w-md text-center">
        <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full bg-muted">
          <FileQuestion className="size-8 text-primary" aria-hidden="true" />
        </div>
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">
          {t('notFound.code')}
        </p>
        <h1 id="not-found-title" className="mt-2 text-3xl font-bold text-foreground">
          {t('notFound.title')}
        </h1>
        <p className="mt-3 text-muted-foreground">{t('notFound.description')}</p>
        <Button asChild className="mt-8">
          <Link to="/groups">{t('notFound.backToGroups')}</Link>
        </Button>
      </div>
    </section>
  );
}
