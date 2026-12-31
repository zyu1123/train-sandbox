import { t } from '../lang';
/** What there is to see on a computer that cannot draw the table: why, and what helps. */
export function NoPicture() {
  return (
    <main className="no-picture">
      <div className="panel">
        <h1>{t('这台电脑画不出沙盘')}</h1>
        <p>{t('沙盘要靠显卡来画，现在用不上显卡。')}</p>
        <p>{t('更新显卡驱动，重启电脑再打开，多半就好了。')}</p>
        <p>{t('在虚拟机和远程桌面里一般打不开。')}</p>
      </div>
    </main>
  );
}
