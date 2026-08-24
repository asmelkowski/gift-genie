import { useTranslation } from 'react-i18next';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorStateProps {
  error: string;
  onRetry?: () => void;
  title?: string;
}

export default function ErrorState({ error, onRetry, title }: ErrorStateProps) {
  const { t } = useTranslation('draws');

  return (
    <div className="flex items-center justify-center py-12" role="alert">
      <div className="text-center max-w-lg">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-foreground">{title || t('error.title')}</h2>
        <p className="text-muted-foreground mt-2">{error}</p>
        {onRetry && (
          <Button onClick={onRetry} variant="outline" className="mt-6">
            {t('error.retryButton')}
          </Button>
        )}
      </div>
    </div>
  );
}
