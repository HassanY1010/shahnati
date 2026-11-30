# تقرير جاهزية بيئة الهندسة العكسية (Reverse Engineering Environment Readiness Report)

**تاريخ الفحص:** 2026-11-30  
**نطاق الفحص:** التحقق العملي من البيئة والأدوات المتاحة على نظام Windows، واختبار تحليل ملف EXE قانوني غير محمي (`C:\Windows\System32\whoami.exe`) دون تثبيت أي برامج أو تعديل إعدادات النظام.

---

## 1. ملخص تنفيذي (ما نجح وما فشل)

| البند | الحالة | التفاصيل |
| :--- | :--- | :--- |
| **نظام التشغيل وPowerShell** | **نجح** | Windows NT 10.0.22631.0 / PowerShell 5.1.22621.6133 |
| **Java (JDK/JRE)** | **نجح** | OpenJDK Temurin 17.0.15+6 (64-Bit) متاح في `PATH` |
| **Python** | **نجح جزئيًا** | غير مضاف إلى `PATH`، لكنه مثبت في `C:\Users\HP\AppData\Local\Programs\Python\` (إصدارات 3.10، 3.11، 3.13، 3.14) |
| **Ghidra & Ghidra Headless** | **فشل (غير مثبت)** | غير موجود في `PATH` ولا في المسارات الشائعة (`C:\ghidra*`، Downloads، Desktop) |
| **أدوات RE/PE (7-Zip, DIE, PE-bear, x64dbg, dumpbin, strings, sigcheck, ilspycmd)** | **فشل (غير متاحة)** | غير موجودة في `PATH` ولا في المسارات الشائعة المفحوصة |
| **تحليل PE واستخراج Strings (اختبار عملي)** | **نجح** | تم فحص `C:\Windows\System32\whoami.exe` عبر PowerShell واستخراج ترويسة PE وأسماء الـ DLLs |
| **اختبار Decompilation واستخراج الدوال** | **فشل (محجوب)** | يتطلب تثبيت Ghidra (أو أداة Decompiler أخرى) غير المتوفرة حاليًا |

---

## 2. الأدلة الفعلية ونتائج الفحص

### أ. فحص النظام والبيئات الأساسية
الأمر المنفذ:
```powershell
$PSVersionTable.PSVersion; [System.Environment]::OSVersion.VersionString; python --version 2>&1; py --version 2>&1; java -version 2>&1
```
النتائج الفعلية:
- **PowerShell:** `5.1.22621.6133`
- **Windows:** `Microsoft Windows NT 10.0.22631.0`
- **Python في `PATH`:** غير معرف (`CommandNotFoundException` لكل من `python` و`py`).
- **Python في المسارات المحلية:** تم العثور عليه في:
  - `C:\Users\HP\AppData\Local\Programs\Python\Python310\python.exe`
  - `C:\Users\HP\AppData\Local\Programs\Python\Python311\python.exe`
  - `C:\Users\HP\AppData\Local\Programs\Python\Python313\python.exe`
  - `C:\Users\HP\AppData\Local\Programs\Python\Python313-32\python.exe`
  - `C:\Users\HP\AppData\Local\Programs\Python\Python314-32\python.exe`
- **Java:** `openjdk version "17.0.15" 2025-04-15` (OpenJDK Runtime Environment Temurin-17.0.15+6, 64-Bit Server VM).

### ب. فحص أدوات الهندسة العكسية وفك الضغط
الأمر المنفذ:
```powershell
$tools = @("ghidra", "analyzeHeadless.bat", "7z", "7za", "die", "diec", "PE-bear", "dumpbin", "strings", "sigcheck", "ilspycmd", "x64dbg"); foreach ($t in $tools) { ... }
```
النتيجة الفعلية:
- جميع الأدوات المذكورة أعادت `NOT IN PATH`.
- كما تم فحص المسارات الشائعة (`Program Files\7-Zip\7z.exe`، `C:\ghidra*`، `Downloads\ghidra*`، `Desktop\ghidra*`، `C:\tools\*`) ولم يُعثر على أي منها.

### ج. اختبار عملي: تحليل ملف `C:\Windows\System32\whoami.exe`
تمت قراءة الملف بشكل ساكن (Read-Only) عبر PowerShell:
- **الحجم:** `94208 bytes`
- **توقيع PE:** `PE`
- **المعمارية (Machine):** `0x8664` (x64)
- **عدد المقاطع (Sections):** `6`
- **OptionalHeader Magic:** `0x020B` (PE32+)
- **عينة من الـ DLLs المستخرجة (Strings):**
  `ADVAPI32.dll`, `AUTHZ.dll`, `KERNEL32.dll`, `msvcrt.dll`, `netutils.dll`, `ntdll.dll`, `SHLWAPI.dll`, `SspiCli.dll`, `USER32.dll`, `VERSION.dll`, `wkscli.dll`, `WS2_32.dll`

---

## 3. ما يحتاج إلى تدخل يدوي أو تثبيت قبل بدء المشروع الحقيقي
1. **تثبيت Ghidra:** (Java 17 مثبتة بالفعل وجاهزة لتشغيله) لتفعيل التحليل الآلي (`analyzeHeadless.bat`) والـ Decompilation.
2. **تثبيت 7-Zip:** لفك حزم الـ Setup والمثبتات عبر سطر الأوامر.
3. **إضافة Python إلى `PATH`** (أو استخدام المسار الكامل `C:\Users\HP\AppData\Local\Programs\Python\Python311\python.exe`) وتثبيت مكتبات مثل `pefile` و`capstone` عند الحاجة.
4. **أدوات التدخل البشري (GUI):** تثبيت `x64dbg` و`Detect It Easy` / `PE-bear` لاستخدامها من قبلك عند الحاجة إلى التنقيح الحي أو فحص الحمايات.
