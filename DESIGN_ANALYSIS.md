# Shahnati (شحنتي) Landing Page — Design Analysis (`ok.pdf`)

## 1. Design Tokens

### Colors
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--shn-navy-primary` | `#0F2D52` | Primary buttons, headings, active icons, badges |
| `--shn-navy-hover` | `#0A213D` | Hover state for primary buttons |
| `--shn-dark-bg` | `#091E36` | AI Section card background & Footer background |
| `--shn-dark-surface` | `#112A46` | AI answer box & secondary dark elements |
| `--shn-dark-border` | `#1E3A5F` | Borders inside dark AI card & footer divider |
| `--shn-green-accent` | `#10B981` | Stars, "الأوفر" badge, step `01` accent, checkmarks |
| `--shn-green-soft` | `#ECFDF5` | Hero top badge background, "الأوفر" pill background |
| `--shn-orange-soft` | `#FFF7ED` | Aramex "الأوفر" highlighted carrier card background |
| `--shn-orange-border` | `#FDBA74` | Aramex highlighted carrier card border |
| `--shn-bg-page` | `#F8FAFC` | Main light page / section canvas background |
| `--shn-bg-white` | `#FFFFFF` | Cards, Navbar, FAQ items, Mockup containers |
| `--shn-bg-subtle` | `#F1F5F9` | Subtle pills, avatar circles, secondary inputs |
| `--shn-ink-primary` | `#0F172A` | Main headings & primary body text |
| `--shn-ink-secondary` | `#475569` | Subtitles, descriptions, nav links |
| `--shn-ink-muted` | `#64748B` | Captions, job titles, footer muted text |
| `--shn-border-light` | `#E2E8F0` | Card borders, dividers, outline button borders |

### Typography
- **Primary Arabic Font**: `IBM Plex Sans Arabic` (High confidence — matches geometric-humanist proportions, clean terminals, and existing `layout.tsx` setup).
- **Latin / Numeric Font**: `Inter` / `IBM Plex Sans Arabic` with `tabular-nums` for prices and metrics.
- **Weights**: `400` (Regular), `500` (Medium), `600` (SemiBold), `700` (Bold).
- **Scale**:
  - Hero H1: `44px`–`48px` (`font-bold`, `leading-[1.2]`)
  - Section H2: `32px`–`36px` (`font-bold`, `leading-[1.25]`)
  - Card H3: `18px`–`20px` (`font-bold`)
  - Body / Subtitle: `16px`–`18px` (`leading-relaxed`)
  - Small / Caption: `12px`–`14px`

### Layout & Spacing
- **Direction**: Full `RTL` (`dir="rtl"`), with `dir="ltr"` for phone numbers (`+966 50 000 0000`), emails (`support@shahnati.sa`), and carrier codes where appropriate.
- **Container Max Width**: `1200px` (`max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8`).
- **Border Radius**:
  - Buttons / Inputs: `8px` (`rounded-lg`)
  - Cards: `12px`–`16px` (`rounded-xl` / `rounded-2xl`)
  - Large Dark AI Card: `20px` (`rounded-[20px]`)
  - Pills / Badges: `9999px` (`rounded-full`)
- **Shadows**:
  - Cards: `0 4px 20px -2px rgba(15, 23, 42, 0.05)`
  - Floating Mockup Overlays: `0 20px 40px -10px rgba(15, 23, 42, 0.12)`

---

## 2. Section-by-Section Breakdown (8 Pages)

### Page 1: Navbar + Hero + Integration Bar
- **Navbar**: Sticky white bar (`h-20`), right-aligned Shahnati logo (cube/box icon + `شحنتي` / `SHAHNATI`), center nav links (`الرئيسية`, `الحلول`, `حاسبة الأسعار`, `قصتنا`, `تتبع شحنتك`, `المدونة`), left-aligned actions (`ابدأ الآن مجاناً` navy button + `تسجيل الدخول` text link).
- **Hero (2-column)**:
  - Right column (RTL): Green-tinted pill badge (`المنصة المتكاملة للشحن في المملكة`), H1 (`إدارة الشحن أصبحت أسرع وأسهل في مكان واحد`), subtitle (`اربط متجرك الإلكتروني بأكثر من ٢٠ شركة شحن، تابع الطلبات، وأدر عمليات الشحن بسهولة من لوحة تحكم واحدة وبلا تعقيد.`), 2 CTAs (`ابدأ الآن مجاناً <` navy, `احجز عرض توضيحي` outline), official accreditation row (`معتمد من: المركز السعودي للأعمال / وزارة التجارة / style`).
  - Left column (RTL): Dashboard mockup (`لوحة التحكم - شحنتي`) showing sidebar, route `الرياض -> جدة`, carrier cards (`أرامكس - ١٨ ر.س` highlighted with `الأوفر`, `سمسا - ٢١ ر.س`, `DHL/SPL`), and floating `Waybill & Orders` card with barcode `10-BAR0000E` and `جاهز للتسليم`.
- **Integration Bar**: `متوافق مع أبرز منصات التجارة وشركات الشحن في المملكة` + logos (`Salla`, `zid`, `shopify`, `DHL`, `smsa`, `SPL`).

### Page 2: Best Shipping Companies Section
- **2-column layout** on light `#F8FAFC` background:
  - Right column: Soft blue/gray pill (`ابدأ مجاناً بدون التزامات`), H2 (`أفضل شركات الشحن في مكان واحد`), subtitle (`شحنتي توفر لك بوابة شحن متكاملة تربطك بأفضل شركات التوصيل بأسعار تنافسية وإدارة سهلة لجميع شحناتك من مكان واحد.`), CTAs (`جرّب المنصة الآن <` navy, `تحدث مع فريقنا` outline), accreditation row (`معتمد من: المركز السعودي للأعمال / وزارة التجارة / style`).
  - Left column: Dashboard mockup (`نظام إدارة الشحنات`) with `تكامل المتاجر` popover (`سلة Salla`, `زد Zid`, `شوبيفاي`), `مقارنة الأسعار الفورية` cards, and floating `الرياض -> جدة` map card + `رصيد الدفع عند الاستلام COD` (`148,500 ر.س`).
- **Bottom Integration Bar**: Same partner logos bar.

### Page 3: How It Works (`آلية العمل في شحنتي؟`)
- Centered H2: `آلية العمل في شحنتي؟`
- Centered subtitle: `أربع خطوات بسيطة لتحويل شحن متجرك إلى عملية مؤتمتة بالكامل`
- 4-column grid (RTL right-to-left):
  1. `01` (green) — **إشحن**: `إصدار فوري لبوليصات الشحن بأفضل سعر بالريال السعودي`
  2. `02` (navy) — **أدر**: `إدارة الطلبات والمستودعات والمخزون والمرتجعات من مكان واحد`
  3. `03` (navy) — **تتبع**: `تتبع لحظي لحالة كل شحنة وإشعارات تلقائية للعملاء`
  4. `04` (navy) — **حلل**: `تقارير مالية شاملة وتسويات الدفع عند الاستلام COD`
- Bottom CTAs: `ابدأ تجربة مجانية <` (navy) + `احجز عرض توضيحي` (outline).

### Page 4: Partners Bar + Smart Features (`مزايا شحنتي الذكية`)
- **Top Partners Bar**: Pill-bordered container with `شركاؤنا` on the right and partner logos (`سلة`, `زد`, `shopify`, `أرامكس`, `smsa`, `سمسا`, `SPL`, `سبل`, `أجييكس`).
- **Smart Features**: Centered H2 (`مزايا شحنتي الذكية`) + subtitle (`كل ما تحتاجه لإدارة عمليات الشحن بكفاءة من لوحة تحكم واحدة`).
- **2x2 Bento Grid** of interactive-looking dashboard cards:
  1. **أتمتة قواعد الشحن**: Toggle switches, rule flow `طلب جديد <- الرياض <- اختيار أرخص ناقل تلقائياً`.
  2. **حاسبة الأسعار الفورية**: Route selectors (`الرياض` / `جدة`), `إصدار البوليصة` button, carrier rate cards (`أرامكس - ١٨ ر.س` الأوفر, `سمسا - ٢١ ر.س`, `سبل - ٢٢ ر.س`).
  3. **تسويات الدفع عند الاستلام COD**: `148,500 ر.س`, bar chart, `تسويات يومية فورية` pill.
  4. **المستودعات والمخزون والمرتجعات**: Inventory status bars, `تحديث المخزون` checkmarks, `المكون` / `المرتجعات` / `الرد` progress indicators.
- Bottom CTAs: `فعّل حسابك خلال دقائق <` (navy) + `تواصل مع خبرائنا` (outline).

### Page 5: Testimonials (`آراء العملاء`)
- Centered H2 (`آراء العملاء`) + short navy underline + subtitle (`شركاء النجاح يشاركون تجربتهم مع منصة شحنتي`).
- 4-column grid of testimonial cards, each with 5 green stars (`#10B981`), quote icon (`“`), quote text, bottom divider, circular initial avatar, name, and role:
  1. **متجر رونق** (`م ر`) — `مشرف تجارة إلكترونية`
  2. **متجر المدار** (`م م`) — `مدير الأونلاين`
  3. **متجر النخبة** (`م ن`) — `مدير العمليات`
  4. **دار الأصالة** (`د أ`) — `المدير التنفيذي`
- Bottom horizontal scrollbar indicator.

### Page 6: Ask AI (`اسأل الذكاء الاصطناعي`)
- Large dark navy card (`#091E36`, `rounded-[20px]`):
  - H2: `اسأل الذكاء الاصطناعي:` / `ليه تختار بوابة شحن شحنتي؟`
  - Subtitle: `أحياناً لازم تاخذ رأي الذكاء الاصطناعي`
  - 3 interactive toggle buttons: `اسأل ChatGPT` (active white), `اسأل Gemini`, `اسأل Claude`.
  - Answer box (`#112A46` with `#1E3A5F` border) + `إجابة الذكاء الاصطناعي` badge + dynamic answer text per selected AI.
- Caption below card: `جرّب بنفسك وقارن بين الخيارات بلحظة واحدة`.

### Page 7: FAQ + CTA
- **FAQ**: Centered H2 (`الأسئلة الشائعة`), 4 accordion items (first open by default with `−`, others closed with `+`):
  1. `كيف يعمل نظام شحنتي؟` -> `يوفر نظام شحنتي بوابة متكاملة للشحن والتوصيل مع أفضل شركات الشحن المحلية والعالمية في لوحة واحدة`
  2. `كيف يمكنني تتبع طلباتي؟`
  3. `هل تدعم المنصة الدفع عند الاستلام وإدارة المستودعات؟`
  4. `كيف يتم حساب تكلفة الشحن بالريال السعودي؟`
- **CTA**: Centered H2 (`جاهز لتجربة أسرع وأسهل حلول الشحن في المملكة؟`) + 2 buttons (`انطلق اليوم <` navy, `اكتشف حلول الشحن` outline).

### Page 8: Official Accreditations + Footer + WhatsApp
- **Accreditations**: Centered title (`الاعتمادات والتراخيص الرسمية`) + horizontal row of official logos (`المركز السعودي للأعمال`, `المتولارية السعودية Logistics Regulators`, `سبل SPL البريد السعودي`, `وزارة التجارة وزارة السعودية`, `وزارة التجارة والاستثمار`, `معروف Maroof`).
- **Footer**: Dark navy (`#091E36`), 4 columns:
  1. Brand (`شحنتي SHAHNATI`, description, social icons)
  2. `تواصل معنا` (`+966 50 000 0000`, `support@shahnati.sa`, `المحادثة المباشرة`)
  3. `الربط التقني` (`شركات الشحن`, `منصات التجارة الإلكترونية`, `المطورون وواجهات API البرمجية`, `كن شريكاً معنا`)
  4. `صفحات` (`الرئيسية`, `حاسبة الأسعار`, `باقات الأسعار`, `سياسة الخصوصية`, `شروط وأحكام`)
- **Bottom Bar**: Divider + `جميع الحقوق محفوظة © 2026 منصة شحنتي` + floating/bottom-left `أيقونة واتساب للدعم` pill.
