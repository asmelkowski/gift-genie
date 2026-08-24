import { AlertTriangle } from 'lucide-react';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { NotFoundPage } from './NotFoundPage';

export function RouteErrorPage() {
  const { t } = useTranslation('common');
  const error = useRouteError();

  const handleReload = useCallback(() => {
    window.location.reload();
  }, []);

  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundPage />;
  }

  return (
    <section
      className="min-h-[60vh] flex items-center justify-center px-4 py-12"
      aria-labelledby="route-error-title"
      role="alert"
    >
      <div className="max-w-md text-center">
        <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full bg-muted">
          <AlertTriangle className="size-8 text-destructive" aria-hidden="true" />
        </div>
        <h1 id="route-error-title" className="text-3xl font-bold text-foreground">
          {t('routeError.title')}
        </h1>
        <p className="mt-3 text-muted-foreground">{t('routeError.description')}</p>
        <Button type="button" className="mt-8" onClick={handleReload}>
          {t('routeError.reload')}
        </Button>
      </div>
    </section>
  );
}
