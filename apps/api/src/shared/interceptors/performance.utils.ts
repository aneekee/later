import { PerformanceAnalyticsRequest } from './performance.types';

export const getRequestPerformanceAnalyticsData = (
  req: PerformanceAnalyticsRequest,
) => {
  const { method, url } = req;
  const urlObj = new URL(url, 'https://dummy');
  const normalizedPath = urlObj.pathname.replace(
    /\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\/\d+/gi,
    '/:id',
  );
  const target = `${method} ${normalizedPath}`;
  const params = Object.fromEntries(urlObj.searchParams);

  // a list of note ids (GET v1/notes?ids=) would bloat every row, only its size is kept
  if (urlObj.searchParams.has('ids')) {
    delete params.ids;
    params.idsCount = String(
      urlObj.searchParams
        .getAll('ids')
        .flatMap((value) => value.split(','))
        .filter((id) => id.trim()).length,
    );
  }

  // a typed keyword (GET v1/feed/notes/order?q=) is the user's own text, only its length is kept
  const keyword = urlObj.searchParams.get('q');
  if (keyword !== null) {
    delete params.q;
    params.qLength = String(keyword.length);
  }

  return { target, params };
};
