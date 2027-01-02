/**
 * The names of stations in Latin letters, as they are written on the plates of
 * the coaches: in capitals. Only of places that are known here, as nobody can
 * tell from a character alone how it is read.
 */
const PLACES: Readonly<Record<string, string>> = {
  北京: 'BEIJING', 上海: 'SHANGHAI', 天津: 'TIANJIN', 重庆: 'CHONGQING', 哈尔滨: 'HAERBIN', 长春: 'CHANGCHUN', 沈阳: 'SHENYANG', 大连: 'DALIAN', 吉林: 'JILIN', 齐齐哈尔: 'QIQIHAER', 牡丹江: 'MUDANJIANG', 佳木斯: 'JIAMUSI', 丹东: 'DANDONG', 满洲里: 'MANZHOULI', 漠河: 'MOHE',
  石家庄: 'SHIJIAZHUANG', 太原: 'TAIYUAN', 大同: 'DATONG', 唐山: 'TANGSHAN', 秦皇岛: 'QINHUANGDAO', 承德: 'CHENGDE', 张家口: 'ZHANGJIAKOU', 呼和浩特: 'HUHEHAOTE', 包头: 'BAOTOU', 赤峰: 'CHIFENG', 通辽: 'TONGLIAO', 集宁: 'JINING',
  济南: 'JINAN', 青岛: 'QINGDAO', 烟台: 'YANTAI', 威海: 'WEIHAI', 南京: 'NANJING', 苏州: 'SUZHOU', 无锡: 'WUXI', 徐州: 'XUZHOU', 南通: 'NANTONG', 扬州: 'YANGZHOU', 连云港: 'LIANYUNGANG', 杭州: 'HANGZHOU', 宁波: 'NINGBO', 温州: 'WENZHOU', 金华: 'JINHUA', 合肥: 'HEFEI', 黄山: 'HUANGSHAN',
  福州: 'FUZHOU', 厦门: 'XIAMEN', 南昌: 'NANCHANG', 九江: 'JIUJIANG', 赣州: 'GANZHOU', 井冈山: 'JINGGANGSHAN', 郑州: 'ZHENGZHOU', 洛阳: 'LUOYANG', 开封: 'KAIFENG', 武汉: 'WUHAN', 武昌: 'WUCHANG', 汉口: 'HANKOU', 襄阳: 'XIANGYANG', 宜昌: 'YICHANG', 长沙: 'CHANGSHA', 株洲: 'ZHUZHOU', 衡阳: 'HENGYANG', 张家界: 'ZHANGJIAJIE',
  广州: 'GUANGZHOU', 深圳: 'SHENZHEN', 珠海: 'ZHUHAI', 湛江: 'ZHANJIANG', 九龙: 'JIULONG', 南宁: 'NANNING', 桂林: 'GUILIN', 柳州: 'LIUZHOU', 北海: 'BEIHAI', 海口: 'HAIKOU', 三亚: 'SANYA',
  成都: 'CHENGDU', 攀枝花: 'PANZHIHUA', 西昌: 'XICHANG', 贵阳: 'GUIYANG', 遵义: 'ZUNYI', 昆明: 'KUNMING', 大理: 'DALI', 丽江: 'LIJIANG', 拉萨: 'LASA', 日喀则: 'RIKAZE', 格尔木: 'GEERMU',
  西安: 'XIAN', 宝鸡: 'BAOJI', 延安: 'YANAN', 兰州: 'LANZHOU', 天水: 'TIANSHUI', 嘉峪关: 'JIAYUGUAN', 敦煌: 'DUNHUANG', 西宁: 'XINING', 银川: 'YINCHUAN', 乌鲁木齐: 'WULUMUQI', 吐鲁番: 'TULUFAN', 喀什: 'KASHI', 伊宁: 'YINING', 丰台: 'FENGTAI', 北京丰台: 'BEIJING FENGTAI',
};
/** Which of the stations of a town it is. */
const SIDES: Readonly<Record<string, string>> = { 东: 'DONG', 南: 'NAN', 西: 'XI', 北: 'BEI' };

/** A name in Latin letters, or nothing if it is not known how it is read. What is in Latin letters already stays. */
export function latin(name: string): string {
  const plain = name.trim();
  if (/^[\x20-\x7e]*$/.test(plain)) return plain.toUpperCase();
  if (PLACES[plain]) return PLACES[plain];
  const [town, side] = [PLACES[plain.slice(0, -1)], SIDES[plain.slice(-1)]];
  return town && side ? `${town} ${side}` : '';
}
