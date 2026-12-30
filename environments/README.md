# بيئات هجر

إحدى عشرة بيئة three.js للعبة هجر. مشاهد فقط: بلا هيدر أو فوتر أو أزرار أو نصوص على الشاشة، وبلا اعتماد على `document`.

## الاستخدام
```js
import { createSite, createLighting } from './dist/hajar-environments.js'; // ملف واحد، أو من src/index.js
const site = createSite('qasr-ibrahim', { data, quality: 'mobile' }); // الاسم أو رقم الموقع 1-11
scene.add(site.group);
// كل إطار:
site.update(camera.position.x, camera.position.z, elapsedSeconds);
```
داخل React Three Fiber:
```jsx
<HajarSite id="uqair" data={data} quality="mobile" createCharacter={createCharacter} onReady={setSite} />
```
في React Native بدّل استيراد fiber داخل `src/r3f/HajarSite.jsx` إلى `@react-three/fiber/native`. لم تُختبر هناك بعد.

| # | id | الملف |
|---|---|---|
| 1 | `oasis` | واحة الأحساء |
| 2 | `qarah` | جبل القارة |
| 3 | `qasr-ibrahim` | قصر إبراهيم |
| 4 | `qaisariya` | سوق القيصرية |
| 5 | `jawatha` | مسجد جواثا |
| 6 | `ain-alharrah` | عين الحارة |
| 7 | `farms` | مزارع الأحساء |
| 8 | `asfar` | بحيرة الأصفر |
| 9 | `factory` | مصنع التمور |
| 10 | `uqair` | ميناء العقير |
| 11 | `expo` | معرض التمور |

## كل موقع يرجع
`group`، `spawn` (مكان واتجاه)، `missions` (كلها يوصل لها مشيًا)، `colliders.move(x, z, dx, dz)`، `groundHeight(x, z)` في بعض المواقع، `people`، `sounds`، `sources`، `dimensions` (المقاس ومصدره أو «تقديري»)، `dispose()`.

إضافات: مهام القطف في `oasis` فيها `stage` ومكان العذق `bunch`. `asfar` مهمة المنظار فيها `birds` وأماكنها. `factory` فيها رقم المحطة `station`. `expo.displays` أماكن مقتنيات اللاعب. `jawatha.respectZone` منطقة بلا لعب.

## مجسمات طاقم اللعبة
```js
// role: grandfather | guide | farmer | worker | nukhatha | woman ، pose: idle | explain | sit | pull | water | walk | staff
const createCharacter = (role, { pose }) => ({ group: myModel(role), update: (t) => {} }); // null = البديل
```
عرّفها خارج المكوّن. القدم عند `y = 0` والوجه نحو `+z`.

## بيانات الخريطة
```bash
npm run fetch:osm   # مرة واحدة، يحفظ data/*.json
```
الملفات الحالية فارغة (`placeholder`)، والمعالم تظهر بدونها. مع البيانات تظهر البيوت والشوارع الحقيقية حولها، ويجب إظهار `ATTRIBUTION` في مكان ما داخل اللعبة (صفحة «عن اللعبة» مثلًا) لأن رخصة OpenStreetMap تشترطه.
`ain-alharrah` بلا إحداثيات مؤكدة: الأداة تبحث بالاسم وتعرض النتائج، ثم اكتبها في الملف. المصنع والمعرض داخليان بلا بيانات.

## أصوات
`sounds` فيها المكان والمدى فقط. الملفات يضيفها الفريق برخصة مكتوبة. الأذان تسجيل حقيقي مرخص فقط.
