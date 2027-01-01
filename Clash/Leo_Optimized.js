/**
 * Mihomo Configuration Script
 * Leo Bennett | Optimized
 * Ver 5.35 | Update: 2026-12-30
 */

function main(config, profileName) {
  if (!config || typeof config !== "object") return config;
  try {
    // 0. 辅助函数
    const createProvider = (url, path, type = "http", behavior = "domain", format = "mrs", interval = 86400, proxy = "订阅更新") => ({
      type, behavior, format, interval, proxy, path, url
    });

    const createGroup = (name, type, icon, proxies_or_filter, options = {}) => {
      const group = {
        name, type, icon,
        ...options
      };
      if (Array.isArray(proxies_or_filter)) {
        group.proxies = proxies_or_filter;
      } else if (typeof proxies_or_filter === "string" && proxies_or_filter.length > 0) {
        group.filter = proxies_or_filter;
        group["include-all"] = true;
      }
      return group;
    };

    // 1. 基础设置
    const generalConfig = {
      "mixed-port": 7890,
      "redir-port": 0,
      "tproxy-port": 0,
      "mode": "Rule",
      "ipv6": false,
      "allow-lan": true,
      "bind-address": "*",
      "unified-delay": true,
      "log-level": "warning",
      "find-process-mode": "strict",
      "tcp-concurrent": true,
      "keep-alive-idle": 600,
      "keep-alive-interval": 30,
      "geodata-mode": true,
      "geodata-loader": "memconservative",
      "geo-auto-update": true,
      "geo-update-interval": 24,
      "external-controller": "127.0.0.1:9090",
      "external-ui": "./dashboard",
      "secret": ""
    };
    Object.assign(config, generalConfig);

    if (!config.profile) config.profile = {};
    config.profile["store-selected"] = true;
    config.profile["store-fake-ip"] = true;

    config["ntp"] = {
      enable: true,
      "write-to-system": false,
      server: "time.apple.com",
      port: 123,
      interval: 30
    };

    // 按支持 uTLS 的协议精准注入指纹（覆盖隐式 TLS 的 trojan/anytls，避免误注非 TLS 节点）
    const utlsTypes = new Set(["vless", "vmess", "trojan", "anytls"]);
    if (Array.isArray(config.proxies)) {
      config.proxies.forEach(p => {
        if (
          p &&
          utlsTypes.has(p.type) &&
          (p.type === "trojan" || p.type === "anytls" || p.tls === true || p["reality-opts"]) &&
          !p["client-fingerprint"]
        ) {
          p["client-fingerprint"] = "chrome";
        }
      });
    }

    // 2. 内核功能（Windows & Android 双端通用）
    config["tun"] = {
      enable: true,
      stack: "mixed",
      device: "meta",
      mtu: 1500,
      "dns-hijack": ["any:53", "tcp://any:53"],
      "auto-route": true,
      "strict-route": true,
      "auto-detect-interface": true,
      // 路由层直接排除内网/保留网段（不进 TUN 网卡）；198.18.0.0/15 是 fake-ip 段必须留在 TUN 内，故不排除
      "route-exclude-address": [
        "0.0.0.0/8", "10.0.0.0/8", "100.64.0.0/10", "127.0.0.0/8",
        "169.254.0.0/16", "172.16.0.0/12", "192.0.0.0/24", "192.0.2.0/24",
        "192.88.99.0/24", "192.168.0.0/16", "198.51.100.0/24", "203.0.113.0/24",
        "224.0.0.0/4", "240.0.0.0/4", "255.255.255.255/32",
        "::1/128", "fc00::/7", "fe80::/10"
      ],
      "include-android-user": [0, 10]
    };

    config["sniffer"] = {
      enable: true,
      "force-dns-mapping": true,
      "parse-pure-ip": true,
      "override-destination": true,
      sniff: {
        TLS: { ports: [443, 8443] },
        HTTP: { ports: [80, "8080-8880"] },
        QUIC: { ports: [443, 8443], "override-destination": false }
      },
      "skip-dst-address": [
        "127.0.0.0/8", "10.0.0.0/8", "100.64.0.0/10",
        "172.16.0.0/12", "192.168.0.0/16", "224.0.0.0/4",
        "::1/128", "fc00::/7", "fe80::/10"
      ],
      "skip-domain": [
        "+.lan",
        "+.local",
        "+.push.apple.com",
        "Mijia Cloud",
        "geosite:private",
        "+.weixin.qq.com",
        "+.qq.com",
        "+.tencent.com",
        "+.steamserver.net",
        "+.battlenet.com.cn"
      ]
    };

    config["geox-url"] = {
      geoip: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geoip.dat",
      geosite: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geosite.dat",
      mmdb: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/country.mmdb",
      asn: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/GeoLite2-ASN.mmdb"
    };

    // 3. DNS 配置
    config["dns"] = {
      enable: true,
      listen: ":1053",
      "use-hosts": true,
      "cache-algorithm": "arc",
      "enhanced-mode": "fake-ip",
      "fake-ip-range": "198.18.0.1/16",
      "respect-rules": true,
      "direct-nameserver-follow-policy": true,
      ipv6: false,
      "default-nameserver": ["223.5.5.5", "119.29.29.29"],
      "direct-nameserver": ["https://223.5.5.5/dns-query", "https://223.6.6.6/dns-query"],
      nameserver: ["https://8.8.8.8/dns-query", "https://1.1.1.1/dns-query"],
      "proxy-server-nameserver": ["https://223.5.5.5/dns-query", "https://223.6.6.6/dns-query"],
      "nameserver-policy": {
        'rule-set:CN,Private,Apple_CN,Microsoft_CN,Games_CN,Google_CN,steam_cn': [
          "https://223.5.5.5/dns-query",
          "https://223.6.6.6/dns-query",
          "tls://223.5.5.5"
        ]
      },
      "fake-ip-filter": [
        "*.lan",
        "*.local",
        "+.battlenet.com.cn",
        "+.blzstatic.cn",
        "geosite:private",
        "geosite:connectivity-check",
        // 常见 NTP 时间服务器（避免走 Fake-IP 导致同步延迟高或失败）
        "time.*.com",
        "time.*.gov",
        "time.*.edu.cn",
        "time.*.apple.com",
        "time1.*.com",
        "time2.*.com",
        "time3.*.com",
        "time4.*.com",
        "time5.*.com",
        "time6.*.com",
        "time7.*.com",
        "ntp.*.com",
        "ntp1.*.com",
        "ntp2.*.com",
        "ntp3.*.com",
        "ntp4.*.com",
        "ntp5.*.com",
        "ntp6.*.com",
        "ntp7.*.com",
        "*.time.edu.cn",
        "time.edu.cn",
        "ntp.ntsc.ac.cn",
        "+.ntp.org.cn",
        "+.pool.ntp.org",
        "time1.cloud.tencent.com",
        "time2.cloud.tencent.com",
        "time3.cloud.tencent.com",
        "time4.cloud.tencent.com",
        "time5.cloud.tencent.com",
        "rule-set:Fake-IP-Filter"
      ]
    };

    // 4. 规则提供者
    config["rule-providers"] = {
      // Core
      "Fake-IP-Filter": createProvider("https://testingcf.jsdelivr.net/gh/DustinWin/ruleset_geodata@mihomo-ruleset/fakeip-filter.mrs", "./rules/fakeip-filter.mrs"),
      "Private": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/private.mrs", "./rules/Private.mrs"),
      "NoAds": createProvider("https://testingcf.jsdelivr.net/gh/TG-Twilight/AWAvenue-Ads-Rule@main/Filters/AWAvenue-Ads-Rule-Clash.mrs", "./rules/AWAvenue-Ads.mrs"),
      // CN 直连前置
      "CN": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/cn.mrs", "./rules/CN.mrs"),
      "Apple_CN": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/apple-cn.mrs", "./rules/Apple_CN.mrs"),
      "Microsoft_CN": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/microsoft@cn.mrs", "./rules/Microsoft_CN.mrs"),
      "Google_CN": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/google-cn.mrs", "./rules/Google_CN.mrs"),
      // Media & AI
      "AI": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/category-ai-!cn.mrs", "./rules/AI.mrs"),
      "GlobalMedia": createProvider("https://testingcf.jsdelivr.net/gh/DustinWin/ruleset_geodata@mihomo-ruleset/media.mrs", "./rules/GlobalMedia.mrs"),
      "YouTube": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/youtube.mrs", "./rules/YouTube.mrs"),
      "Netflix": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/netflix.mrs", "./rules/Netflix.mrs"),
      "Netflix_IP": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo-lite/geoip/netflix.mrs", "./rules/Netflix_IP.mrs", "http", "ipcidr", "mrs"),
      // Gaming
      "SteamCN": createProvider("https://testingcf.jsdelivr.net/gh/blackmatrix7/ios_rule_script@master/rule/Clash/SteamCN/SteamCN.list", "./rules/SteamCN.list", "http", "classical", "text"),
      "steam_cn": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/steam@cn.mrs", "./rules/steam_cn.mrs"),
      "Games_CN": createProvider("https://testingcf.jsdelivr.net/gh/DustinWin/ruleset_geodata@mihomo-ruleset/games-cn.mrs", "./rules/Games_CN.mrs"),
      "Games": createProvider("https://testingcf.jsdelivr.net/gh/DustinWin/ruleset_geodata@mihomo-ruleset/games.mrs", "./rules/games.mrs"),
      // Social
      "Telegram": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/telegram.mrs", "./rules/Telegram.mrs"),
      "Telegram_IP": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo-lite/geoip/telegram.mrs", "./rules/Telegram_IP.mrs", "http", "ipcidr", "mrs"),
      "Microsoft": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/microsoft.mrs", "./rules/Microsoft.mrs"),
      "Apple": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/apple.mrs", "./rules/Apple.mrs"),
      "Apple_IP": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo-lite/geoip/apple.mrs", "./rules/Apple_IP.mrs", "http", "ipcidr", "mrs"),
      "GitHub": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/github.mrs", "./rules/GitHub.mrs"),
      "GoogleFCM": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/googlefcm.mrs", "./rules/GoogleFCM.mrs"),
      "Google": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/google.mrs", "./rules/Google.mrs"),
      "Google_IP": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo-lite/geoip/google.mrs", "./rules/Google_IP.mrs", "http", "ipcidr", "mrs"),
      "ProxyGFWlist": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/gfw.mrs", "./rules/GFW.mrs"),
    };

    // 5. 策略组
    // 仅剔除无效公告/信息节点（用于"手动切换"、"低倍率节点"等全量组）
    const excludeInfo = "(?i)(官网|套餐|流量|测试|更新|到期|重置|剩余|过期|有效)";
    // 剔除无效公告节点及低倍率 0.x× 节点（用于主力地区优选，保留 [Kitty]）
    const excludeMain = "(?i)(官网|套餐|流量|测试|更新|到期|重置|剩余|过期|有效|(?<![\\d.])(0\\.\\d+|0)\\s*(x|×|倍))";
    // 仅保留主力地区（用于"自动选择"等优选组）
    const filterMain = "(?i)(香港|HK|🇭🇰|台湾|TW|🇹🇼|日本|JP|🇯🇵|新加坡|SG|🇸🇬|美国|US|🇺🇸|韩国|KR|🇰🇷)";

    const Icons = {
      Proxy: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Proxy.png",
      Auto: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Auto.png",
      Select: "https://testingcf.jsdelivr.net/gh/shindgewongxj/WHATSINStash@master/icon/select.png",
      Google: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Google_Search.png",
      ChatGPT: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/ChatGPT.png",
      Emby: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Emby.png",
      YouTube: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/YouTube.png",
      Netflix: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Netflix.png",
      Media: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/ForeignMedia.png",
      Telegram: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Telegram.png",
      Microsoft: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Microsoft.png",
      Apple: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Apple.png",
      Game: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Game.png",
      LowRate: "https://testingcf.jsdelivr.net/gh/shindgewongxj/WHATSINStash@master/icon/categorypig.png",
      HK: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Hong_Kong.png",
      JP: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Japan.png",
      US: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/United_States.png",
      TW: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Taiwan.png",
      SG: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Singapore.png",
      KR: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Korea.png",
      Global: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Global.png",
      Direct: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Direct.png",
      AdBlock: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/AdBlack.png",
      Final: "https://testingcf.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Final.png",
      Update: "https://testingcf.jsdelivr.net/gh/GitMetaio/Surfing@main/app/icon/Update.svg"
    };

    config["proxy-groups"] = [
      createGroup("节点选择", "select", Icons.Proxy, ["自动选择", "香港节点", "台湾节点", "日本节点", "新加坡节点", "美国节点", "手动切换", "低倍率节点", "其他地区", "DIRECT", "REJECT"]),
      createGroup("自动选择", "url-test", Icons.Auto, filterMain, { tolerance: 50, interval: 300, lazy: true, "exclude-filter": excludeMain }),
      createGroup("手动切换", "select", Icons.Select, null, { "exclude-filter": excludeInfo, "include-all": true }),
      createGroup("Google/Gemini", "select", Icons.Google, "(?i)(香港|HK|🇭🇰|澳门|MO|🇲🇴|美国|USA|US|🇺🇸|日本|JP|🇯🇵|台湾|TW|🇹🇼|新加坡|SG|🇸🇬|韩国|KR|🇰🇷|英国|UK|🇬🇧|加拿大|CA|🇨🇦|法国|FR|🇫🇷|德国|DE|🇩🇪|澳洲|AU|🇦🇺)", { "exclude-filter": excludeMain }),
      createGroup("AI", "select", Icons.ChatGPT, ["美国节点", "日本节点", "新加坡节点", "台湾节点", "韩国节点", "其他地区"]),

      createGroup("Emby", "select", Icons.Emby, "(?i)(香港|HK|🇭🇰|台湾|TW|🇹🇼|新加坡|SG|🇸🇬|美国|US|🇺🇸|韩国|KR|🇰🇷)", { "exclude-filter": "(?i)(日本|JP|🇯🇵|官网|套餐|流量|测试|更新|到期|重置|剩余|过期|有效|(?<![\\d.])(0\\.\\d+|0)\\s*(x|×|倍))", proxies: ["DIRECT", "低倍率节点"] }),
      createGroup("油管视频", "select", Icons.YouTube, ["自动选择", "节点选择", "香港节点", "台湾节点", "新加坡节点", "日本节点", "美国节点", "韩国节点", "低倍率节点"]),
      createGroup("奈飞视频", "select", Icons.Netflix, ["自动选择", "节点选择", "新加坡节点", "香港节点", "台湾节点", "日本节点", "美国节点", "低倍率节点"]),
      createGroup("国外媒体", "select", Icons.Media, ["自动选择", "节点选择", "香港节点", "台湾节点", "新加坡节点", "日本节点", "美国节点", "低倍率节点"]),

      createGroup("电报消息", "select", Icons.Telegram, "(?i)(新加坡|SG|🇸🇬|香港|HK|🇭🇰|台湾|TW|🇹🇼|日本|JP|🇯🇵|韩国|KR|🇰🇷|马来|MY|🇲🇾|泰国|TH|🇹🇭|越南|VN|🇻🇳|印尼|ID|🇮🇩|菲律宾|PH|🇵🇭)", { "exclude-filter": excludeMain, proxies: ["低倍率节点", "自动选择"] }),
      createGroup("微软服务", "select", Icons.Microsoft, ["节点选择", "DIRECT", "美国节点", "香港节点", "台湾节点"]),
      createGroup("苹果服务", "select", Icons.Apple, ["节点选择", "DIRECT", "美国节点", "香港节点", "台湾节点"]),
      createGroup("谷歌FCM", "select", Icons.Google, ["DIRECT", "节点选择", "美国节点", "香港节点", "台湾节点", "日本节点", "新加坡节点"]),
      createGroup("游戏平台", "select", Icons.Game, ["节点选择", "DIRECT", "香港节点", "日本节点", "美国节点"]),

      createGroup("低倍率节点", "url-test", Icons.LowRate, "(?i)(\\[Kitty\\]|(?<![\\d.])(0\\.\\d+|0)\\s*(x|×|倍)|free|low|公益|低倍)", { tolerance: 50, interval: 300, lazy: true, "exclude-filter": excludeInfo }),
      createGroup("香港节点", "url-test", Icons.HK, "(?i)(香港|HK|🇭🇰)", { tolerance: 50, interval: 300, lazy: true, "exclude-filter": excludeMain }),
      createGroup("日本节点", "url-test", Icons.JP, "(?i)(日本|JP|🇯🇵)", { tolerance: 50, interval: 300, lazy: true, "exclude-filter": excludeMain }),
      createGroup("美国节点", "url-test", Icons.US, "(?i)(美国|USA|US|🇺🇸)", { tolerance: 50, interval: 300, lazy: true, "exclude-filter": excludeMain }),
      createGroup("台湾节点", "url-test", Icons.TW, "(?i)(台湾|TW|🇹🇼)", { tolerance: 50, interval: 300, lazy: true, "exclude-filter": excludeMain }),
      createGroup("新加坡节点", "url-test", Icons.SG, "(?i)(新加坡|SG|🇸🇬)", { tolerance: 50, interval: 300, lazy: true, "exclude-filter": excludeMain }),
      createGroup("韩国节点", "url-test", Icons.KR, "(?i)(韩国|KR|🇰🇷)", { tolerance: 50, interval: 300, lazy: true, "exclude-filter": excludeMain }),
      createGroup("其他地区", "select", Icons.Global, null, { "exclude-filter": "(?i)(香港|HK|🇭🇰|日本|JP|🇯🇵|美国|US|🇺🇸|台湾|TW|🇹🇼|新加坡|SG|🇸🇬|韩国|KR|🇰🇷|官网|套餐|流量|测试|更新|到期|重置|剩余|过期|有效|(?<![\\d.])(0\\.\\d+|0)\\s*(x|×|倍))", "include-all": true }),

      createGroup("全球直连", "select", Icons.Direct, ["DIRECT", "节点选择"]),
      createGroup("广告拦截", "select", Icons.AdBlock, ["REJECT", "DIRECT"]),
      createGroup("漏网之鱼", "select", Icons.Final, ["节点选择", "自动选择", "DIRECT", "香港节点", "台湾节点", "日本节点", "美国节点"]),
      createGroup("订阅更新", "select", Icons.Update, ["DIRECT", "节点选择"])
    ];

    // 6. 分流规则
    config["rules"] = [
      // 内置局域网匹配（GEOIP lan，无需下载 mmdb，兜底全部私网/链路本地 IP）
      "GEOIP,lan,全球直连,no-resolve",
      "RULE-SET,Private,全球直连",
      // NTP 时间同步直连（UDP 123，避免代理转发带来高延迟或同步失败）
      "AND,((NETWORK,UDP),(DST-PORT,123)),全球直连",
      "RULE-SET,NoAds,广告拦截",

      // ==========================================
      // ============ 个人自定义保留区 ============
      // ==========================================
      "DOMAIN-KEYWORD,pilipili,全球直连",
      "DOMAIN-KEYWORD,embyplus,Emby",
      "DOMAIN-SUFFIX,cdn.bgp.yt,全球直连",
      "DOMAIN-SUFFIX,media.nijigem.by,全球直连",
      "DOMAIN-KEYWORD,steamtools,全球直连",
      "DOMAIN-SUFFIX,challenges.cloudflare.com,节点选择",
      "DOMAIN,v1.uhdnow.com,全球直连",
      "DOMAIN-SUFFIX,rainbowsky.xyz,全球直连",
      "DOMAIN-SUFFIX,genshin.biliblili.uk,全球直连",
      "DOMAIN-SUFFIX,l5okyats-2lruf01f.biliblili.uk,全球直连",
      // ==========================================
      // ============ 自定义区域结束 ============
      // ==========================================

      "RULE-SET,SteamCN,全球直连",
      "RULE-SET,steam_cn,全球直连",
      "RULE-SET,Games_CN,全球直连",
      // 战网国服直连（优先于 Games，防止被 +.battle.net 误判走代理）
      "DOMAIN-SUFFIX,battlenet.com.cn,全球直连",
      "DOMAIN-SUFFIX,blizzardgames.cn,全球直连",
      "DOMAIN-SUFFIX,blizzard.cn,全球直连",
      "DOMAIN-SUFFIX,blzstatic.cn,全球直连",
      "DOMAIN-SUFFIX,bnet.163.com,全球直连",
      "DOMAIN-SUFFIX,blz.nosdn.127.net,全球直连",
      "DOMAIN,cn.actual.battle.net,全球直连",
      "DOMAIN,cn.patch.battle.net,全球直连",
      "DOMAIN,cn.launcher.battle.net,全球直连",
      "DOMAIN,cn.account.battle.net,全球直连",
      "DOMAIN,cn.shop.battle.net,全球直连",
      "DOMAIN,cn.blizzard.com,全球直连",
      // Epic Games 下载 CDN 与连接直连（优先于 Games，避免大文件走代理）
      "DOMAIN-KEYWORD,epicgames-download,全球直连",
      "DOMAIN-SUFFIX,epicgamescdn.com,全球直连",
      "DOMAIN,fastly-download.epicgames.com,全球直连",
      "DOMAIN,egdownload.fastly-edge.com,全球直连",
      "DOMAIN,download.epicgames.com,全球直连",
      "DOMAIN,download2.epicgames.com,全球直连",
      "DOMAIN,download3.epicgames.com,全球直连",
      "DOMAIN,download4.epicgames.com,全球直连",
      "DOMAIN,connect.epicgames.dev,全球直连",
      "RULE-SET,Google_CN,全球直连",
      "RULE-SET,Microsoft_CN,全球直连",
      "RULE-SET,Apple_CN,全球直连",
      "RULE-SET,GoogleFCM,谷歌FCM",
      "RULE-SET,Google,Google/Gemini",
      "RULE-SET,Google_IP,Google/Gemini,no-resolve",
      "RULE-SET,AI,AI",
      "RULE-SET,Telegram,电报消息",
      "RULE-SET,Telegram_IP,电报消息,no-resolve",
      "RULE-SET,Microsoft,微软服务",
      "RULE-SET,Apple,苹果服务",
      "RULE-SET,Apple_IP,苹果服务,no-resolve",
      "RULE-SET,GitHub,节点选择",
      "RULE-SET,Games,游戏平台",
      "RULE-SET,YouTube,油管视频",
      "RULE-SET,Netflix,奈飞视频",
      "RULE-SET,Netflix_IP,奈飞视频,no-resolve",
      "RULE-SET,GlobalMedia,国外媒体",
      "RULE-SET,ProxyGFWlist,节点选择",
      "RULE-SET,CN,全球直连",
      "GEOIP,CN,全球直连,no-resolve",
      "MATCH,漏网之鱼"
    ];

    return config;

  } catch (e) {
    console.log("Script Error: " + e);
    return config;
  }
}
