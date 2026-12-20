/*! @license Built-in rules ported from Untracker (github.com/zhanghai/Untracker).
 * Modified for Untrack: web port, additional platforms and parameter handling.
 * Copyright 2023 Google LLC. Licensed under the Apache License, Version 2.0:
 * https://www.apache.org/licenses/LICENSE-2.0 */
// Each rule is the body of a JavaScript function: it receives `url` (string) and `$`
// (helpers) and `return`s the new link. No return = link unchanged.
// Order matters: rules run top to bottom.

const r = String.raw;

export const BUILTIN_RULES = [
  {
    id: '0db0b0dc-f46f-40a4-8c0d-8a575a09f2a3',
    name: 'Common redirections',
    description: 'Remove common redirections (search.app, Douban, Zhihu)',
    enabled: true,
    script: r`if ($.matches(url, 'www\\.douban\\.com', '/link2/', '.*\\burl=.+')) {
    return $.getQueryParameter(url, 'url');
} else if ($.matches(url, 'search\\.app', '/', '.*\\blink=.+')) {
    return $.getQueryParameter(url, 'link');
} else if ($.matches(url, 'link\\.zhihu\\.com', '/', '.*\\btarget=.+')) {
    return $.getQueryParameter(url, 'target');
}`,
  },
  {
    id: 'web-affiliate-redirects',
    name: 'Affiliate redirects',
    description: 'Read the real address out of affiliate redirect links (Awin, CJ, Impact, Rakuten, Klook, Mavely, …) without opening them',
    enabled: true,
    script: r`return $.unwrap(url) || undefined;`,
  },
  {
    id: 'a925a9f0-84bb-46eb-bea2-1bded576d8c9',
    name: 'Common short links',
    description: 'Expand tracking short links (vt.tiktok.com, spotify.link, Shopee, pin.it, reddit /s/, a.co, …) via the server',
    enabled: true,
    script: r`// The Android app uses $.fetch here. Browsers can't open other sites
// directly, so short links are expanded by a small server
// (only for hosts on the allowlist, see shortlinks.js).
return await $.expand(url);`,
  },
  {
    id: '19d74b86-5ac0-4218-8ec8-ee89e4d237f1',
    name: 'Common analytics',
    description: 'Remove utm_*, itm_*, stm_* and ref',
    enabled: true,
    script: r`return $.removeQueryParameters(url, '[isu]tm_.*|ref');`,
  },
  {
    id: '87af5849-1e81-42bd-984e-e30a1ec08db4',
    name: 'Common ads',
    description: 'Remove fbclid, gclid, ttclid, yclid, msclkid, dclid, twclid, gbraid, wbraid, …',
    enabled: true,
    script: r`return $.removeQueryParameters(url, '(fb|g|tt|wicked|y)cl(id|source|src)|[gw]braid|msclkid|dclid|twclid|wickedid');`,
  },
  {
    id: 'web-trackers-extended',
    name: 'More common trackers',
    description: 'Google (_gl, _ga, srsltid, gad_*), Mailchimp, HubSpot, Matomo, Marketo, Yandex, …. Listed by 3+ of Firefox, ClearURLs, AdGuard, Brave',
    enabled: true,
    script: r`return $.removeQueryParameters(url, '__hssc|__hstc|_hsenc|hsCtaTracking|mc_cid|mtm_campaign|mtm_source|srsltid|__hsfp|_branch_match_id|_ga|_gl|_hsmi|_openstat|action_object_map|action_ref_map|action_type_map|at_campaign|at_campaign_type|at_creation|at_emailtype|at_link|at_link_id|at_link_origin|at_link_type|at_medium|at_ptr_name|at_recipient_id|at_recipient_list|at_send_date|dclid|fb_action_ids|fb_action_types|fb_ref|fb_source|gad_campaignid|gad_source|hsa_acc|hsa_ad|hsa_cam|hsa_grp|hsa_kw|hsa_la|hsa_mt|hsa_net|hsa_ol|hsa_src|hsa_tgt|hsa_ver|mc_eid|mkt_tok|ml_subscriber|ml_subscriber_hash|msclkid|mtm_cid|mtm_content|mtm_group|mtm_keyword|mtm_medium|mtm_placement|oly_anon_id|oly_enc_id|pk_campaign|pk_medium|pk_source|s_cid|tw_source|twclid|vero_conv|vero_id|wickedid|wt_mc|ysclid');`,
  },
  {
    id: 'web-affiliate-networks',
    name: 'Affiliate networks',
    description: 'Remove Impact, CJ, Awin, Rakuten, AppsFlyer and Branch click IDs (irclickid, cjevent, awc, af_*, _branch_*, …)',
    enabled: true,
    script: r`return $.removeQueryParameters(url, 'irclickid|irgwc|irpid|irmp[a-z_]*|sharedid|afsrc|cjevent|cjdata|awc|sscid|ranMID|ranEAID|ranSiteID|ranLinkID|_branch_match_id|_branch_referrer|af_[A-Za-z0-9_]+|clickref\\d*|tduid|aff_click_id|im_rewards|im_ref|mpid|affgroup|linkhub_token');`,
  },
  {
    id: '3805dd66-b341-4da3-b5ba-f3acc69ed189',
    name: 'Amazon',
    description: 'Remove tracking for Amazon',
    enabled: true,
    script: r`if ($.matches(url, '(.+\\.)?amazon\\.(ae|ca|cn|co\\.jp|co\\.uk|com|com\\.au|com\\.be|com\\.br|com\\.mx|com\\.tr|de|eg|es|fr|in|it|nl|pl|sa|se|sg)')) {
    url = $.setEncodedQuery(url, null);
    const path = $.getEncodedPath(url);
    const newPath = path.replace(/(?<=\/)ref=.+$/i, '');
    if (path !== newPath) {
        url = $.setEncodedPath(url, newPath);
    }
    return url;
}`,
  },
  {
    id: '7edf803f-c165-46ef-b4d1-b8cbc6b5cb65',
    name: 'Bilibili',
    description: 'Remove tracking for Bilibili',
    enabled: true,
    script: r`if ($.matches(url, '.+\\.bilibili\\.com')) {
    url = $.retainQueryParameters(url, 'business_id|business_type|itemsId|lottery_id|p|start_progress|t');
    return $.removeQueryParameters(url, 'p', '1');
}`,
  },
  {
    id: 'db094a08-e3c4-4bd9-aa98-16df86237f6d',
    name: 'Bilibili BV',
    description: 'Convert Bilibili BV codes to AV codes',
    enabled: false,
    script: r`if ($.matches(url, '.+\\.bilibili\\.com', '/video/BV[0-9A-Za-z]+/?')) {
    const bvPath = $.getEncodedPath(url);
    const bvCode = /^\/video\/BV([0-9A-Za-z]+)\/?/.exec(bvPath)[1];
    function bvToAv(bv) {
        const XOR_CODE = 23442827791579n;
        const MASK_CODE = 2251799813685247n;
        const BASE = 58n;
        const data = 'FcwAPNKTMug3GV5Lj7EJnHpWsx4tb8haYeviqBz6rkCy12mUSDQX9RdoZf';
        const bvArray = Array.from(bv);
        [bvArray[1], bvArray[7]] = [bvArray[7], bvArray[1]];
        [bvArray[2], bvArray[5]] = [bvArray[5], bvArray[2]];
        bvArray.splice(0, 1);
        const temp = bvArray.reduce((accumulator, bvChar) => accumulator * BASE + BigInt(data.indexOf(bvChar)), 0n);
        return Number((temp & MASK_CODE) ^ XOR_CODE);
    }
    const avCode = bvToAv(bvCode);
    const avPath = '/video/av' + avCode + '/';
    return $.setEncodedPath(url, avPath);
}`,
  },
  {
    id: 'ad21dada-9f09-4adf-9db2-d1575ca8b4a4',
    name: 'Douban',
    description: 'Remove tracking for Douban',
    enabled: true,
    script: r`if ($.matches(url, '.+\\.douban\\.com')) {
    return $.setEncodedQuery(url, null);
}`,
  },
  {
    id: 'c112da1e-384e-42e2-b110-ce6d8edbfe7a',
    name: 'Douyin',
    description: 'Remove tracking for Douyin',
    enabled: true,
    script: r`if ($.matches(url, '.+\\.(douyin|iesdouyin)\\.com')) {
    return $.setEncodedQuery(url, null);
}`,
  },
  {
    id: '926090a8-a98a-4168-b6a1-b6b801c76955',
    name: 'Google Search',
    description: 'Keep only the search query (q, tbm, udm) on all Google country domains',
    enabled: true,
    script: r`if ($.matches(url, '(www\\.)?google\\.(com|[a-z]{2}|co\\.[a-z]{2}|com\\.[a-z]{2})', '/search')) {
    return $.retainQueryParameters(url, 'q|tbm|udm');
}`,
  },
  {
    id: 'bcd9fcb8-bf1c-41f8-b18d-b248507e43c7',
    name: 'Instagram',
    description: 'Remove tracking for Instagram (igsh, utm, …)',
    enabled: true,
    script: r`if ($.matches(url, 'www\\.instagram\\.com')) {
    return $.setEncodedQuery(url, null);
}`,
  },
  {
    id: 'c68c4cbf-9ae5-41f6-89ba-6e3f31ffb6a2',
    name: 'JD.com',
    description: 'Remove tracking for JD.com',
    enabled: true,
    script: r`if ($.matches(url, '.+\\.jd\\.com')) {
    return $.retainQueryParameters(url, 'id|shopId|skuIds|suitId|wareId');
}`,
  },
  {
    id: '1d0c3aae-c456-4352-972a-8b0b0f6e36c1',
    name: 'Kuaishou',
    description: 'Remove tracking for Kuaishou',
    enabled: true,
    script: r`if ($.matches(url, '(.+\\.)?m\\.chenzhongtech\\.com|m\\.gifshow\\.com|.+\\.kuaishou\\.com')) {
    return $.setEncodedQuery(url, null);
}`,
  },
  {
    id: 'c722500a-17c8-462a-8a74-0c15fefe1b3e',
    name: 'NetEase Cloud Music',
    description: 'Remove tracking for NetEase Cloud Music',
    enabled: true,
    script: r`if ($.matches(url, 'y\\.music\\.163\\.com')) {
    return $.retainQueryParameters(url, 'id');
}`,
  },
  {
    id: '465d579e-bc3b-4c5b-bac3-9b84c67c7554',
    name: 'Netflix',
    description: 'Remove tracking for Netflix',
    enabled: true,
    script: r`if ($.matches(url, 'www\\.netflix\\.com')) {
    return $.setEncodedQuery(url, null);
}`,
  },
  {
    id: '21065dad-2c4c-4431-acd7-32825e831c32',
    name: 'Pinterest',
    description: 'Remove tracking for Pinterest',
    enabled: true,
    script: r`if ($.matches(url, '(([a-z]{2}|www)\\.)?pinterest\\.(com|[a-z]{2}|co\\.[a-z]{2}|com\\.[a-z]{2})')) {
    url = $.setEncodedQuery(url, null);
    const path = $.getEncodedPath(url);
    const newPath = path.replace(/(?<=\/)sent\/?$/i, '');
    if (path !== newPath) {
        url = $.setEncodedPath(url, newPath);
    }
    return url;
}`,
  },
  {
    id: '67035e8c-9418-47e7-9f62-56cd30666772',
    name: 'Reddit',
    description: 'Remove tracking for Reddit (share_id, utm, …)',
    enabled: true,
    script: r`if ($.matches(url, '(.+\\.)?reddit\\.com')) {
    return $.retainQueryParameters(url, 'context');
}`,
  },
  {
    id: '55662cf5-b43e-491a-b72b-adc1111b8583',
    name: 'Old Reddit',
    description: 'Use old Reddit instead of new Reddit',
    enabled: false,
    script: r`if ($.matches(url, '(www\\.)?reddit\\.com')) {
    return $.setHost(url, 'old.reddit.com');
} else if ($.matches(url, 'v\\.redd\\.it', '/[^/]+/?')) {
    return $.setEncodedPath($.setHost(url, 'old.reddit.com'), '/video' + $.getEncodedPath(url));
}`,
  },
  {
    id: '84c837db-f1c0-4738-b0ea-0f3d091885d7',
    name: 'rednote',
    description: 'Remove tracking for rednote (Xiaohongshu)',
    enabled: true,
    script: r`if ($.matches(url, '.+\\.xiaohongshu\\.com')) {
    return $.retainQueryParameters(url, 'xsec_token');
}`,
  },
  {
    id: '4244faaa-b50e-47f1-87a5-ac994c32b94f',
    name: 'SMZDM',
    description: 'Remove tracking for SMZDM',
    enabled: true,
    script: r`if ($.matches(url, '.+\\.smzdm\\.com')) {
    return $.setEncodedQuery(url, null);
}`,
  },
  {
    id: '8cbda6f2-d71d-4ee3-8ee0-05b245861c0d',
    name: 'Spotify',
    description: 'Remove tracking for Spotify (si, …)',
    enabled: true,
    script: r`if ($.matches(url, '(open\\.)?spotify\\.com')) {
    return $.retainQueryParameters(url, 't');
}`,
  },
  {
    id: '5ed9b3ef-f4de-44c8-bd34-5c8da6e330af',
    name: 'Stack Exchange',
    description: 'Remove the user ID from Stack Exchange links',
    enabled: true,
    script: r`if ($.matches(url, '(.+\\.stackexchange|askubuntu|serverfault|stackoverflow|superuser)\\.com', '/[aq]/[0-9]+/[0-9]+/?')) {
    return $.setEncodedPath(url, $.getEncodedPath(url).replace(/\/[0-9]+\/?$/i, ''));
}`,
  },
  {
    id: '9cb803b3-ed57-46ad-b604-8adb8c515c07',
    name: 'Taobao',
    description: 'Remove tracking for Taobao (and Tmall)',
    enabled: true,
    script: r`if ($.matches(url, '.+\\.(taobao|tmall)\\.com')) {
    return $.retainQueryParameters(url, 'id');
}`,
  },
  {
    id: '2bce062c-7336-4ab9-bfde-7a1f9b686365',
    name: 'Threads',
    description: 'Remove tracking for Threads',
    enabled: true,
    script: r`if ($.matches(url, '(www\\.)?threads\\.(com|net)')) {
    return $.setEncodedQuery(url, null);
}`,
  },
  {
    id: '8420b788-c6ee-46a6-ab3b-da04d6299beb',
    name: 'TikTok',
    description: 'Remove tracking for TikTok (_t, _r, …)',
    enabled: true,
    script: r`if ($.matches(url, '(.+\\.)?tiktok\\.com')) {
    return $.setEncodedQuery(url, null);
}`,
  },
  {
    id: '7a6a2ddb-a0a4-43fe-a97f-7cb74cd29ad5',
    name: 'X / Twitter',
    description: 'Remove tracking for X, formerly Twitter (s, t, …)',
    enabled: true,
    script: r`if ($.matches(url, '((mobile|m)\\.)?(twitter|x)\\.com')) {
    return $.setEncodedQuery(url, null);
}`,
  },
  {
    id: '88a68140-7653-4923-991d-19d1a98cd5e3',
    name: 'YouTube',
    description: 'Keep v, t, list, index. Remove si, feature, pp, …',
    enabled: true,
    script: r`if ($.matches(url, 'youtu\\.be')) {
    const id = $.getEncodedPath(url).slice(1).split('/')[0];
    if (/^[A-Za-z0-9_-]{11}$/.test(id)) {
        const q = $.getEncodedQuery(url);
        url = $.setEncodedQuery($.setEncodedPath($.setHost(url, 'www.youtube.com'), '/watch'), 'v=' + id + (q ? '&' + q : ''));
    }
}
if ($.matches(url, 'youtu\\.be|((music|www|m)\\.)?youtube\\.com')) {
    return $.retainQueryParameters(url, 'index|list|t|v');
}`,
  },
  // ---- Web-only extras (not in the original app) ----
  {
    id: 'web-facebook',
    name: 'Facebook (web extra)',
    description: 'Remove mibextid, rdid, share_url, tracking, eid, __cft__, __tn__, …',
    enabled: true,
    script: r`if ($.matches(url, '((www|m|web)\\.)?facebook\\.com|fb\\.watch')) {
    return $.removeQueryParameters(url, 'mibextid|rdid|share_url|sfnsn|extid|wtsid|__cft__.*|__tn__|tracking|eid|comment_tracking|dti|video_source|ftentidentifier|ls_ref|action_history|referral_code|referral_story_type|eav|idorvanity|rdc|rdr|paipv|_nc_x|_rdr|acontext|external_ref|gd_impression_id|referrer|sale_post_id|store_visit_source|with_pv');
}`,
  },
  {
    id: 'web-shopee',
    name: 'Shopee (web extra)',
    description: 'Product links: drop everything after ?, the path already names the item. Other pages: remove affiliate and tracking tags (mmp_pid, af_*, gads_t_sig, sp_atk, …)',
    enabled: true,
    script: r`if ($.matches(url, '(.+\\.)?shopee\\.(co\\.id|com|sg|com\\.my|co\\.th|ph|vn|tw|com\\.br|cl|com\\.co|com\\.mx)')) {
    // /shop/123/456, /product/123/456 and /Name-i.123.456 are complete without any query.
    if (/^\/(universal-link\/)?(product\/\d+\/\d+|[^/]+\/\d+\/\d+|[^/]*-i\.\d+\.\d+)\/?$/.test($.getEncodedPath(url))) {
        return $.setEncodedQuery(url, '');
    }
    return $.removeQueryParameters(url, 'mmp_pid|affiliate_seller_voucher_token|af_.*|is_retargeting|deep_and_deferred|deep_link_.*|gads_t_sig|exp_group|__mobile__|__mobile|sp_atk|xptdk|smtt|uls_trackid|share_channel_code|publish_id|extraParams|is_from_login|from_source|entryPoint');
}`,
  },
  {
    id: 'web-lazada',
    name: 'Lazada and Daraz (web extra)',
    description: 'Remove laz_trackid (affiliate ID), mkttid, exlaz, laz_share_info, spm, scm, clickTrackInfo, …',
    enabled: true,
    script: r`if ($.matches(url, '(.+\\.)?(lazada\\.(co\\.id|com\\.my|com\\.ph|co\\.th|vn|sg|com)|daraz\\.(pk|com\\.bd|lk|com\\.np))')) {
    return $.removeQueryParameters(url, 'mkttid|laz_trackid|spm|clickTrackInfo|trafficFrom|scm|acm|ad_src|did|mp|cid|pos|abid|pvid|src|from|pa|pid_pvid|impsrc|exlaz|dsource|laz_share_info|laz_token|intent|from_share_link|dfrom|dauto|sub_aff_id|sub_id\\d*|utm_.*');
}`,
  },
  {
    id: 'web-tokopedia',
    name: 'Tokopedia (web extra)',
    description: 'Remove extParam, src, trkid, whid, refined',
    enabled: true,
    script: r`if ($.matches(url, '(.+\\.)?tokopedia\\.com')) {
    return $.removeQueryParameters(url, 'extParam|src|trkid|whid|refined|share_id|shareId|share_channel|af_.*|aff_unique_id|ref');
}`,
  },
  {
    id: 'web-linkedin',
    name: 'LinkedIn (web extra)',
    description: 'Remove trk, trackingId, refId, rcm, lipi, …',
    enabled: true,
    script: r`if ($.matches(url, '(.+\\.)?linkedin\\.com')) {
    return $.removeQueryParameters(url, 'trk|trkInfo|trackingId|refId|rcm|lipi|origin|courseClaim|isSS|referenceId|upsellOrderOrigin|original_referer|originalReferer|originalSubdomain');
}`,
  },
  {
    id: 'web-twitch',
    name: 'Twitch (web extra)',
    description: 'Remove tt_medium, tt_content',
    enabled: true,
    script: r`if ($.matches(url, '(.+\\.)?twitch\\.tv')) {
    return $.removeQueryParameters(url, 'tt_medium|tt_content|sr');
}`,
  },
  {
    id: 'web-aliexpress',
    name: 'AliExpress (web extra)',
    description: 'Remove spm, scm, aff_*, algo_pvid, pdp_npi, …',
    enabled: true,
    script: r`if ($.matches(url, '(.+\\.)?aliexpress\\.(com|us|ru)', '/item/\\d+\\.html')) {
    return $.setEncodedQuery(url, null);
} else if ($.matches(url, '(.+\\.)?aliexpress\\.(com|us|ru)')) {
    return $.removeQueryParameters(url, 'sourceType|srcSns|businessType|spreadType|tt|afSmartRedirect|gatewayAdapt|sk|dp|spm|scm|pvid|scm_id|scm-url|utparam|utparam-url|aff_fsk|aff_fcid|aff_trace_key|aff_short_key|aff_platform|aff_request_id|terminal_id|pdp_npi|algo_pvid|algo_expid|algo_exp_id|curPageLogUid|mall_affr|gps-id|ws_ab_test|btsid|cv|af');
}`,
  },
  {
    id: 'web-ebay',
    name: 'eBay (web extra)',
    description: 'Remove _trkparms, _trksid, mkcid, campid, hash, …',
    enabled: true,
    script: r`if ($.matches(url, '(.+\\.)?ebay\\.(com|co\\.uk|de|fr|it|es|ca|com\\.au|nl|at|ch|ie|pl|com\\.sg|com\\.my|ph)')) {
    url = $.removeQueryParameters(url, 'customid|toolid|_trkparms|mkcid|_trksid|mkevt|amdata|ssuid|mkrid|campid|sssrc|ssspo|_from|hash|ssrc|widget_ver|siteid|_armrs');
    // (empty search fields left behind by affiliate links)
    return $.removeQueryParameters(url, '_nkw|_ipg|_sacat', '');
}`,
  },
  {
    id: 'web-us-shops',
    name: 'US shops (web extra)',
    description: 'Walmart, Target, Best Buy, Home Depot, Wayfair, iHerb, Ulta, TCGplayer: affiliate and partner tags',
    enabled: true,
    script: r`if ($.matches(url, '(.+\\.)?walmart\\.(com|ca)')) {
    return $.removeQueryParameters(url, 'affiliates_ad_id.*|campaign_id.*|irgwc|sharedid|sourceid|veh|wmlspartner.*|clickid|afsrc|ath[a-z]+|adsRedirect|wl13|u1|from');
} else if ($.matches(url, '(www\\.)?target\\.com', '/p/.*')) {
    return $.retainQueryParameters(url, 'preselect');
} else if ($.matches(url, '(www\\.)?target\\.com')) {
    return $.removeQueryParameters(url, 'clkid|cpng|TCID|afsrc|lnm|afid|intsrc|prodsku|subId\\d*');
} else if ($.matches(url, '(www\\.)?bestbuy\\.(com|ca)')) {
    return $.removeQueryParameters(url, 'loc|cmp|acampID|irclickid|irgwc|afsrc|mpid|affgroup|intl|ref');
} else if ($.matches(url, '(www\\.)?homedepot\\.(com|ca)')) {
    return $.removeQueryParameters(url, 'clickid|irgwc|afsrc|cm_mmc|cm_.*|mtc');
} else if ($.matches(url, '(www\\.)?wayfair\\.(com|ca|co\\.uk|de)')) {
    return $.removeQueryParameters(url, 'cjdata|cjevent|refID|refid|PID|pid|clickid|CJ.*');
} else if ($.matches(url, '(.+\\.)?iherb\\.com')) {
    return $.removeQueryParameters(url, 'rcode|pcode|irclickid|clickid');
} else if ($.matches(url, '(www\\.)?ulta\\.com')) {
    return $.removeQueryParameters(url, '_cl|_cid');
}`,
  },
  {
    id: 'web-global-shops',
    name: 'Temu, SHEIN, Coupang, Rakuten and K-beauty shops (web extra)',
    description: 'Temu, SHEIN, Coupang, Rakuten, YesStyle, StyleKorean, Olive Young, DHgate: share and referral codes',
    enabled: true,
    script: r`if ($.matches(url, '(.+\\.)?temu\\.com', '/goods\\.html')) {
    return $.retainQueryParameters(url, 'goods_id|sku_id');
} else if ($.matches(url, '(.+\\.)?temu\\.com')) {
    return $.removeQueryParameters(url, 'refer_.*|_oak_.*|_bg_fs|thumb_url|pic_[hw]|from_share|share_.*|locale_override|_x_.*|_p_.*');
} else if ($.matches(url, '(.+\\.)?(shein|sheingroup)\\.(com|co\\.uk|[a-z]{2}|com\\.[a-z]{2})')) {
    return $.removeQueryParameters(url, 'url_from|koc_id|ad_type|campaign|campaign_id|behaviorId|requestId|scene|test|forceRed|src_.*|share_.*|ici|scici|onelink_.*|pf|aff_.*');
} else if ($.matches(url, '(.+\\.)?coupang\\.com', '/vp/products/.*')) {
    return $.retainQueryParameters(url, 'itemId|vendorItemId');
} else if ($.matches(url, '(.+\\.)?rakuten\\.co\\.jp')) {
    return $.removeQueryParameters(url.replace(/^http:/i, 'https:'), 'scid|sc2id|icm_.*|l-id|s-id|rafcid|iasid');
} else if ($.matches(url, '(.+\\.)?yesstyle\\.com')) {
    return $.removeQueryParameters(url, 'rco|mcg|ysrc');
} else if ($.matches(url, '(.+\\.)?stylekorean\\.com')) {
    // This storefront can put a referral tag in the path instead of a query.
    url = $.setEncodedPath(url, $.getEncodedPath(url).replace(/\/(?:%26|&)tag(?:%3D|=)[^/]*/i, ''));
    return $.removeQueryParameters(url, 'tag|ref_code');
} else if ($.matches(url, 'global\\.oliveyoung\\.com', '/product/detail.*')) {
    return $.retainQueryParameters(url, 'prdtNo');
} else if ($.matches(url, '(.+\\.)?oliveyoung\\.(com|co\\.kr)')) {
    return $.removeQueryParameters(url, 'rwardCode|guestId|is[A-Z][A-Za-z0-9]*');
} else if ($.matches(url, '(.+\\.)?dhgate\\.com', '/product/.*')) {
    return $.setEncodedQuery(url, null);
} else if ($.matches(url, '(.+\\.)?dhgate\\.com')) {
    return $.removeQueryParameters(url, 'invitationCode|f|dspm|resource_id|scm_id|utm.*');
}`,
  },
  {
    id: 'web-travel',
    name: 'Travel sites (web extra)',
    description: 'Agoda, Booking.com, Expedia, Hotels.com, Trip.com, Klook: partner and affiliate IDs',
    enabled: true,
    script: r`if ($.matches(url, '(.+\\.)?agoda\\.com')) {
    return $.removeQueryParameters(url, 'cid|pcs|tag|site_id|ds|aid');
} else if ($.matches(url, '(.+\\.)?booking\\.com', '/hotel/.*')) {
    return $.setEncodedQuery(url, null);
} else if ($.matches(url, '(.+\\.)?booking\\.com')) {
    return $.removeQueryParameters(url, 'aid|label|sid|srpvid|ucfs|srepoch|sr_order|dest_type|activeTab|all_sr_blocks|highlighted_blocks|hpos|hapos|sr_pri_blocks|from_sr|from|ued');
} else if ($.matches(url, '(.+\\.)?(expedia\\.[a-z.]+|hotels\\.com|vrbo\\.com|orbitz\\.com|travelocity\\.com)')) {
    return $.removeQueryParameters(url, 'clickref|app_clickref|rffrid|affcid|afflid|affdtl|my_ad|ref_id|button_referral_source|btn_.*');
} else if ($.matches(url, '(.+\\.)?trip\\.com')) {
    return $.removeQueryParameters(url, 'Allianceid|AllianceID|allianceid|SID|sid|trip_sub\\d*|ouid|linkhub_token|locale_from');
} else if ($.matches(url, '(.+\\.)?klook\\.com')) {
    return $.removeQueryParameters(url, 'aid|aff_.*|spm|clickId|clickid|k_site');
}`,
  },
  {
    id: 'web-bing',
    name: 'Bing Search (web extra)',
    description: 'Remove qp, cvid, qs, form, sk, sc, sp',
    enabled: true,
    script: r`if ($.matches(url, '(www\\.)?bing\\.com', '/search')) {
    return $.removeQueryParameters(url, 'qp|cvid|qs|form|sk|sc|sp');
}`,
  },
  {
    id: 'web-small-sites',
    name: 'Etsy, GitHub, Wikipedia, Medium (web extra)',
    description: 'Remove click_key/click_sum, email_token/email_source, wprov, source',
    enabled: true,
    script: r`if ($.matches(url, '(.+\\.)?etsy\\.com')) {
    return $.removeQueryParameters(url, 'click_sum|click_key|organic_search_click');
} else if ($.matches(url, '(www\\.)?github\\.com')) {
    return $.removeQueryParameters(url, 'email_token|email_source');
} else if ($.matches(url, '.+\\.(wikipedia|wikimedia|wiktionary|wikiquote)\\.org')) {
    return $.removeQueryParameters(url, 'wprov');
} else if ($.matches(url, '(.+\\.)?medium\\.com')) {
    return $.removeQueryParameters(url, 'source');
}`,
  },
  {
    id: 'web-soundcloud',
    name: 'SoundCloud (web extra)',
    description: 'Remove the si share ID',
    enabled: true,
    script: r`if ($.matches(url, '(m\\.|www\\.)?soundcloud\\.com')) {
    return $.removeQueryParameters(url, 'si');
}`,
  },
  {
    id: 'web-social-extra',
    name: 'Social (web extra)',
    description: 'Share IDs on smaller social and media sites',
    enabled: true,
    script: r`if ($.matches(url, '(www\\.)?snapchat\\.com')) {
    return $.removeQueryParameters(url, 'share_id|sid|locale');
} else if ($.matches(url, '(.+\\.)?tumblr\\.com')) {
    return $.removeQueryParameters(url, 'source');
} else if ($.matches(url, '.+\\.substack\\.com')) {
    return $.removeQueryParameters(url, 'r|triedRedirect|showWelcomeOnShare|publication_id|post_id|isFreemail');
} else if ($.matches(url, '(.+\\.)?quora\\.com')) {
    return $.removeQueryParameters(url, 'share|srid|ch');
} else if ($.matches(url, '(www\\.|player\\.)?vimeo\\.com')) {
    return $.removeQueryParameters(url, 'share|fl|fe');
} else if ($.matches(url, 'maps\\.app\\.goo\\.gl')) {
    return $.removeQueryParameters(url, 'g_st');
} else if ($.matches(url, '(www\\.|maps\\.)?google\\.(com|[a-z]{2}|co\\.[a-z]{2}|com\\.[a-z]{2})', '/maps.*')) {
    return $.removeQueryParameters(url, 'entry|g_ep|g_st|skid|shorturl');
}`,
  },
];
