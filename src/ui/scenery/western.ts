import type { SceneryLabel } from '.';

/** What stands only in Europe or America. What there is there as well lies on the other shelves, as with the things of China. */
export const WESTERN: readonly SceneryLabel[] = [
  { kind: 'station-west', name: '欧式站房', detail: '正面朝广场，背面朝站台' },
  { kind: 'depot-west', name: '木板小站', detail: '美国小镇的车站，凸窗里的人收发电报、给列车打信号' },
  { kind: 'town-hall-west', name: '市政厅' },
  { kind: 'church-west', name: '乡村教堂' },
  { kind: 'gate-west', name: '老城门', detail: '路能从门洞里过' },
  { kind: 'castle-west', name: '城堡', detail: '连着脚下的山岩一起放' },
  { kind: 'market-west', name: '集市' },

  { kind: 'house-west', name: '随便一栋', detail: '六种小楼里随机挑' },
  { kind: 'house-west', name: '木筋屋', detail: '德国老街上的房子，木架子露在外面', looks: ['timbered'] },
  { kind: 'house-west', name: '高山木屋', detail: '屋顶压着石头，檐下堆着柴', looks: ['chalet'] },
  { kind: 'house-west', name: '石头小屋', looks: ['cottage'] },
  { kind: 'house-west', name: '红砖联排', detail: '挨着放几块，就是一条街', looks: ['terrace'] },
  { kind: 'house-west', name: '阶梯山墙屋', detail: '荷兰运河边的房子，可以挨着放', looks: ['gabled'] },
  { kind: 'house-west', name: '南法农舍', looks: ['farmstead'] },
  { kind: 'farmhouse-west', name: '白木板农舍', detail: '美国乡下带门廊的房子' },
  { kind: 'brownstone-west', name: '褐石住宅', detail: '纽约的联排老房子，门前的台阶是整条街的客厅' },
  { kind: 'flats-west', name: '临街公寓' },
  { kind: 'skyscraper-west', name: '摩天楼', detail: '一九三〇年前后的样式，一层层往里收' },

  { kind: 'building-west', name: '随便一家', detail: '五种小店里随机挑' },
  { kind: 'building-west', name: '面包房', looks: ['bakery'] },
  { kind: 'building-west', name: '小酒馆', looks: ['pub'] },
  { kind: 'building-west', name: '街角咖啡馆', looks: ['cafe'] },
  { kind: 'building-west', name: '旧书店', looks: ['bookshop'] },
  { kind: 'building-west', name: '奶酪店', looks: ['cheese'] },
  { kind: 'main-street-west', name: '主街商铺', detail: '五金店、理发店和药房连成一排', looks: ['trades'] },
  { kind: 'main-street-west', name: '老电影院', detail: '一边是杂货店，一边是银行', looks: ['pictures'] },
  { kind: 'diner-west', name: '铝皮餐馆', detail: '像一节客车那样造好再运来的不锈钢餐馆' },
  { kind: 'motel-west', name: '汽车旅馆', detail: '车停在房门口，院子里有泳池' },

  { kind: 'grain-elevator-west', name: '谷物升降塔', detail: '大草原上的粮仓：麦子从一边提上去，再从另一边流进货车；会靠到轨道边' },
  { kind: 'coaling-tower-west', name: '加煤塔', detail: '跨在一条轨道上，火车从下面穿过' },
  { kind: 'water-tank-west', name: '木水箱', detail: '给蒸汽机车上水；会靠到轨道边' },
  { kind: 'water-tower-west', name: '镇上水塔', detail: '全镇的水都在上面；最后一个字母还没有漆完' },
  { kind: 'oil-pump-west', name: '抽油机', detail: '从地下抽石油的，俗名“磕头机”' },

  { kind: 'red-barn-west', name: '红谷仓', detail: '旁边是青贮塔；屋顶刷着去看溶洞的广告' },
  { kind: 'wind-pump-west', name: '农场风车', detail: '靠风把井水抽上来' },
  { kind: 'windmill-west', name: '磨坊风车' },
  { kind: 'vineyard-west', name: '葡萄园', detail: '140 × 100 mm，和别的田能接成一片' },
  { kind: 'pasture-west', name: '牧场', detail: '140 × 100 mm，和别的田能接成一片' },
  { kind: 'wheat-west', name: '麦田', detail: '140 × 100 mm。一段接一段，靠近另一段的头上会自动接上', looks: ['wheat'] },
  { kind: 'wheat-west', name: '玉米地', detail: '140 × 100 mm。一段接一段，靠近另一段的头上会自动接上', looks: ['maize'] },
  { kind: 'wheat-west', name: '收割后的地', detail: '麦茬地里一捆捆的草卷。140 × 100 mm', looks: ['bales'] },
  { kind: 'combine-west', name: '联合收割机', detail: '田里和路上都能开' },

  { kind: 'mesa-west', name: '红岩台地', detail: '犹他和亚利桑那的红砂岩', looks: ['butte'] },
  { kind: 'mesa-west', name: '天然石拱', detail: '风和雨在红砂岩上掏出来的', looks: ['arch'] },
  { kind: 'cactus-west', name: '仙人掌' },

  { kind: 'school-bus-west', name: '黄色校车', detail: '停下时会伸出“STOP”牌，两边的车都得等' },
  { kind: 'pickup-west', name: '皮卡' },
  { kind: 'camper-west', name: '铝皮房车', detail: '挂在轿车后面走，停下来就是家' },
];
