/**
 * 更新日期：2026-12-18
 * 用法（Sub-Store 脚本操作符）：
 * https://.../Rename.js#bl&blgd&flag&one&twnocn
 *
 * *** 核心参数
 * [in=]       指定输入地区词库类型（cn/zh、us/en、quan、gq/flag），留空则自动识别
 * [out=]      输出地区格式（默认中文：香港 01；可选 us/en、quan、gq/flag）
 * [fgf=]      各字段分隔符（默认为空格 " "）
 * [sn=]       序号分隔符（默认为空格 " "）
 * [name=]     自定义节点前缀
 * [nf]        将自定义前缀放在国旗之前
 * [one]       单节点时省略 01 后缀
 * [flag]      添加国旗 Emoji
 * [nm]        保留未匹配地区的节点
 *
 * *** 倍率与标识参数
 * [bl]        提取并规范化倍率（自动忽略 1× / 1.0×）
 * [blgd]      提取线路/特性固定标识（IPLC、IEPL、GPT、UDP、BT、P2P 等）
 * [blpx]      将包含特殊标识/倍率的节点排在后面
 * [blkey=]    自定义保留关键词，支持 + 分隔及 > 替换（如 IPLC+游戏>Game）
 *
 * *** 过滤参数
 * [clear]     清理无效节点（超时、过期、官网、流量等），默认开启；可传 clear=false 关闭
 * [nx]        过滤高倍率节点
 * [blnx]      仅保留高倍率节点
 * [key]       仅保留指定热门地区且编号符合规则的节点
 * [blockquic] 设置 block-quic（on / off）
 *
 * *** 台湾旗帜参数
 * [twnocn]    加上此参数，台湾节点保留 🇹🇼 旗帜，否则默认为 🇨🇳
 */

/**
 * 解析布尔参数（兼容 Sub-Store URL Hash 无值参数及 "false"/"0" 字符串）
 */
function parseBool(val, defaultVal = false) {
  if (val === undefined || val === null) return defaultVal;
  if (typeof val === "boolean") return val;
  if (val === "") return true; // 例如 #flag&one&twnocn 解析为 "" 的情况
  const normalized = String(val).trim().toLowerCase();
  if (normalized === "false" || normalized === "0" || normalized === "no" || normalized === "off") {
    return false;
  }
  return true;
}

/**
 * 安全解码 URL 参数，避免非法百分号编码导致脚本异常
 */
function safeDecode(val, fallback = "") {
  if (val === undefined || val === null) return fallback;
  const str = String(val);
  try {
    return decodeURIComponent(str);
  } catch (_) {
    return str;
  }
}

/**
 * 转义正则特殊字符
 */
function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// prettier-ignore
const FG = ['🇭🇰','🇲🇴','🇹🇼','🇯🇵','🇰🇷','🇸🇬','🇺🇸','🇬🇧','🇫🇷','🇩🇪','🇦🇺','🇦🇪','🇦🇫','🇦🇱','🇩🇿','🇦🇴','🇦🇷','🇦🇲','🇦🇹','🇦🇿','🇧🇭','🇧🇩','🇧🇾','🇧🇪','🇧🇿','🇧🇯','🇧🇹','🇧🇴','🇧🇦','🇧🇼','🇧🇷','🇻🇬','🇧🇳','🇧🇬','🇧🇫','🇧🇮','🇰🇭','🇨🇲','🇨🇦','🇨🇻','🇰🇾','🇨🇫','🇹🇩','🇨🇱','🇨🇴','🇰🇲','🇨🇬','🇨🇩','🇨🇷','🇭🇷','🇨🇾','🇨🇿','🇩🇰','🇩🇯','🇩🇴','🇪🇨','🇪🇬','🇸🇻','🇬🇶','🇪🇷','🇪🇪','🇪🇹','🇫🇯','🇫🇮','🇬🇦','🇬🇲','🇬🇪','🇬🇭','🇬🇷','🇬🇱','🇬🇹','🇬🇳','🇬🇾','🇭🇹','🇭🇳','🇭🇺','🇮🇸','🇮🇳','🇮🇩','🇮🇷','🇮🇶','🇮🇪','🇮🇲','🇮🇱','🇮🇹','🇨🇮','🇯🇲','🇯🇴','🇰🇿','🇰🇪','🇰🇼','🇰🇬','🇱🇦','🇱🇻','🇱🇧','🇱🇸','🇱🇷','🇱🇾','🇱🇹','🇱🇺','🇲🇰','🇲🇬','🇲🇼','🇲🇾','🇲🇻','🇲🇱','🇲🇹','🇲🇷','🇲🇺','🇲🇽','🇲🇩','🇲🇨','🇲🇳','🇲🇪','🇲🇦','🇲🇿','🇲🇲','🇳🇦','🇳🇵','🇳🇱','🇳🇿','🇳🇮','🇳🇪','🇳🇬','🇰🇵','🇳🇴','🇴🇲','🇵🇰','🇵🇦','🇵🇾','🇵🇪','🇵🇭','🇵🇹','🇵🇷','🇶🇦','🇷🇴','🇷🇺','🇷🇼','🇸🇲','🇸🇦','🇸🇳','🇷🇸','🇸🇱','🇸🇰','🇸🇮','🇸🇴','🇿🇦','🇪🇸','🇱🇰','🇸🇩','🇸🇷','🇸🇿','🇸🇪','🇨🇭','🇸🇾','🇹🇯','🇹🇿','🇹🇭','🇹🇬','🇹🇴','🇹🇹','🇹🇳','🇹🇷','🇹🇲','🇻🇮','🇺🇬','🇺🇦','🇺🇾','🇺🇿','🇻🇪','🇻🇳','🇾🇪','🇿🇲','🇿🇼','🇦🇩','🇷🇪','🇵🇱','🇬🇺','🇻🇦','🇱🇮','🇨🇼','🇸🇨','🇦🇶','🇬🇮','🇨🇺','🇫🇴','🇦🇽','🇧🇲','🇹🇱'];
// prettier-ignore
const EN = ['HK','MO','TW','JP','KR','SG','US','GB','FR','DE','AU','AE','AF','AL','DZ','AO','AR','AM','AT','AZ','BH','BD','BY','BE','BZ','BJ','BT','BO','BA','BW','BR','VG','BN','BG','BF','BI','KH','CM','CA','CV','KY','CF','TD','CL','CO','KM','CG','CD','CR','HR','CY','CZ','DK','DJ','DO','EC','EG','SV','GQ','ER','EE','ET','FJ','FI','GA','GM','GE','GH','GR','GL','GT','GN','GY','HT','HN','HU','IS','IN','ID','IR','IQ','IE','IM','IL','IT','CI','JM','JO','KZ','KE','KW','KG','LA','LV','LB','LS','LR','LY','LT','LU','MK','MG','MW','MY','MV','ML','MT','MR','MU','MX','MD','MC','MN','ME','MA','MZ','MM','NA','NP','NL','NZ','NI','NE','NG','KP','NO','OM','PK','PA','PY','PE','PH','PT','PR','QA','RO','RU','RW','SM','SA','SN','RS','SL','SK','SI','SO','ZA','ES','LK','SD','SR','SZ','SE','CH','SY','TJ','TZ','TH','TG','TO','TT','TN','TR','TM','VI','UG','UA','UY','UZ','VE','VN','YE','ZM','ZW','AD','RE','PL','GU','VA','LI','CW','SC','AQ','GI','CU','FO','AX','BM','TL'];
// prettier-ignore
const ZH = ['香港','澳门','台湾','日本','韩国','新加坡','美国','英国','法国','德国','澳大利亚','阿联酋','阿富汗','阿尔巴尼亚','阿尔及利亚','安哥拉','阿根廷','亚美尼亚','奥地利','阿塞拜疆','巴林','孟加拉国','白俄罗斯','比利时','伯利兹','贝宁','不丹','玻利维亚','波斯尼亚和黑塞哥维那','博茨瓦纳','巴西','英属维京群岛','文莱','保加利亚','布基纳法索','布隆迪','柬埔寨','喀麦隆','加拿大','佛得角','开曼群岛','中非共和国','乍得','智利','哥伦比亚','科摩罗','刚果(布)','刚果(金)','哥斯达黎加','克罗地亚','塞浦路斯','捷克','丹麦','吉布提','多米尼加共和国','厄瓜多尔','埃及','萨尔瓦多','赤道几内亚','厄立特里亚','爱沙尼亚','埃塞俄比亚','斐济','芬兰','加蓬','冈比亚','格鲁吉亚','加纳','希腊','格陵兰','危地马拉','几内亚','圭亚那','海地','洪都拉斯','匈牙利','冰岛','印度','印尼','伊朗','伊拉克','爱尔兰','马恩岛','以色列','意大利','科特迪瓦','牙买加','约旦','哈萨克斯坦','肯尼亚','科威特','吉尔吉斯斯坦','老挝','拉脱维亚','黎巴嫩','莱索托','利比里亚','利比亚','立陶宛','卢森堡','马其顿','马达加斯加','马拉维','马来','马尔代夫','马里','马耳他','毛利塔尼亚','毛里求斯','墨西哥','摩尔多瓦','摩纳哥','蒙古','黑山共和国','摩洛哥','莫桑比克','缅甸','纳米比亚','尼泊尔','荷兰','新西兰','尼加拉瓜','尼日尔','尼日利亚','朝鲜','挪威','阿曼','巴基斯坦','巴拿马','巴拉圭','秘鲁','菲律宾','葡萄牙','波多黎各','卡塔尔','罗马尼亚','俄罗斯','卢旺达','圣马力诺','沙特阿拉伯','塞内加尔','塞尔维亚','塞拉利昂','斯洛伐克','斯洛文尼亚','索马里','南非','西班牙','斯洛兰卡','苏丹','苏里南','斯威士兰','瑞典','瑞士','叙利亚','塔吉克斯坦','坦桑尼亚','泰国','多哥','汤加','特立尼达和多巴哥','突尼斯','土耳其','土库曼斯坦','美属维尔京群岛','乌干达','乌克兰','乌拉圭','乌兹别克斯坦','委内瑞拉','越南','也门','赞比亚','津巴布韦','安道尔','留尼汪','波兰','关岛','梵蒂冈','列支敦士登','库拉索','塞舌尔','南极','直布罗陀','古巴','法罗群岛','奥兰群岛','百慕达','东帝汶'];
// prettier-ignore
const QC = ['Hong Kong','Macao','Taiwan','Japan','Korea','Singapore','United States','United Kingdom','France','Germany','Australia','Dubai','Afghanistan','Albania','Algeria','Angola','Argentina','Armenia','Austria','Azerbaijan','Bahrain','Bangladesh','Belarus','Belgium','Belize','Benin','Bhutan','Bolivia','Bosnia and Herzegovina','Botswana','Brazil','British Virgin Islands','Brunei','Bulgaria','Burkina-faso','Burundi','Cambodia','Cameroon','Canada','CapeVerde','CaymanIslands','Central African Republic','Chad','Chile','Colombia','Comoros','Congo-Brazzaville','Congo-Kinshasa','CostaRica','Croatia','Cyprus','Czech Republic','Denmark','Djibouti','Dominican Republic','Ecuador','Egypt','EISalvador','Equatorial Guinea','Eritrea','Estonia','Ethiopia','Fiji','Finland','Gabon','Gambia','Georgia','Ghana','Greece','Greenland','Guatemala','Guinea','Guyana','Haiti','Honduras','Hungary','Iceland','India','Indonesia','Iran','Iraq','Ireland','Isle of Man','Israel','Italy','Ivory Coast','Jamaica','Jordan','Kazakstan','Kenya','Kuwait','Kyrgyzstan','Laos','Latvia','Lebanon','Lesotho','Liberia','Libya','Lithuania','Luxembourg','Macedonia','Madagascar','Malawi','Malaysia','Maldives','Mali','Malta','Mauritania','Mauritius','Mexico','Moldova','Monaco','Mongolia','Montenegro','Morocco','Mozambique','Myanmar(Burma)','Namibia','Nepal','Netherlands','New Zealand','Nicaragua','Niger','Nigeria','NorthKorea','Norway','Oman','Pakistan','Panama','Paraguay','Peru','Philippines','Portugal','PuertoRico','Qatar','Romania','Russia','Rwanda','SanMarino','SaudiArabia','Senegal','Serbia','SierraLeone','Slovakia','Slovenia','Somalia','SouthAfrica','Spain','SriLanka','Sudan','Suriname','Swaziland','Sweden','Switzerland','Syria','Tajikstan','Tanzania','Thailand','Togo','Tonga','TrinidadandTobago','Tunisia','Turkey','Turkmenistan','U.S.Virgin Islands','Uganda','Ukraine','Uruguay','Uzbekistan','Venezuela','Vietnam','Yemen','Zambia','Zimbabwe','Andorra','Reunion','Poland','Guam','Vatican','Liechtensteins','Curacao','Seychelles','Antarctica','Gibraltar','Cuba','Faroe Islands','Ahvenanmaa','Bermuda','Timor-Leste'];

const nameMap = {
  cn: "cn", zh: "cn",
  us: "us", en: "us",
  quan: "quan",
  gq: "gq", flag: "gq",
};

const specialRegex = [
  /(\d+\.)?\d+×/,
  /IPLC|IEPL|Kern|Edge|Pro|Std|Exp|Biz|Fam|Game|Buy|Zx|LB|CF|UDP|GPT|UDPN|BT|P2P/,
];

// 无效/公告/测速节点过滤正则
const nameclear = /(套餐|到期|有效|剩余|版本|已用|过期|失联|测试|官方|网址|备用|群|TEST|客服|网站|获取|订阅|流量|机场|下次|官址|联系|邮箱|工单|学术|USE|USED|TOTAL|EXPIRE|EMAIL|超时|检查|系统|时间|同步|更新|维护|公告|通知)/i;

// 固定标识映射表（已移除与 #bl 冲突的上标倍率，上标倍率统一交由倍率逻辑处理）
const blgdRules = [
  { regex: /IPLC/i, value: "IPLC" },
  { regex: /IEPL/i, value: "IEPL" },
  { regex: /核心/, value: "Kern" },
  { regex: /边缘/, value: "Edge" },
  { regex: /高级/, value: "Pro" },
  { regex: /标准/, value: "Std" },
  { regex: /实验/, value: "Exp" },
  { regex: /商宽/, value: "Biz" },
  { regex: /家宽/, value: "Fam" },
  { regex: /游戏|game/i, value: "Game" },
  { regex: /购物/, value: "Buy" },
  { regex: /专线/, value: "Zx" },
  { regex: /\bLB\b/i, value: "LB" },
  { regex: /cloudflare/i, value: "CF" },
  { regex: /\budpn\b/i, value: "UDPN" },
  { regex: /\budp\b/i, value: "UDP" },
  { regex: /\bgpt\b/i, value: "GPT" },
  { regex: /\b(BitTorrent|BT)\b/i, value: "BT" },
  { regex: /\bP2P\b/i, value: "P2P" },
];

// 上标倍率映射表（供 #bl 或仅开启 #blgd 时识别）
const supRateRules = [
  [/ˣ²(?![⁰¹²³⁴⁵⁶⁷⁸⁹])/, "2"],
  [/ˣ³/, "3"],
  [/ˣ⁴/, "4"],
  [/ˣ⁵/, "5"],
  [/ˣ⁶/, "6"],
  [/ˣ⁷/, "7"],
  [/ˣ⁸/, "8"],
  [/ˣ⁹/, "9"],
  [/ˣ¹⁰/, "10"],
  [/ˣ²⁰/, "20"],
  [/ˣ³⁰/, "30"],
  [/ˣ⁴⁰/, "40"],
  [/ˣ⁵⁰/, "50"],
];

const nameblnx = /(高倍|(?!1)2+(x|倍)|ˣ²|ˣ³|ˣ⁴|ˣ⁵|ˣ¹⁰)/i;
const namenx = /(高倍|(?!1)(0\.|\d)+(x|倍)|ˣ²|ˣ³|ˣ⁴|ˣ⁵|ˣ¹⁰)/i;
const keya = /港|Hong|HK|新加坡|SG|Singapore|日本|Japan|JP|美国|United States|US|韩|土耳其|TR|Turkey|Korea|KR|🇸🇬|🇭🇰|🇯🇵|🇺🇸|🇰🇷|🇹🇷/i;
const keyb = /(((1|2|3|4)\d)|(香港|Hong|HK) 0[5-9]|((新加坡|SG|Singapore|日本|Japan|JP|美国|United States|US|韩|土耳其|TR|Turkey|Korea|KR) 0[3-9]))/i;

// 预处理规范化规则（按数组顺序执行，避免对象键序歧义与 /g 正则 lastIndex 状态问题）
const normalizeRules = [
  [/\bUK\b/g, "GB"],
  [/BGP/g, "B-G-P"],
  [/Moscow/gi, "Russia Moscow"],
  [/Chuncheon|Seoul/gi, "Korea Chuncheon"],
  [/Hong\s?kong/gi, "Hong Kong"],
  [/London|Great Britain/gi, "United Kingdom London"],
  [/United Arab Emirates/gi, "Dubai United Arab Emirates"],
  [/(台|Tai\s?wan|TW).*?🇨🇳|🇨🇳.*?(台|Tai\s?wan|TW)/gi, "台湾"],
  [/\bUSA\b|Los Angeles|San Jose|Silicon Valley|Michigan/gi, "United States"],
  [/澳洲|墨尔本|悉尼|土澳|(深|沪|呼|京|广|杭)澳/g, "澳大利亚"],
  [/(深|沪|呼|京|广|杭)德(?!.*(I|线))|法兰克福|滬德/g, "德国"],
  [/(深|沪|呼|京|广|杭)港(?!.*(I|线))/g, "香港"],
  [/(深|沪|呼|京|广|杭|中|辽)日(?!.*(I|线))|东京|大坂/g, "日本"],
  [/狮城|(深|沪|呼|京|广|杭)新/g, "新加坡"],
  [/(深|沪|呼|京|广|杭)美|波特兰|芝加哥|哥伦布|纽约|硅谷|俄勒冈|西雅图/g, "美国"],
  [/波黑共和国/g, "波斯尼亚和黑塞哥维那"],
  [/印度尼西亚|雅加达/g, "印尼"],
  [/孟买/g, "印度"],
  [/迪拜|阿拉伯联合酋长国/g, "阿联酋"],
  [/孟加拉(?!国)/g, "孟加拉国"],
  [/捷克共和国/g, "捷克"],
  [/新台|新北|台北|台中|台南|高雄|桃园|台(?!湾|.*线)/g, "台湾"],
  [/Taipei/gi, "Taiwan"],
  [/春川|韩(?!国)|首尔/g, "韩国"],
  [/Tokyo|Osaka/gi, "Japan"],
  [/伦敦/g, "英国"],
  [/Mumbai/gi, "India"],
  [/Frankfurt/gi, "Germany"],
  [/Zurich/gi, "Switzerland"],
  [/莫斯科/g, "俄罗斯"],
  [/伊斯坦布尔/g, "土耳其"],
  [/泰國|曼谷/g, "泰国"],
  [/巴黎/g, "法国"],
  [/\d\s?GB/gi, "G"],
  [/esnc/gi, "Esnc"],
];

function getList(arg) {
  switch (arg) {
    case "us":
    case "en":
      return EN;
    case "gq":
    case "flag":
      return FG;
    case "quan":
      return QC;
    default:
      return ZH;
  }
}

/**
 * 构建地区匹配器列表（无状态，按输入词库顺序生成）
 * 对英文两位代码及英文全称使用非字母边界匹配，防止如 "PLUS" 误匹配 "US"
 */
function buildMatchers(inputTypes, outList) {
  const seen = new Set();
  const matchers = [];

  for (const type of inputTypes) {
    const arr = getList(type);
    const isAsciiWord = type === "us" || type === "quan";

    arr.forEach((key, idx) => {
      if (seen.has(key)) return;
      seen.add(key);

      const target = outList[idx];
      let testFn;

      if (type === "us") {
        // 两位国家代码：严格非字母边界，避免在英文单词内部误匹配
        const re = new RegExp(`(?:^|[^A-Za-z])${escapeRegExp(key)}(?:$|[^A-Za-z])`);
        testFn = (name) => re.test(name);
      } else if (isAsciiWord) {
        // 英文全称：不区分大小写 + 非字母边界
        const re = new RegExp(`(?:^|[^A-Za-z])${escapeRegExp(key)}(?:$|[^A-Za-z])`, "i");
        testFn = (name) => re.test(name);
      } else {
        testFn = (name) => name.includes(key);
      }

      matchers.push({ key, target, test: testFn });
    });
  }

  return matchers;
}

/**
 * 提取节点倍率（支持常规倍率写法与上标数字，自动过滤 1× / 1.0×，避免误匹配 x86 等词）
 */
function extractRate(name) {
  // 优先匹配常规倍率写法：如 2x, 0.5×, 2.5 倍, 倍率:2, x2（跳过 x86/x64 架构名）
  const rateRe =
    /(?:^|[^A-Za-z0-9])((?:倍率|x|×)\s*[:：]?\s*(\d{1,3}(?:\.\d+)?)|(\d{1,3}(?:\.\d+)?)\s*(?:倍|x|×))(?=$|[^A-Za-z0-9])/gi;

  for (const m of name.matchAll(rateRe)) {
    const token = m[1].trim();
    if (/^x(?:86|64)$/i.test(token)) continue;
    const numStr = m[2] || m[3];
    const num = parseFloat(numStr);
    if (!Number.isNaN(num) && num !== 1) {
      return `${num}×`;
    }
    return "";
  }

  // 其次匹配上标数字倍率：如 ˣ²、ˣ¹⁰
  for (const [re, val] of supRateRules) {
    if (re.test(name)) {
      return `${val}×`;
    }
  }

  return "";
}

/**
 * 批量序号化（O(N) 复杂度），同时处理单节点省略 01 后缀
 */
function addSequence(proxies, sep, omitSingle) {
  const counts = new Map();
  for (const p of proxies) {
    counts.set(p.name, (counts.get(p.name) || 0) + 1);
  }

  const seen = new Map();
  const grouped = new Map();

  for (const p of proxies) {
    const base = p.name;
    const total = counts.get(base);
    const idx = (seen.get(base) || 0) + 1;
    seen.set(base, idx);

    const newName =
      omitSingle && total === 1
        ? base
        : `${base}${sep}${String(idx).padStart(2, "0")}`;

    if (!grouped.has(base)) {
      grouped.set(base, []);
    }
    grouped.get(base).push({ ...p, name: newName });
  }

  const result = [];
  for (const items of grouped.values()) {
    result.push(...items);
  }
  return result;
}

/**
 * 特殊标识节点排后（O(N log N)）
 */
function sortSpecialLast(proxies) {
  const special = [];
  const normal = [];

  for (const proxy of proxies) {
    const priority = specialRegex.findIndex((re) => re.test(proxy.name));
    if (priority !== -1) {
      special.push({ proxy, priority });
    } else {
      normal.push(proxy);
    }
  }

  special.sort(
    (a, b) => a.priority - b.priority || a.proxy.name.localeCompare(b.proxy.name)
  );

  return normal.concat(special.map((item) => item.proxy));
}

/**
 * Sub-Store 脚本操作符标准入口
 */
function operator(proxies, targetPlatform, context) {
  const inArg = (typeof $arguments !== "undefined" && $arguments) || {};

  const nx = parseBool(inArg.nx);
  const bl = parseBool(inArg.bl);
  const nf = parseBool(inArg.nf);
  const key = parseBool(inArg.key);
  const blgd = parseBool(inArg.blgd);
  const blpx = parseBool(inArg.blpx);
  const blnx = parseBool(inArg.blnx);
  const numone = parseBool(inArg.one);
  const clear = parseBool(inArg.clear, true); // 默认开启无效节点过滤，可通过 clear=false 关闭
  const addflag = parseBool(inArg.flag);
  const nm = parseBool(inArg.nm);
  const twnocn = parseBool(inArg.twnocn);

  const FGF = inArg.fgf === undefined ? " " : safeDecode(inArg.fgf, " ");
  const XHFGF = inArg.sn === undefined ? " " : safeDecode(inArg.sn, " ");
  const FNAME = safeDecode(inArg.name, "");
  const BLKEY = safeDecode(inArg.blkey, "");
  const blockquic = safeDecode(inArg.blockquic, "");

  // 修复原脚本 inArg.在 的拼写错误，正确读取 inArg.in
  const inname = nameMap[inArg.in] || "";
  const outputName = nameMap[inArg.out] || "";

  const outList = getList(outputName);
  const inputTypes = inname ? [inname] : ["cn", "gq", "quan", "us"];
  const matchers = buildMatchers(inputTypes, outList);

  // 1. 过滤无效/高倍率/指定节点
  let result = proxies.filter((res) => {
    const resname = res.name || "";
    if (clear && nameclear.test(resname)) return false;
    if (nx && namenx.test(resname)) return false;
    if (blnx && !nameblnx.test(resname)) return false;
    if (key && !(keya.test(resname) && /2|4|6|7/i.test(resname))) return false;
    return true;
  });

  const blKeys = BLKEY ? BLKEY.split("+").filter(Boolean) : [];
  const processed = [];

  for (const orig of result) {
    const proxy = { ...orig };
    let rawName = proxy.name || "";

    // 2. 预处理：规范化地区及常见别名
    for (const [regex, replacement] of normalizeRules) {
      rawName = rawName.replace(regex, replacement);
    }

    // 3. 处理 Quic 阻断字段
    if (blockquic === "on" || blockquic === "off") {
      proxy["block-quic"] = blockquic;
    } else {
      delete proxy["block-quic"];
    }

    // 4. 处理自定义保留关键词 (BLKEY)
    let retainKey = "";
    if (blKeys.length > 0) {
      let replaced = "";
      const matchedItems = [];
      for (const item of blKeys) {
        if (item.includes(">")) {
          const [target, replacement] = item.split(">");
          if (target && rawName.includes(target) && replacement) {
            replaced = replacement;
          }
        } else if (rawName.includes(item)) {
          matchedItems.push(item);
        }
      }
      retainKey = replaced || matchedItems.join(" ");
    }

    // 5. 提取倍率 (#bl)
    const rateTag = bl ? extractRate(rawName) : "";

    // 6. 提取固定标识 (#blgd)，支持多标识保留并自动去重
    let fixedTags = "";
    if (blgd) {
      const tags = [];
      for (const rule of blgdRules) {
        if (rule.regex.test(rawName) && !tags.includes(rule.value)) {
          tags.push(rule.value);
        }
      }
      // 若仅开启 blgd 而未开启 bl，兼容保留上标倍率识别
      if (!bl && !rateTag) {
        for (const [re, val] of supRateRules) {
          if (re.test(rawName)) {
            tags.unshift(`${val}×`);
            break;
          }
        }
      }
      fixedTags = tags.join(FGF);
    }

    // 7. 匹配地区并重命名
    const matched = matchers.find((m) => m.test(rawName));
    if (matched && matched.target) {
      const regionName = matched.target;
      let flagEmoji = "";

      if (addflag) {
        const index = outList.indexOf(regionName);
        if (index !== -1) {
          flagEmoji = FG[index];
          if (!twnocn && flagEmoji === "🇹🇼") {
            flagEmoji = "🇨🇳";
          }
        }
      }

      const prefixBeforeFlag = nf ? FNAME : "";
      const prefixAfterFlag = nf ? "" : FNAME;

      const parts = [
        prefixBeforeFlag,
        flagEmoji,
        prefixAfterFlag,
        regionName,
        retainKey,
        rateTag,
        fixedTags,
      ].filter((part) => part !== "" && part !== undefined);

      proxy.name = parts.join(FGF);
      processed.push(proxy);
    } else if (nm) {
      proxy.name = FNAME ? `${FNAME}${FGF}${rawName}` : rawName;
      processed.push(proxy);
    }
  }

  // 8. 序号处理与单节点后缀清理 (#one)
  let output = addSequence(processed, XHFGF, numone);

  // 9. 特殊节点排序与 key 二次过滤
  if (blpx) output = sortSpecialLast(output);
  if (key) output = output.filter((p) => !keyb.test(p.name));

  return output;
}

/**
 * Clash / Mihomo 覆写脚本兼容入口
 * 注意：Clash 覆写环境不会注入 Sub-Store 的 $arguments
 */
function main(config) {
  try {
    if (config && Array.isArray(config.proxies)) {
      config.proxies = operator(config.proxies);
    }
    return config;
  } catch (e) {
    console.log("Rename Error: " + e);
    return config;
  }
}

// 兼容 Sub-Store（无 module 对象）及 Node.js 测试环境
if (typeof module !== "undefined" && module.exports) {
  module.exports = { main, operator };
}
