# حامد الخطيب — شعرٌ على المقاس

الموقع: <https://hamedalkhateeb.github.io/poetry-services/>

موقع تعريفي عربي (RTL) لخدمات الكتابة الشعرية للمناسبات، مبني كصفحة ثابتة واحدة بلا أي أدوات بناء أو اعتماديات.

## المحتويات

- صفحة واحدة: `index.html`
- التنسيقات: `assets/css/styles.css`
- التفاعلات: `assets/js/app.js`
- الصور: `assets/img/`
- ملف `.nojekyll` لنشر GitHub Pages مباشرة من جذر المستودع

## المزايا

- تصميم ورقي/حروفي مستوحى من هوية الشاعر، مع ختم ثابت دوّار لخصم ٢٠٪.
- حاسبة سعر تفاعلية: الخدمة + حجم القصيدة (٥ / ١٠ / ١٥ / ٢٠+ بيتًا) + تسليم عادي أو مستعجل (٤٨ ساعة).
- نموذج طلب بلا خادم: يجمع التفاصيل ويولّد نص الطلب، ثم يرسله العميل عبر واتساب أو الإيميل أو رسالة خاصة في خطوة واحدة.
- الوضع الليلي، قائمة جوال، أسئلة شائعة، وحركات ظهور عند التمرير.
- بيانات منظمة (Schema.org) للشخص والخدمات، ووسوم Open Graph.

## التشغيل محليًا

```bash
python -m http.server 4321
```

ثم افتح `http://127.0.0.1:4321/`.

## تعديل الأسعار

الأسعار الأساسية لخمسة أبيات موجودة في:

1. بطاقات الخدمات في `index.html` (`data-base` ونص السعر).
2. خيارات `#calc-service` في `index.html` (`data-base`).
3. بيانات Schema.org أعلى الصفحة.

إضافات الحجم موجودة في `assets/js/app.js`:

```js
const sizeAddons = { "5": 0, "10": 100, "15": 180, "20": 260 };
```

معامل التسليم المستعجل (٣٠٪) في الدالة `priceFor`، والسعر قبل الخصم يُحسب تلقائيًا بقسمة السعر على `0.8`.

## وجهة الطلبات

الطلبات تصل عبر واتساب أو البريد، وتُعدَّل وجهتها من ثابتين في `assets/js/app.js`:

```js
const ORDER_EMAIL = "hsmefh@gmail.com";
const ORDER_WHATSAPP = "201005140086"; // بصيغة دولية بلا +
```

اسم المستخدم في واتساب يظهر أيضًا في أيقونة التواصل داخل بطاقة الطلب في `index.html`.

## النشر على GitHub Pages

```bash
git init
git branch -M main
git add .
git commit -m "Initial poetry services site"
gh repo create poetry-services --public --source=. --remote=origin --push
gh api repos/{owner}/poetry-services/pages -f source.branch=main -f source.path=/
```

أو من إعدادات المستودع: **Settings → Pages → Deploy from a branch → main / (root)**.
