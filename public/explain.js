// Plain-language explanations for the tracking tags Untrack removes.
// Each removed query parameter is put into one category; the UI groups by category.

export const CATEGORIES = {
  commission: {
    label: 'Commission',
    text: 'Earns whoever shared this link a cut if you buy something.',
    color: '#f5b94a',
  },
  sharer: {
    label: 'Who shared it',
    text: 'Identifies the person or account that sent you this link.',
    color: '#ff7a7a',
  },
  adclick: {
    label: 'Ad click ID',
    text: 'Ties this visit to a specific ad click and to your ad profile.',
    color: '#ff9b6a',
  },
  campaign: {
    label: 'Where it came from',
    text: 'Tells the site which ad, post, newsletter or partner sent you.',
    color: '#8ab4ff',
  },
  analytics: {
    label: 'Tracking ID',
    text: 'Session and analytics IDs that follow you from page to page and visit to visit.',
    color: '#c39bff',
  },
  context: {
    label: 'How it was shared',
    text: 'Records which app, device or button the link was shared or opened from.',
    color: '#5fd0dc',
  },
  device: {
    label: 'Device and tests',
    text: 'Notes your device type or which experiment group you were put in.',
    color: '#a3a3ad',
  },
  other: {
    label: 'Other tracking',
    text: 'Not needed to open the page. Sites add these to measure or follow clicks.',
    color: '#8e8e96',
  },
  setting: {
    label: 'Page settings',
    text: 'Not trackers, or left empty. Removed only to keep the link short; the page opens the same without them.',
    color: '#5f5f67',
  },
};

// Most important first. This is also the display order.
export const ORDER = ['commission', 'sharer', 'adclick', 'campaign', 'analytics', 'context', 'device', 'other', 'setting'];

const rx = (list) => new RegExp('^(?:' + list.join('|') + ')$', 'i');

const PATTERNS = [
  [
    'commission',
    rx([
      'mmp_pid', 'af_siteid', 'af_sub_siteid', 'af_sub\\d*', 'aff_.*', 'affiliate.*', 'affid', 'aff', 'ascsubtag',
      'linkcode', 'linkid', 'creativeasin', 'campid', 'customid', 'mkcid', 'mkevt', 'mkrid', 'irclickid', 'irgwc',
      'ranmid', 'raneaid', 'ransiteid', 'partner(?:id|_id)?', 'publisher_id', 'sub_id\\d*', 'subid\\d*', 'clickref',
      'awc', 'cjevent', 'cjdata', 'tduid', 'u1', 'afsrc',
    ]),
  ],
  [
    'sharer',
    rx([
      'si', 'igsh', 'igshid', 'share_id', 'share_?app_?id', 'sharer_?id', 'share_link_id', 'share_url', 'u_code',
      'user_id', 'sender', 'sender_device', 'invite_code', 'uls_trackid', 'mibextid', 'rdid', 'xmt', '_t', 't', 's',
      'share_token', 'sharer', 'shareid', 'sec_user_id', 'checksum', 'timestamp', 'share_item_id',
    ]),
  ],
  [
    'adclick',
    rx([
      'fbclid', 'gclid', 'gclsrc', 'gbraid', 'wbraid', 'dclid', 'msclkid', 'ttclid', 'twclid', 'yclid', 'li_fat_id',
      'epik', 'gad_.*', 'gads_t_sig', 'wickedid', 'rdt_cid', 'sccid', 'scclid', '_kx', 'obclid', 'zanpid', 'vmcid',
      'srsltid', 'ad_src', 'adgroupid', 'adid', 'ad_id', 'campaignid', 'creative', 'keyword', 'matchtype', 'network',
      'placement', 'device_model',
    ]),
  ],
  [
    'campaign',
    rx([
      'utm_.*', 'itm_.*', 'stm_.*', 'mtm_.*', 'pk_.*', 'piwik_.*', 'matomo_.*', 'mc_cid', 'mc_eid', 'cmpid', 'cmp',
      'campaign.*', 'ref_campaign', 'hmb_.*', 'sc_campaign', 'sc_channel', 'sc_content', 'sc_medium', 'sc_outcome',
      'sc_geo', 'sc_country', 'tt_medium', 'tt_content', 'wt_mc', 'wt\\.mc_id', 'ns_.*', 'oly_.*', 'vero_.*',
      '_bta_.*', 'trk_.*', 'mkt_tok', 'email_token', 'email_source', 'elqtrack.*', 'elq.*', 'mkt_.*',
    ]),
  ],
  [
    'analytics',
    rx([
      '_ga', '_gl', '_hsenc', '_hsmi', '__hssc', '__hstc', '__hsfp', 'hsctatracking', 'ysclid', '_openstat',
      'spm', 'scm', 'acm', 'clicktrackinfo', 'laz_trackid', 'mkttid', 'trkid', 'trk', 'trkinfo', 'trackingid',
      'refid', 'lipi', '_trkparms', '_trksid', 'pvid', 'algo_pvid', 'algo_expid', 'pdp_npi', 'sp_atk', 'xptdk',
      'smtt', '__cft__.*', '__tn__', 'tracking', 'eid', 'cvid', 'qs', 'click_key', 'click_sum', 'gs_lcrp',
      'gs_lp', 'sca_esv', 'sxsrf', 'ei', 'ved', 'uact', 'oq', 'aqs', 'sourceid', 'ie', 'bih', 'biw', 'dpr',
      'hash', 'abid', 'pid_pvid', 'impsrc', 'did', 'whid', 'xsec_token', 'xsec_source', 'share_from_user_hidden',
      'unique_k', 'dti', 'action_history', 'gd_impression_id', 'paipv', '_nc_x', 'acontext', 'ls_ref',
    ]),
  ],
  [
    'context',
    rx([
      'feature', 'pp', 'ref', 'ref_src', 'ref_url', 'refsrc', 'referrer', 'referral.*', 'src', 'source', 'from',
      'from_source', 'share_channel_code', 'publish_id', 'context', 'entrypoint', 'extparam', 'is_from_login',
      'sc', 'sk', 'sp', 'form', 'rcm', 'slof', 'wprov', 'share_source', 'share_medium', 'share_plat', 'share_from',
      'share_tag', 'share_session_id', 'share_type', 'sfnsn', 'extid', 'wtsid', 'trafficfrom', 'pos', 'mp', 'cid',
      'pa', 'tbm_ref', 'ref_type', 'source_ref', 'video_source', 'ftentidentifier', 'comment_tracking',
      'external_ref', 'store_visit_source', 'sale_post_id', 'with_pv', 'idorvanity', 'rdc', 'rdr', '_rdr',
      'eav', 'refined', 'vd_source', 'spm_id_from', 'from_spmid', 'launch_from', 'enter_from', 'enter_method',
      'previous_page', 'embed_source', 'fs', 'app', 'utm', 'bbid', 'ts', 'tt_from', 'is_copy_url', 'is_from_webapp',
      'web_id', 'checksum_link',
    ]),
  ],
  [
    'device',
    rx([
      '__mobile__', '__mobile', 'exp_group', 'is_retargeting', 'deep_and_deferred', 'deep_link_.*', '_r', 'r',
      'device_platform', 'os', 'platform', 'mobile', 'is_mobile', 'app_version', 'region', 'language', 'lang_code',
      'abtest', 'ab', 'experiment.*', 'variant', 'bucket',
    ]),
  ],
];

// ---------------------------------------------------------------------------
// Platform-aware descriptions: same key can mean different things on different sites,
// and some values tell you exactly who gets paid (affiliate IDs).

// X / Twitter `s=` share codes, from X's own web app code (catalogued by Unfurl).
const X_DEVICE = { a: 'the Android app', i: 'the iOS app', w: 'X on the web', p: 'the iPhone app', d: 'the iPad app', g: 'Gryphon (iOS)' };
const X_S = {
  '01': 'a:SMS', '02': 'a:Email', '03': 'a:Gmail', '04': 'a:Facebook', '05': 'a:WeChat', '06': 'a:Line', '07': 'a:Messenger',
  '08': 'a:WhatsApp', '09': 'a:another app', 10: 'i:Messages', 11: 'i:Email', 12: 'i:another app', 13: 'a:Download',
  14: 'i:Download', 15: 'a:Hangouts', 16: 'a:X DM', 17: 'w:Email', 18: 'w:Download', 19: 'a:Copy link', 20: 'w:Copy link',
  21: 'i:Copy link', 22: 'i:Snapchat', 23: 'a:Snapchat', 24: 'i:WhatsApp', 25: 'i:Messenger', 26: 'i:Facebook', 27: 'i:Gmail',
  28: 'i:Telegram', 29: 'i:Line', 30: 'i:Viber', 31: 'a:Slack', 32: 'a:Kakao', 33: 'a:Discord', 34: 'a:Reddit',
  35: 'a:Telegram', 36: 'a:Instagram', 37: 'a:Daum', 38: 'i:Instagram', 39: 'i:LinkedIn', 40: 'a:LinkedIn', 41: 'g:Copy link',
  42: 'p:SMS', 43: 'p:Email', 44: 'p:another app', 45: 'p:Download', 46: 'p:Copy link', 47: 'p:Snapchat', 48: 'p:WhatsApp',
  49: 'p:Messenger', 50: 'p:Facebook', 51: 'p:Gmail', 52: 'p:Telegram', 53: 'p:Line', 54: 'p:Viber', 55: 'p:Instagram',
  56: 'p:LinkedIn', 57: 'd:SMS', 58: 'd:Email', 59: 'd:another app', 60: 'd:Download', 61: 'd:Copy link', 62: 'd:Snapchat',
  63: 'd:WhatsApp', 64: 'd:Messenger', 65: 'd:Facebook', 66: 'd:Gmail', 67: 'd:Telegram', 68: 'd:Line', 69: 'd:Viber',
  70: 'd:Instagram', 71: 'd:LinkedIn',
};
function xShare(v) {
  const code = X_S[String(v).padStart(2, '0')] || X_S[Number(v)];
  if (!code) return `X share code ${v}: tells X which device and button the link came from.`;
  const [d, method] = code.split(':');
  return method === 'Copy link'
    ? `Shared from ${X_DEVICE[d]} with the Copy link button.`
    : method === 'Download'
      ? `Saved from ${X_DEVICE[d]} with the Download button.`
      : `Shared from ${X_DEVICE[d]} to ${method}.`;
}

const digits = (v, re) => ((re.exec(String(v || '')) || [])[1] || '');
const quote = (v, max = 40) => {
  const t = String(v || '').trim();
  return t.length > max ? t.slice(0, max - 1) + '…' : t;
};

// [host regex | null, key regex, category, detail (string | (value) => string | null)]
const SPECIAL = [
  // X / Twitter
  [/(^|\.)(x|twitter)\.com$/, /^s$/, 'context', xShare],
  [/(^|\.)(x|twitter)\.com$/, /^[at]$/, 'sharer', 'Token tied to the account and device session that shared this post.'],
  [/(^|\.)(x|twitter)\.com$/, /^(cn|refsrc|ref_src|ref_url)$/, 'context', 'Where the link was shared from.'],
  // YouTube, Spotify, Instagram, TikTok
  [/(^|\.)(youtube\.com|youtu\.be)$/, /^si$/, 'sharer', 'YouTube share ID, linked to the account that shared it.'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, /^feature$/, 'context', (v) => `Which YouTube button was used (${quote(v)}).`],
  [/(^|\.)spotify\.(com|link)$/, /^si$/, 'sharer', 'Spotify share ID, linked to the account that shared it.'],
  [/(^|\.)instagram\.com$/, /^igsh(id)?$/, 'sharer', 'Instagram share ID, linked to the account that shared it.'],
  [/(^|\.)tiktok\.com$/, /^_t$/, 'sharer', 'TikTok share token, linked to the account that shared it.'],
  [/(^|\.)tiktok\.com$/, /^(_r|is_from_webapp|sender_device|share_app_id|share_link_id)$/, 'context', 'Which app and device the TikTok link was shared from.'],
  // Shopee
  [/(^|\.)shopee\./, /^(utm_source|mmp_pid)$/, 'commission', (v) => (/^an_\d+/.test(v) ? `Shopee affiliate ID ${digits(v, /^an_(\d+)/)}. This account earns a commission if you buy.` : null)],
  [/(^|\.)shopee\./, /^utm_medium$/, 'commission', (v) => (/affiliate/i.test(v) ? 'Marks the visit as coming from an affiliate.' : null)],
  [/(^|\.)shopee\./, /^affiliate_seller_voucher_token$/, 'commission', 'Affiliate voucher. Removing it may also remove a discount the sharer attached.'],
  [/(^|\.)shopee\./, /^uls_trackid$/, 'sharer', 'Shopee share ID for the person who sent the link.'],
  [/(^|\.)shopee\./, /^(__mobile__|__mobile)$/, 'setting', 'Asks for the mobile layout.'],
  // Amazon
  [/(^|\.)amazon\./, /^tag$/, 'commission', (v) => `Amazon affiliate tag "${quote(v)}". This account earns a commission if you buy.`],
  [/(^|\.)amazon\./, /^(linkCode|linkId|ascsubtag|creative|creativeASIN|camp)$/, 'commission', 'Amazon Associates link details.'],
  [/(^|\.)amazon\./, /^(th|psc|lv|plpRedirect|smid)$/, 'setting', 'Picks the default size, colour or seller on the product page.'],
  [/(^|\.)amazon\./, /^(keywords|qid|sr|crid|sprefix|dib|dib_tag)$/, 'context', 'The Amazon search that led to this product.'],
  [/(^|\.)amazon\./, /^(channelId|pd_rd_.*|pf_rd_.*|content-id)$/, 'analytics', null],
  // Lazada / Daraz
  [/(^|\.)(lazada|daraz)\./, /^laz_trackid$/, 'commission', (v) => { const id = digits(v, /mm_(\d+)/); return id ? `Lazada affiliate ID ${id}. This account earns a commission if you buy.` : 'Lazada affiliate tracking ID.'; }],
  [/(^|\.)(lazada|daraz)\./, /^exlaz$/, 'commission', 'Lazada affiliate click details.'],
  [/(^|\.)(lazada|daraz)\./, /^mkttid$/, 'adclick', 'Lazada marketing click ID.'],
  [/(^|\.)(lazada|daraz)\./, /^(laz_share_info|laz_token)$/, 'sharer', 'Identifies the Lazada account that shared the link.'],
  [/(^|\.)(lazada|daraz)\./, /^(dsource|trafficFrom|from_share_link|dfrom)$/, 'context', null],
  [/(^|\.)(lazada|daraz)\./, /^(intent|dauto)$/, 'setting', null],
  // AliExpress
  [/(^|\.)aliexpress\./, /^(aff_.*|sk|tt)$/, 'commission', 'AliExpress affiliate details. The sharer earns a commission if you buy.'],
  [/(^|\.)aliexpress\./, /^terminal_id$/, 'device', 'ID of the device that created the link.'],
  [/(^|\.)aliexpress\./, /^(srcSns|spreadType|businessType|sourceType)$/, 'context', (v) => `How it was shared (${quote(v)}).`],
  [/(^|\.)aliexpress\./, /^(afSmartRedirect|gatewayAdapt)$/, 'setting', null],
  // eBay Partner Network
  [/(^|\.)ebay\./, /^campid$/, 'commission', (v) => `eBay Partner Network campaign ${quote(v)}. This account earns a commission if you buy.`],
  [/(^|\.)ebay\./, /^(mkcid|mkrid|mkevt|toolid|customid|siteid)$/, 'commission', 'eBay Partner Network link details.'],
  [/(^|\.)ebay\./, /^(_armrs|_nkw|_ipg|_sacat|_from)$/, 'setting', null],
  // Impact network (Walmart, Target, Best Buy, Home Depot, TCGplayer, …)
  [null, /^irclickid$/, 'adclick', 'Impact affiliate click ID for this exact click.'],
  [null, /^(irgwc|afsrc|sharedid|irmp.*)$/, 'commission', 'Impact affiliate flags. Mark the visit as an affiliate referral.'],
  [null, /^irpid$/, 'commission', (v) => `Impact partner ID ${quote(v)}.`],
  [/(^|\.)walmart\./, /^wmlspartner.*$/, 'commission', (v) => `Walmart affiliate partner ${quote(v)}.`],
  [/(^|\.)walmart\./, /^(affiliates_ad_id.*|campaign_id.*|veh|sourceid|clickid)$/, 'commission', 'Walmart affiliate link details.'],
  [/(^|\.)target\.com$/, /^afid$/, 'commission', (v) => `Target affiliate: ${quote(v)}.`],
  [/(^|\.)target\.com$/, /^(clkid|TCID)$/, 'adclick', 'Affiliate click ID for this exact click.'],
  [/(^|\.)target\.com$/, /^(lnm|cpng|afsrc)$/, 'commission', 'Target affiliate link details.'],
  [/(^|\.)bestbuy\./, /^loc$/, 'sharer', (v) => `Name of the creator who shared it: ${quote(v)}.`],
  [/(^|\.)bestbuy\./, /^(cmp|acampID|mpid|affgroup)$/, 'commission', 'Best Buy affiliate campaign details.'],
  [/(^|\.)homedepot\./, /^(cm_mmc|clickid)$/, 'commission', 'Home Depot affiliate campaign and click ID.'],
  // CJ (Wayfair, …)
  [null, /^(cjevent|cjdata)$/, 'commission', 'CJ affiliate click ID. The sharer earns a commission if you buy.'],
  [/(^|\.)wayfair\./, /^(refID|PID|clickid)$/, 'commission', 'CJ affiliate publisher and click IDs.'],
  // Temu, SHEIN, Coupang, Rakuten, K-beauty, DHgate, iHerb, Ulta
  [/(^|\.)temu\.com$/, /^(refer_share_suin|refer_share_id)$/, 'sharer', 'Encoded ID of the Temu account that shared it.'],
  [/(^|\.)temu\.com$/, /^(refer_share_channel|from_share|share_.*)$/, 'context', (v) => (v && v !== '1' ? `Shared with: ${quote(v)}.` : null)],
  [/(^|\.)temu\.com$/, /^_oak_.*$/, 'analytics', null],
  [/(^|\.)temu\.com$/, /^(thumb_url|pic_[hw]|_bg_fs|locale_override)$/, 'setting', 'Picture and display settings for the share card.'],
  [/(^|\.)shein\./, /^(koc_id)$/, 'commission', (v) => `SHEIN creator (KOC) ID ${quote(v)}. This creator earns a commission if you buy.`],
  [/(^|\.)shein\./, /^url_from$/, 'commission', (v) => (/affiliate/i.test(v) ? 'Marks the visit as coming from a SHEIN affiliate.' : null)],
  [/(^|\.)shein\./, /^ad_type$/, 'commission', (v) => (v ? `Type of affiliate (${quote(v)}).` : null)],
  [/(^|\.)shein\./, /^(requestId|behaviorId)$/, 'analytics', null],
  [/(^|\.)shein\./, /^(scene|test)$/, 'device', null],
  [/(^|\.)coupang\.com$/, /^lptag$/, 'commission', (v) => `Coupang Partners ID ${quote(v)}. This account earns a commission if you buy.`],
  [/(^|\.)coupang\.com$/, /^(traceid|wPcid|mcid|clickBeacon|itime|wTime|sig|puid)$/, 'analytics', null],
  [/(^|\.)coupang\.com$/, /^(imgsize|redirect|pageType|pageValue|spec)$/, 'setting', null],
  [/(^|\.)rakuten\.co\.jp$/, /^(scid|sc2id)$/, 'commission', 'Rakuten affiliate source code.'],
  [/(^|\.)yesstyle\.com$/, /^rco$/, 'commission', (v) => `YesStyle referral code ${quote(v)}. This account earns a reward if you buy.`],
  [/(^|\.)oliveyoung\./, /^rwardCode$/, 'commission', (v) => `Olive Young reward code ${quote(v)}. This account earns a reward if you buy.`],
  [/(^|\.)oliveyoung\./, /^guestId$/, 'analytics', 'Visitor ID created for this click.'],
  [/(^|\.)oliveyoung\./, /^is[A-Z].*$/, 'setting', 'App feature switches.'],
  [/(^|\.)dhgate\.com$/, /^invitationCode$/, 'commission', 'DHgate invitation code. Identifies who invited you and rewards them.'],
  [/(^|\.)iherb\.com$/, /^rcode$/, 'commission', (v) => `iHerb referral code ${quote(v)}. This account earns a reward if you buy.`],
  [/(^|\.)ulta\.com$/, /^(_cl|_cid)$/, 'sharer', 'Ulta creator link ID.'],
  [/(^|\.)blibli\.com$/, /^utm_medium$/, 'commission', (v) => (/^affb_/.test(v) ? 'Blibli affiliate ID. This account earns a commission if you buy.' : null)],
  [null, /^af_(dp|force_deeplink|param_forwarding|web_dp|r)$/, 'setting', 'App-opening settings from AppsFlyer.'],
  // Travel
  [/(^|\.)agoda\.com$/, /^cid$/, 'commission', (v) => `Agoda partner ID ${quote(v)}. This partner earns a commission on bookings.`],
  [/(^|\.)booking\.com$/, /^aid$/, 'commission', (v) => `Booking.com affiliate ID ${quote(v)}.`],
  [/(^|\.)booking\.com$/, /^label$/, 'commission', 'Booking.com affiliate label.'],
  [/(^|\.)(expedia\.[a-z.]+|hotels\.com)$/, /^(affcid|afflid|affdtl|clickref|app_clickref|rffrid|my_ad|ref_id)$/, 'commission', 'Expedia Group affiliate IDs. The sharer earns a commission on bookings.'],
  [/(^|\.)trip\.com$/, /^(Allianceid|AllianceID|allianceid)$/, 'commission', (v) => `Trip.com affiliate ID ${quote(v)}.`],
  [/(^|\.)trip\.com$/, /^(SID|sid|trip_sub\d*)$/, 'commission', (v) => `Trip.com affiliate label "${quote(v)}".`],
  [/(^|\.)trip\.com$/, /^linkhub_token$/, 'sharer', 'Trip.com share link token.'],
  [/(^|\.)klook\.com$/, /^aid$/, 'commission', (v) => `Klook affiliate ID ${quote(v)}.`],
  [/(^|\.)klook\.com$/, /^aff_.*$/, 'commission', 'Klook affiliate link details.'],
  [/(^|\.)klook\.com$/, /^clickId$/, 'adclick', null],
  // Affiliate networks seen on redirect links (Awin, CJ, Impact wrappers)
  [null, /^awinaffid$/, 'commission', (v) => `Awin affiliate ID ${quote(v)}. This account earns a commission if you buy.`],
  [null, /^awinmid$/, 'commission', (v) => `Awin merchant (shop) ID ${quote(v)}.`],
  [null, /^clickref\d*$/, 'commission', (v) => (v ? `Affiliate's own label for this link: "${quote(v)}".` : null)],
  [/(^|\.)(anrdoezrs\.net|jdoqocy\.com|tkqlhce\.com|dpbolvw\.net|kqzyfj\.com)$/, /^sid$/, 'commission', 'CJ publisher sub-ID: which page or post of the affiliate sent you.'],
  [/^goto\./, /^subId\d*$/, 'commission', "Affiliate's own tracking label for this click."],
  [/^goto\./, /^intsrc$/, 'campaign', null],
  [/^goto\./, /^prodsku$/, 'setting', 'Product number (already in the address).'],
  // Booking.com search details: the sharer's dates and guests, not needed to open the hotel
  [/(^|\.)booking\.com$/, /^(checkin|checkout|group_adults|group_children|no_rooms|req_adults|req_children|room\d+|age|dest_id|dest_type|type|matching_block_id|sb_price_type|sr_order|hpos|hapos|highlighted_blocks|all_sr_blocks|sr_pri_blocks|from|activeTab)$/, 'setting', "The sharer's search (dates, guests, list position)."],
  [/(^|\.)booking\.com$/, /^(sid|srpvid|srepoch|ucfs)$/, 'analytics', null],
  [/(^|\.)stylekorean\.com$/, /^tag$/, 'commission', (v) => `StyleKorean referral tag "${quote(v)}". This account earns a reward if you buy.`],
  // Generic affiliate hints on campaign tags
  [null, /^utm_medium$/, 'campaign', (v) => (/affiliat|influencer|partner/i.test(v) ? `Marks the visit as coming from ${/influencer/i.test(v) ? 'an influencer' : 'an affiliate'}.` : null)],
  [null, /^utm_term$/, 'campaign', (v) => (/^[A-Z0-9]{6,}$/.test(v) ? `Creator or campaign code ${quote(v)}.` : null)],
];

/** What one removed parameter is, in plain words. */
export function describe(p) {
  if (p.kind === 'route') {
    return {
      cat: 'context',
      detail: `It came through ${p.v}, YouTube's share address, which marks your visit as coming from a shared link.`,
      specific: true,
    };
  }
  if (p.kind === 'redirect') {
    return {
      cat: 'commission',
      detail: `This link went through ${p.v} before reaching the shop. Untrack skipped it, so your visit isn't credited to anyone.`,
      specific: true,
    };
  }
  const host = p.host || '';
  for (const [h, k, cat, detail] of SPECIAL) {
    if ((h && !h.test(host)) || !k.test(p.k)) continue;
    const d = typeof detail === 'function' ? detail(p.v || '') : detail;
    // a value-based rule that doesn't apply (returns null) falls through to the generic match
    if (typeof detail === 'function' && d == null) continue;
    // specific = written from this link's own value (an affiliate ID, an X share code)
    return { cat, detail: d || null, specific: typeof detail === 'function' && !!d };
  }
  if (p.v === '' || p.v == null) return { cat: 'setting', detail: 'Empty, carries no data.' };
  return { cat: categorize(p.k, host), detail: null };
}

/** How many of the removed params are real trackers (page settings don't count). */
export function countTrackers(params) {
  return params.reduce((n, p) => n + (describe(p).cat === 'setting' ? 0 : 1), 0);
}

// Amazon's `tag` is the affiliate ID; elsewhere `tag` is usually harmless, so only special-case Amazon.
export function categorize(key, host = '') {
  if (/^tag$/i.test(key) && /(^|\.)amazon\./i.test(host)) return 'commission';
  for (const [cat, re] of PATTERNS) if (re.test(key)) return cat;
  return 'other';
}

/** Group a link's removed params by category (most important first). */
export function groupRemoved(params) {
  const groups = new Map();
  for (const p of params) {
    const { cat, detail } = describe(p);
    if (!groups.has(cat)) groups.set(cat, []);
    groups.get(cat).push({ ...p, detail });
  }
  return ORDER.filter((c) => groups.has(c)).map((c) => ({ cat: c, ...CATEGORIES[c], params: groups.get(c) }));
}

/** Short preview for a long tracker value. */
export function previewValue(v, max = 24) {
  if (v == null || v === '') return '';
  const s = String(v);
  if (s.length <= max) return s;
  return `${s.slice(0, max - 6)}… (${s.length} characters)`;
}
