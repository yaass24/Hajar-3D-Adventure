# بيئات هجر

مشاهد ثلاثية الأبعاد لمواقع لعبة هجر، مكتوبة كدوال three.js بلا أي اعتماد على صفحة HTML أو `document`.

**الجاهز الآن:** قصر إبراهيم الأثري (الموقع 3). بقية المواقع مسجلة في `src/sites/index.js` بحالة `planned`.

## التشغيل
```bash
npm run fetch:osm -- qasr-ibrahim   # مرة واحدة: يحفظ data/qasr-ibrahim.json
npm test                            # بعد تثبيت three
```
ملف البيانات الحالي **فارغ** (`placeholder: true`). القصر يظهر بدونه، لكن البيوت والشوارع حوله لا تظهر إلا بعد التحميل. اللعبة لا تتصل بالخادم وقت اللعب.

## داخل React Three Fiber
```jsx
import { HajarSite } from './hajar-environments/src/r3f/HajarSite.jsx';
import data from './hajar-environments/data/qasr-ibrahim.json';

<Canvas shadows camera={{ near: 0.15, far: 1500 }}>
  <HajarSite id="qasr-ibrahim" data={data} quality="mobile" onReady={setSite} />
</Canvas>
```
في React Native بدّل استيراد fiber داخل `HajarSite.jsx` إلى `@react-three/fiber/native`. لم نختبرها هناك بعد.

| من `site` | الاستخدام |
|---|---|
| `spawn` | مكان البداية `position` واتجاه النظر `lookAt` |
| `missions` | سبع نقاط لمهمة «اتبع المرشد»، وكلها يوصل لها مشيًا |
| `colliders.move(x, z, dx, dz)` | حركة مع منع اختراق الجدران |
| `people` | الشخصيات وأماكنها |
| `sounds` | أماكن الأصوات ومداها. الملفات يضيفها الفريق |
| `sources`، `dimensions` | المصادر، وكل مقاس ومصدره أو «تقديري» |
| `dispose()` | يفرّغ الذاكرة (الغلاف يناديها تلقائيًا) |

## استخدام مجسمات طاقم هجر
الشخصيات هنا بديل بألوان شاشة الطاقم. لتركيب مجسماتكم مرّر دالة ثابتة (معرّفة خارج المكوّن):
```js
// role: grandfather | guide | farmer | worker | nukhatha | woman
// pose: idle | explain | sit | pull | water | walk
const createCharacter = (role, { pose }) => ({ group: myModel(role), update: (t) => {} });
```
القدم عند `y = 0`، والوجه باتجاه `+z`، والارتفاع نحو 1.7. إذا رجعت `null` يظهر البديل. نخول وسعود وسارة يضيفهم كود اللعبة لأنهم مرافقون ولاعبون.

## قواعد
- يظهر `ATTRIBUTION` («© OpenStreetMap contributors») على الشاشة.
- لا مهام ولا نقاط داخل مسجد القبة. نقطته في الساحة أمامه (`quiet: true`).
- الأذان تسجيل حقيقي مرخص فقط، ولا يُولَّد بالكود.
- المجسمات والتكستشر كلها بالكود. الصور في `SOURCES` مراجع بصرية ولم تُنسخ.
- خط المعاينة Changa برخصة SIL OFL 1.1.

## تقديري ويحتاج مراجعة من أهل المكان
ارتفاع السور والأبراج والبوابة، سماكة الجدران، بُعد المسجد عن السور، موضع مستودع الذخيرة وحوض الوضوء والإسطبلات، زخرفة البوابة الثانية، توزيع نقش الأبواب، ونخيل الساحة. أدوات القهوة والجرار والسلال أشكال عامة. المصطبة أوطى من الواقع حتى يمر اللاعب بلا درج.
