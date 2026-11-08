import { Link } from 'react-router';
import { usePreferences } from '../lib/preferences.jsx';

export default function NotFoundPage() {
  const { t } = usePreferences();
  return (
    <div className="grid justify-items-start gap-4">
      <h1 className="text-2xl font-semibold">{t('notFound.title')}</h1>
      <Link to="/shop" className="underline">{t('product.back')}</Link>
    </div>
  );
}
