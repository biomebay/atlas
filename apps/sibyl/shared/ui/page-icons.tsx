import { buildVolumeUrl } from '@/lib/volume';
import { Icon, type IconName } from '@/shared/ui/icon';

const PAGE_ICONS: Record<string, IconName> = {
  '': 'sprite:home',
  general: 'sprite:info-circle',
  armor: 'sprite:shield',
  boosts: 'sprite:rocket',
  economic: 'sprite:coin',
  jobs: 'sprite:briefcase',
  regions: 'sprite:map',
  metro: 'sprite:train',
  mobs: 'sprite:bug',
  pets: 'sprite:paw',
  profile: 'sprite:user',
  quests: 'sprite:list-check',
  referals: 'sprite:users-group',
  reputation: 'sprite:star',
  skills: 'sprite:sparkles',
  skin: 'sprite:shirt',
  reports: 'sprite:flag',
  safety: 'sprite:lock',
  problems: 'sprite:tool',
};

const SECTION_ICONS: Record<string, IconName> = {
  'С чего начать': 'sprite:info-circle',
  'Аспекты игры': 'sprite:device-gamepad-2',
  Аккаунт: 'sprite:user-shield',
  Прочее: 'sprite:dots',
};

export function pageIcon(slug: string) {
  return <Icon name={PAGE_ICONS[slug] ?? 'sprite:file-text'} className="size-4" />;
}

export function sectionIcon(name?: string) {
  return <Icon name={(name && SECTION_ICONS[name]) || 'sprite:folder'} className="size-3.5" />;
}

/** Server folder icon: API image or globe. */
export function serverIcon(image: string | null) {
  const src = image ? buildVolumeUrl(image) : null;
  if (src) {
    return (
      <img
        src={src}
        alt=""
        width={16}
        height={16}
        className="size-4 shrink-0 rounded-sm object-cover"
      />
    );
  }

  return <Icon name="sprite:world" className="size-4" />;
}
