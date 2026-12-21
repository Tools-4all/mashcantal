/**
 * tracking.js – קוד מדידה משותף לכל עמודי האתר
 * ------------------------------------------------
 * קובץ אחד שמותקן בראש (<head>) של כל עמוד, ומטפל ב:
 *  1. Google Analytics 4 (G-B3DCERWSRY)
 *  2. Meta Pixel (1163759366245660)
 *  3. הודעת העוגיות בתחתית המסך ("הבנתי" / "לא, תודה")
 *  4. אירוע ליד: window.finantzaTrackLead("שם העמוד")
 *
 * איך זה עובד עם ההסכמה:
 *  - לפני שהגולש בחר: GA4 והפיקסל של מטא לא נטענים בכלל. אין בקשות ל-Google Analytics ול-Meta.
 *  - "הבנתי": GA4 והפיקסל של מטא נטענים.
 *  - "לא, תודה": שניהם לא נטענים. אם נטענו כבר בעמוד – הם מכובים, והעוגיות שלהם נמחקות.
 *  - הבחירה נשמרת בדפדפן של הגולש לשנה. לשינוי: הקישור "הגדרות עוגיות" בפוטר (window.finantzaCookieSettings())
 *
 * כדי להחליף מזהה – משנים רק את שתי השורות הבאות.
 */
(function () {
    var GA4_ID = "G-B3DCERWSRY";
    var META_PIXEL_ID = "1163759366245660";
    // הפיקסל של מטא פעיל מאז אישור עורך הדין (21.12.2026). גם כשהוא פעיל, הוא נטען רק אחרי "הבנתי".
    var META_PIXEL_ENABLED = true;
    // "_v2": עד 21.12.2026 ההודעה אמרה רק "למדידה". מי שבחר לפני כן נשאל שוב, כדי שהפיקסל ייטען רק למי שהסכים גם לפרסום.
    var CONSENT_KEY = "finantza_consent_v2";
    var CONSENT_DAYS = 365;

    // כתובות יחסיות לקובץ הזה, כדי שיעבדו גם מעמודים בתוך תיקיות (למשל articles/)
    var scriptSrc = (document.currentScript && document.currentScript.src) || location.href;
    var PRIVACY_URL = new URL("privacy.html", scriptSrc).href;

    // ===== קריאת ההסכמה השמורה =====
    function readConsent() {
        try {
            var saved = JSON.parse(localStorage.getItem(CONSENT_KEY) || "null");
            if (!saved || !saved.value) return null;
            if (Date.now() - saved.time > CONSENT_DAYS * 864e5) return null; // פג תוקף – שואלים שוב
            return saved.value; // "granted" או "denied"
        } catch (e) { return null; }
    }

    function saveConsent(value) {
        try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ value: value, time: Date.now() })); } catch (e) {}
    }

    var consent = readConsent();

    var granted = consent === "granted";

    // ===== Google Analytics 4 – נטען רק אחרי הסכמה =====
    // לפני "הבנתי" (או אחרי "לא, תודה") לא מוגדרים gtag ו-dataLayer, ולא נשלחת שום בקשה ל-Google.
    var gaLoaded = false;
    function loadGA() {
        if (gaLoaded) return;
        gaLoaded = true;
        window["ga-disable-" + GA4_ID] = false;
        window.dataLayer = window.dataLayer || [];
        window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
        gtag("consent", "default", {
            analytics_storage: "granted",
            ad_storage: "granted",
            ad_user_data: "granted",
            ad_personalization: "granted"
        });
        gtag("js", new Date());
        gtag("config", GA4_ID);

        var ga = document.createElement("script");
        ga.async = true;
        ga.src = "https://www.googletagmanager.com/gtag/js?id=" + GA4_ID;
        document.head.appendChild(ga);
    }

    if (granted) loadGA();

    // ===== Meta Pixel – נטען רק אחרי הסכמה =====
    var pixelLoaded = false;
    function loadMetaPixel() {
        if (pixelLoaded || !META_PIXEL_ENABLED) return;
        pixelLoaded = true;
        /* קוד הבסיס הרשמי של Meta Pixel */
        !function (f, b, e, v, n, t, s) {
            if (f.fbq) return; n = f.fbq = function () {
                n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
            };
            if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0";
            n.queue = []; t = b.createElement(e); t.async = !0;
            t.src = v; s = b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t, s);
        }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
        // בלי אירועים אוטומטיים של מטא (למשל לחיצות על כפתורים ותוכן הכפתורים) – נשלחים רק PageView ו-Lead
        fbq("set", "autoConfig", false, META_PIXEL_ID);
        fbq("init", META_PIXEL_ID);
        fbq("track", "PageView");
    }

    if (granted) loadMetaPixel();

    function grant() {
        saveConsent("granted");
        if (gaLoaded) {
            // GA נטען כבר בעמוד הזה וכובה (הגולש ביטל ואז אישר שוב) – מפעילים אותו מחדש
            window["ga-disable-" + GA4_ID] = false;
            gtag("consent", "update", {
                analytics_storage: "granted",
                ad_storage: "granted",
                ad_user_data: "granted",
                ad_personalization: "granted"
            });
        } else {
            loadGA();
        }
        loadMetaPixel();
    }

    function deny() {
        saveConsent("denied");
        // אם GA כבר נטען בעמוד הזה (הגולש שינה את דעתו) – מכבים אותו מיד. בעמוד הבא הוא לא ייטען בכלל.
        if (gaLoaded) {
            window["ga-disable-" + GA4_ID] = true;
            gtag("consent", "update", {
                analytics_storage: "denied",
                ad_storage: "denied",
                ad_user_data: "denied",
                ad_personalization: "denied"
            });
        }
        // אם הפיקסל כבר נטען בעמוד הזה (הגולש שינה את דעתו) – מפסיקים לשלוח אליו
        if (typeof window.fbq === "function") window.fbq("consent", "revoke");
        deleteTrackingCookies();
    }

    // ===== מחיקת העוגיות של Google Analytics ושל Meta (כשהגולש מבטל את ההסכמה) =====
    // _ga, _ga_XXXX, _gid, _gat – של Google Analytics. _fbp, _fbc – של Meta Pixel.
    function deleteTrackingCookies() {
        var names = document.cookie.split(";").map(function (c) { return c.split("=")[0].trim(); })
            .filter(function (n) { return /^(_ga|_ga_.+|_gid|_gat.*|_fbp|_fbc)$/.test(n); });
        // העוגיות נשמרות על הדומיין הראשי (למשל .finantza.co.il), ולכן מוחקים בכל רמות הדומיין
        var parts = location.hostname.split(".");
        var domains = [""];
        for (var i = 0; i < parts.length - 1; i++) domains.push("; domain=." + parts.slice(i).join("."));
        names.forEach(function (n) {
            domains.forEach(function (d) {
                document.cookie = n + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + d;
            });
        });
    }

    // ===== אירוע ליד – נקרא מעמודי התודה ומהטפסים =====
    window.finantzaTrackLead = function (source) {
        try {
            if (gaLoaded) gtag("event", "generate_lead", { lead_source: source || "" });
            if (typeof window.fbq === "function") window.fbq("track", "Lead", { content_name: source || "" });
        } catch (e) { /* מעקב לא אמור לשבור את העמוד */ }
    };

    // ===== הודעת העוגיות =====
    var CSS =
        "#cookie-banner{position:fixed;inset-inline:12px;bottom:12px;z-index:1000;max-width:760px;margin-inline:auto;" +
        "background:#0f172a;color:#fff;border-radius:16px;padding:16px 18px;box-shadow:0 12px 40px rgba(0,0,0,.35);" +
        "display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;font-family:Heebo,system-ui,sans-serif;" +
        "font-size:15px;line-height:1.5;direction:rtl;text-align:right}" +
        "#cookie-banner p{flex:1 1 300px;margin:0;color:#fff}" +
        "#cookie-banner a{color:#bfdbfe;text-decoration:underline}" +
        "#cookie-banner .cb-btns{display:flex;gap:8px;flex:0 0 auto}" +
        "#cookie-banner button{font:inherit;font-weight:700;border-radius:999px;padding:9px 20px;cursor:pointer;border:1.5px solid #fff}" +
        "#cookie-banner .cb-ok{background:#fff;color:#0f172a}" +
        "#cookie-banner .cb-no{background:transparent;color:#fff}" +
        "#cookie-banner button:focus-visible,#cookie-banner a:focus-visible{outline:3px solid #93c5fd;outline-offset:2px}" +
        "@media(max-width:520px){#cookie-banner .cb-btns{width:100%}#cookie-banner button{flex:1}}";

    function showBanner() {
        if (document.getElementById("cookie-banner")) return;

        if (!document.getElementById("cookie-banner-style")) {
            var style = document.createElement("style");
            style.id = "cookie-banner-style";
            style.textContent = CSS;
            document.head.appendChild(style);
        }

        var box = document.createElement("div");
        box.id = "cookie-banner";
        box.setAttribute("role", "region");
        box.setAttribute("aria-label", "הודעה על עוגיות");
        box.innerHTML =
            '<p>האתר משתמש בעוגיות ' + (META_PIXEL_ENABLED ? "למדידה ולפרסום" : "למדידה") + '. פרטים ב<a href="' + PRIVACY_URL + '">מדיניות הפרטיות</a>.</p>' +
            '<div class="cb-btns">' +
            '<button type="button" class="cb-ok">הבנתי</button>' +
            '<button type="button" class="cb-no">לא, תודה</button>' +
            "</div>";

        box.querySelector(".cb-ok").addEventListener("click", function () { grant(); box.remove(); });
        box.querySelector(".cb-no").addEventListener("click", function () { deny(); box.remove(); });
        document.body.appendChild(box);
    }

    // מאפשר לגולש לשנות את הבחירה (למשל מכפתור בעמוד מדיניות הפרטיות)
    window.finantzaCookieSettings = function () {
        var old = document.getElementById("cookie-banner");
        if (old) old.remove();
        showBanner();
        var first = document.querySelector("#cookie-banner button");
        if (first) first.focus();
    };

    // קישור "הגדרות עוגיות" בפוטר של כל העמודים (href="#cookie-settings") פותח מחדש את הבחירה
    document.addEventListener("click", function (e) {
        var link = e.target.closest && e.target.closest('a[href="#cookie-settings"]');
        if (!link) return;
        e.preventDefault();
        window.finantzaCookieSettings();
    });

    if (!consent) {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", showBanner);
        else showBanner();
    }
})();
