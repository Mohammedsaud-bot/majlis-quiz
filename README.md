# مسابقة المجلس — تطبيق أندرويد

## الطريقة الأسهل (بدون كمبيوتر): GitHub
1. أنشئ مستودعاً جديداً في github.com وارفع محتويات هذا المجلد كما هي (مع مجلد .github).
2. افتح تبويب Actions — سيبدأ البناء تلقائياً (أو اضغط Run workflow).
3. بعد 3–5 دقائق افتح آخر تشغيل وحمّل الملف MajlisQuiz-apk، فيه ملف APK جاهز للتثبيت.

## بـ Android Studio
افتح المجلد في Android Studio ثم: Build > Build APK(s).

الأسئلة والتصميم كلها في app/src/main/assets/index.html — عدّلها وأعد البناء.

## مفتاح التوقيع
- الملف `keystore/majlis.p12` هو مفتاح التوقيع الثابت للتطبيق، ومحمي بكلمة سر.
- كلمة السر محفوظة في GitHub كسرّ باسم `KEYSTORE_PASSWORD` (Settings ← Secrets and variables ← Actions).
- بدون كلمة السر لا يمكن استخدام المفتاح. احتفظ بنسخة منها في مكان آمن، ولا تنشرها.
