import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import type { components } from '@/types/schema';

type GroupSummary = components['schemas']['GroupSummary'];

interface GroupCardProps {
  group: GroupSummary;
}

export function GroupCard({ group }: GroupCardProps) {
  const { t, i18n } = useTranslation('groups');

  const formattedDate = useMemo(() => {
    return new Intl.DateTimeFormat(i18n.language, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(group.created_at));
  }, [group.created_at, i18n.language]);

  const exclusionsLabel = group.historical_exclusions_enabled
    ? t('card.historicalExclusions', { count: group.historical_exclusions_lookback })
    : t('card.noHistoricalExclusions');

  return (
    <Link
      to={`/groups/${group.id}`}
      className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <Card className="h-full cursor-pointer hover:shadow-xl hover:-translate-y-1 hover:border-primary/30 transition-all duration-300">
        <CardHeader className="pb-3">
          <h3 className="font-semibold text-lg truncate">{group.name}</h3>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-gray-500">{t('card.created', { date: formattedDate })}</p>
          <p className="text-sm text-gray-600">{exclusionsLabel}</p>
        </CardContent>
      </Card>
    </Link>
  );
}
