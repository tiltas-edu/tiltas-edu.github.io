// Build time only: every task in the order of the subject pages (group, then level), with what a plank shows.
import { getCollection } from 'astro:content';
import { base, t, type Lang } from '../i18n/ui';
import { excerpt } from './excerpt';
import { groupIds, groupKey } from './subjects';

export async function bridgeTasks(lang: Lang) {
  const tr = t(lang);
  const at = (group: string) => groupIds.indexOf(group as (typeof groupIds)[number]);
  return (await getCollection('tasks'))
    .map(({ id, data: d }) => ({
      id, subject: d.subject, group: d.group as string, level: d.level, href: `${base}/${lang}/tasks/${id}/`, lt: excerpt(d.lt, 80),
      groupTitle: (tr[groupKey(d.group) as keyof typeof tr] ?? d.group) as string,
    }))
    .sort((a, b) => at(a.group) - at(b.group) || a.level - b.level || a.id.localeCompare(b.id));
}
