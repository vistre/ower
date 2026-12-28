/**
 * Mihomo Configuration Script
 * Leo Bennett | Optimized
 * Ver 5.31 | Update: 2026-12-28
 */

function main(config) {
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
      // 自动判断是 proxies 数组还是 filter 字符串
      if (Array.isArray(proxies_or_filter)) {
        group.proxies = proxies_or_filter;
      } else if (typeof proxies_or_filter === "string") {
        group.filter = proxies_or_filter;
        // 如果是手动切换，不要 include-all (根据 YAML 逻辑，手动切换虽然 filter 很大，但也可以 include-all)
        // YAML 中 use_all_provider 对所有组生效
        group["include-all"] = true;
      }
      return group;
    };

    // 1. 基础设置
    const generalConfig = {
      "mixed-port": 7890,
      "redir-port": 9797,
      "tproxy-port": 9898,
      "mode": "Rule",
      "ipv6": false,
      "allow-lan": true,
      "bind-address": "*",
      "unified-delay": true,
      "log-level": "warning",
      "find-process-mode": "strict",
      "tcp-concurrent": true,
      "keep-alive-interval": 30,
      "geodata-mode": true,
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

    // 手动添加指纹
    if (Array.isArray(config.proxies)) {
      config.proxies.forEach(p => {
        if ((p.tls || p.network === 'ws' || p.network === 'grpc') && !p["client-fingerprint"]) {
          p["client-fingerprint"] = "chrome";
        }
      });
    }

    // 2. 内核功能
    config["tun"] = {
      enable: true,
      stack: "mixed",
      device: "meta",
      mtu: 9000,
      "exclude-uid": [10320, 10321, 10461, 99910320, 99910461],
      "dns-hijack": ["any:53", "tcp://any:53"],
      "auto-route": true,
      "strict-route": true,
      "auto-redirect": true,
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
        QUIC: { ports: [443, 8443] }
      },
      "skip-domain": [
        "+.lan",
        "+.local",
        "+.push.apple.com",
        "Mijia Cloud"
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
      "enhanced-mode": "fake-ip",
      "fake-ip-range": "198.18.0.1/16",
      "respect-rules": true,
      ipv6: false,
      "default-nameserver": ["223.5.5.5", "119.29.29.29"],
      "direct-nameserver": ["https://223.5.5.5/dns-query", "https://1.12.12.12/dns-query"],
      nameserver: ["https://8.8.8.8/dns-query", "https://1.1.1.1/dns-query"],
      "proxy-server-nameserver": ["https://223.5.5.5/dns-query", "https://1.12.12.12/dns-query"],
      "nameserver-policy": {
        'rule-set:CN,Private': ["https://223.5.5.5/dns-query", "https://1.12.12.12/dns-query"]
      },
      "fake-ip-filter": [
        "rule-set:Fake-IP-Filter"
      ]
    };

    // 4. 规则提供者
    config["rule-providers"] = {
      // Core
      "Fake-IP-Filter": createProvider("https://testingcf.jsdelivr.net/gh/DustinWin/ruleset_geodata@mihomo-ruleset/fakeip-filter.mrs", "./rules/fakeip-filter.mrs"),
      "Private": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/private.mrs", "./rules/Private.mrs"),
      "NoAds": createProvider("https://testingcf.jsdelivr.net/gh/TG-Twilight/AWAvenue-Ads-Rule@main/Filters/AWAvenue-Ads-Rule-Clash.mrs", "./rules/AWAvenue-Ads.mrs"),
      // CN
      "CN": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/cn.mrs", "./rules/CN.mrs"),
      // Media & AI
      "OpenAI": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/openai.mrs", "./rules/OpenAI.mrs"),
      "GlobalMedia": createProvider("https://testingcf.jsdelivr.net/gh/DustinWin/ruleset_geodata@mihomo-ruleset/media.mrs", "./rules/GlobalMedia.mrs"),
      "YouTube": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/youtube.mrs", "./rules/YouTube.mrs"),
      "Netflix": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/netflix.mrs", "./rules/Netflix.mrs"),
      "Netflix_IP": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo-lite/geoip/netflix.mrs", "./rules/Netflix_IP.mrs", "http", "ipcidr", "mrs"),
      // Gaming
      "SteamCN": createProvider("https://testingcf.jsdelivr.net/gh/blackmatrix7/ios_rule_script@master/rule/Clash/SteamCN/SteamCN.list", "./rules/SteamCN.list", "http", "classical", "text"),
      "steam_cn": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/steam@cn.mrs", "./rules/steam_cn.mrs"),
      "steam": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/steam.mrs", "./rules/steam.mrs"),
      "Epic": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/epicgames.mrs", "./rules/Epic.mrs"),
      "Origin": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/ea.mrs", "./rules/Origin.mrs"),
      "Sony": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/playstation.mrs", "./rules/Sony.mrs"),
      "Nintendo": createProvider("https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/nintendo.mrs", "./rules/Nintendo.mrs"),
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
    // 保留全部可用节点（用于"手动切换"等全量组）
    const filterAll = ".*";
    // 仅保留主力地区并剔除低倍率节点（用于"自动选择"等优选组）
    const filterMain = "(?i)(香港|HK|🇭🇰|台湾|TW|🇹🇼|日本|JP|🇯🇵|新加坡|SG|🇸🇬|美国|US|🇺🇸|韩国|KR|🇰🇷)(?!.*((0\\.\\d+|0)(\\s)*(x|×|倍)))";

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
      createGroup("自动选择", "url-test", Icons.Auto, filterMain, { tolerance: 50, interval: 300 }),
      createGroup("手动切换", "select", Icons.Select, filterAll),
      createGroup("Google/Gemini", "select", Icons.Google, "(?i)(香港|HK|🇭🇰|澳门|MO|🇲🇴|美国|USA|US|🇺🇸|日本|JP|🇯🇵|台湾|TW|🇹🇼|新加坡|SG|🇸🇬|韩国|KR|🇰🇷|英国|UK|🇬🇧|加拿大|CA|🇨🇦|法国|FR|🇫🇷|德国|DE|🇩🇪|澳洲|AU|🇦🇺)(?!.*((0\\.\\d+|0)(\\s)*(x|×|倍)))"),
      createGroup("OpenAI", "select", Icons.ChatGPT, ["美国节点", "日本节点", "新加坡节点", "台湾节点", "韩国节点", "其他地区"]),

      createGroup("Emby", "select", Icons.Emby, "(?i)(香港|HK|🇭🇰|台湾|TW|🇹🇼|新加坡|SG|🇸🇬|美国|US|🇺🇸|韩国|KR|🇰🇷)(?!.*(日本|JP|🇯🇵|(0\\.\\d+|0)(\\s)*(x|×|倍)))", { proxies: ["DIRECT", "低倍率节点"] }),
      createGroup("油管视频", "select", Icons.YouTube, ["自动选择", "节点选择", "香港节点", "台湾节点", "新加坡节点", "日本节点", "美国节点", "韩国节点", "低倍率节点"]),
      createGroup("奈飞视频", "select", Icons.Netflix, ["自动选择", "节点选择", "新加坡节点", "香港节点", "台湾节点", "日本节点", "美国节点", "低倍率节点"]),
      createGroup("国外媒体", "select", Icons.Media, ["自动选择", "节点选择", "香港节点", "台湾节点", "新加坡节点", "日本节点", "美国节点", "低倍率节点"]),

      createGroup("电报消息", "select", Icons.Telegram, "(?i)(新加坡|SG|🇸🇬|香港|HK|🇭🇰|台湾|TW|🇹🇼|日本|JP|🇯🇵|韩国|KR|🇰🇷|马来|MY|🇲🇾|泰国|TH|🇹🇭|越南|VN|🇻🇳|印尼|ID|🇮🇩|菲律宾|PH|🇵🇭)(?!.*((0\\.\\d+|0)(\\s)*(x|×|倍)))", { proxies: ["低倍率节点", "自动选择"] }),
      createGroup("微软服务", "select", Icons.Microsoft, ["节点选择", "DIRECT", "美国节点", "香港节点", "台湾节点"]),
      createGroup("苹果服务", "select", Icons.Apple, ["节点选择", "DIRECT", "美国节点", "香港节点", "台湾节点"]),
      createGroup("谷歌FCM", "select", Icons.Google, ["DIRECT", "节点选择", "美国节点", "香港节点", "台湾节点", "日本节点", "新加坡节点"]),
      createGroup("游戏平台", "select", Icons.Game, ["节点选择", "DIRECT", "香港节点", "日本节点", "美国节点"]),

      createGroup("低倍率节点", "url-test", Icons.LowRate, "(?i)(\\[Kitty\\]|(0\\.\\d+|0)(\\s)*(x|×|倍)|free|low|公益|低倍)", { tolerance: 50, interval: 300 }),
      createGroup("香港节点", "url-test", Icons.HK, "(?i)(香港|HK|🇭🇰)(?!.*((0\\.\\d+|0)(\\s)*(x|×|倍)))", { tolerance: 50, interval: 300 }),
      createGroup("日本节点", "url-test", Icons.JP, "(?i)(日本|JP|🇯🇵)(?!.*((0\\.\\d+|0)(\\s)*(x|×|倍)))", { tolerance: 50, interval: 300 }),
      createGroup("美国节点", "url-test", Icons.US, "(?i)(美国|USA|US|🇺🇸)(?!.*((0\\.\\d+|0)(\\s)*(x|×|倍)))", { tolerance: 50, interval: 300 }),
      createGroup("台湾节点", "url-test", Icons.TW, "(?i)(台湾|TW|🇹🇼)(?!.*((0\\.\\d+|0)(\\s)*(x|×|倍)))", { tolerance: 50, interval: 300 }),
      createGroup("新加坡节点", "url-test", Icons.SG, "(?i)(新加坡|SG|🇸🇬)(?!.*((0\\.\\d+|0)(\\s)*(x|×|倍)))", { tolerance: 50, interval: 300 }),
      createGroup("韩国节点", "url-test", Icons.KR, "(?i)(韩国|KR|🇰🇷)(?!.*((0\\.\\d+|0)(\\s)*(x|×|倍)))", { tolerance: 50, interval: 300 }),
      createGroup("其他地区", "select", Icons.Global, "^(?i)(?!.*(香港|HK|🇭🇰|日本|JP|🇯🇵|美国|US|🇺🇸|台湾|TW|🇹🇼|新加坡|SG|🇸🇬|韩国|KR|🇰🇷|(0\\.\\d+|0)(\\s)*(x|×|倍))).*$"),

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
      "RULE-SET,GoogleFCM,谷歌FCM",
      "RULE-SET,Google,Google/Gemini",
      "RULE-SET,Google_IP,Google/Gemini,no-resolve",
      "RULE-SET,OpenAI,OpenAI",
      "RULE-SET,Telegram,电报消息",
      "RULE-SET,Telegram_IP,电报消息,no-resolve",
      "RULE-SET,Microsoft,微软服务",
      "RULE-SET,Apple,苹果服务",
      "RULE-SET,Apple_IP,苹果服务,no-resolve",
      "RULE-SET,GitHub,节点选择",
      "RULE-SET,steam,游戏平台",
      "RULE-SET,Epic,游戏平台",
      "RULE-SET,Origin,游戏平台",
      "RULE-SET,Sony,游戏平台",
      "RULE-SET,Nintendo,游戏平台",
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
