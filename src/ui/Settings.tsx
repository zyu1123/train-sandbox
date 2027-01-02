import { LIGHTINGS, type Lighting, useTaste } from '../app/taste';
import { LANGUAGES, language, nameOfLanguage, setLanguage, t, translator } from '../lang';
import { usePace } from '../scene/drawing/pacing';
import { CHOICES, type Choice } from '../scene/drawing/quality';
import { Slip } from './Slip';
import { QUALITIES } from './labels';

const ABOUT: Record<Choice, string> = {
  auto: t('按电脑快慢自己调'),
  smooth: t('每秒 30 帧，画得粗一点，电脑省力'),
  balanced: t('每秒 60 帧，线条和阴影稍微粗一点'),
  fine: t('线条阴影都最细，吃力时先减帧数'),
};

/** How finely everything is drawn: as whoever plays wants it, or as the computer can do it. */
function Quality() {
  const choice = usePace((s) => s.choice);
  const grade = usePace((s) => s.step.grade);
  const choose = usePace((s) => s.choose);
  return (
    <section className="setting">
      <h3>{t('画质')}</h3>
      <div className="segmented wide" role="group" aria-label={t('画质')}>
        {CHOICES.map((one) => (
          <button key={one} aria-pressed={one === choice} title={ABOUT[one]} onClick={() => one === choice || choose(one)}>
            {QUALITIES[one]}
          </button>
        ))}
      </div>
      <p>{choice === 'auto' ? t('按电脑快慢自己调，现在是{grade}', { grade: QUALITIES[grade] }) : ABOUT[choice]}</p>
    </section>
  );
}

const LIGHTS: Record<Lighting, { name: string; about: string }> = {
  real: { name: t('真实'), about: t('像在户外：有阳光或月光、天光和柔和的暗角，线条很淡') },
  studio: { name: t('手绘'), about: t('钢笔淡彩：墨线勾边，颜色素净，像画在纸上') },
};

/** In what light everything is shown. */
function Light() {
  const lighting = useTaste((s) => s.lighting);
  const setLighting = useTaste((s) => s.setLighting);
  return (
    <section className="setting">
      <h3>{t('画风')}</h3>
      <div className="segmented wide" role="group" aria-label={t('画风')}>
        {LIGHTINGS.map((one) => (
          <button key={one} aria-pressed={one === lighting} title={LIGHTS[one].about} onClick={() => setLighting(one)}>
            {LIGHTS[one].name}
          </button>
        ))}
      </div>
      <p>{LIGHTS[lighting].about}</p>
    </section>
  );
}

/** Whether it can be told from afar which way the points are set. */
function Points() {
  const bold = useTaste((s) => s.boldPoints);
  const setBold = useTaste((s) => s.setBoldPoints);
  return (
    <section className="setting">
      <h3>{t('醒目的道岔指示')}</h3>
      <div className="segmented wide" role="group" aria-label={t('醒目的道岔指示')}>
        <button aria-pressed={bold} onClick={() => setBold(true)}>
          {t('打开')}
        </button>
        <button aria-pressed={!bold} onClick={() => setBold(false)}>
          {t('关闭')}
        </button>
      </div>
      <p>{bold ? t('粗线是道岔现在通的方向，绿色直行，黄色拐弯，缩远了也看得清') : t('铁轨中间只留一条细线，走近了才看得清')}</p>
    </section>
  );
}

/** In what language everything is said, if there is any besides Chinese. Its heading can be read by those who do not know the one that is spoken now. */
function Language() {
  if (LANGUAGES.length < 2) return null;
  return (
    <section className="setting">
      <h3>{[...new Set([t('语言'), 'Language'])].join(' · ')}</h3>
      <div className="chips" role="group" aria-label={t('语言')}>
        {LANGUAGES.map((one) => (
          <button key={one} className="chip" lang={one} aria-pressed={one === language} onClick={() => one === language || setLanguage(one)}>
            {nameOfLanguage(one)}
          </button>
        ))}
      </div>
      <p>
        {t('换了会重新打开，桌上的东西都还在')}
        {translator && ` · ${t('翻译：{name}', { name: translator })}`}
      </p>
    </section>
  );
}

/** What can be had another way, and is kept for the next time. */
export function Settings() {
  return (
    <Slip name={t('设置')} title={LANGUAGES.length > 1 ? t('画质、画风、道岔指示、语言') : t('画质、画风、道岔指示')}>
      <Quality />
      <Light />
      <Points />
      <Language />
    </Slip>
  );
}
