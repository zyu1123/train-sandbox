import type { Country } from '../../data/trains';

const FLAGS: Record<Country, string> = { 中国: '🇨🇳', 日本: '🇯🇵', 法国: '🇫🇷', 德国: '🇩🇪', 英国: '🇬🇧', 瑞士: '🇨🇭', 美国: '🇺🇸' };

/** The flag of a country, a little smaller than its name. */
export const Flag = ({ of }: { of: Country }) => (
  <span className="flag" aria-hidden="true">
    {FLAGS[of]}
  </span>
);
