# Assets

- V01 body, interior, procedural studio reflection map, wheels, SVG illustrations and wordmark were created for this project in model.ts, drawing.ts and style.css. No stock footage or external vehicle model. Project-owned artwork, no separate redistribution license granted.
- Cairo 600 Arabic by The Cairo Project Authors, https://github.com/Gue3bara/Cairo via @fontsource/cairo, SIL OFL 1.1.
- Barlow Condensed 700 Italic by The Barlow Project Authors, https://github.com/jpt/barlow via @fontsource/barlow-condensed, SIL OFL 1.1.
- Three.js and RoundedBoxGeometry by Three.js Authors, https://github.com/mrdoob/three, MIT.
- Local license copies in public/licenses. System Arial and sans-serif are referenced only.

Round 2 added project-authored procedural materials, seat geometry, navigation illustration (fictional roads), instrument graphics and console details in cockpit.ts. card.ts composites the local rendered scene with local typography. No third-party car images, map tiles or additional fonts. All live comparisons reuse a single Three.js renderer.

Round 3 adds the V02 electric crossover. Its body surfaces, glass, roof rails, carrier, split-spoke wheels, light bars and equipment use original procedural geometry in crossover.ts, with shared project-authored studio materials. The high-seat cockpit variant and navigation graphic are drawn locally in cockpit.ts. The low-GPU silhouette in drawing.ts is original SVG. No external manufacturer data, new media or new licenses.

Round 4 adds three original procedural Canvas 2D backgrounds in backdrop.ts, with deterministic alpine terrain, pit architecture and studio lighting strips. The sunset, daylight and moonlight presets use the project's own Three.js lights and reflections. photos.ts composites the existing vehicles or the project's SVG fallback, local type and original scenery. No external imagery, map data, APIs or additional runtime dependencies.

Round 5 adds project-authored schematic route paths, layered landforms and contour lines drawn in route-art.ts. The battery chart in trip.ts uses SVG, local Three.js car renders and the existing illustrated fallback. All route names, speed assumptions and virtual charging points are fictional. No geographic data, map tiles, location permission, external service or additional package.

## الجولة السادسة

ملفات public/brand/mark.svg وinverse.svg وfavicon.svg موردة للمشروع من صاحبه، واستُخدمت مباشرة دون تغيير أو عكس في العربية. رسومات الطرازين من drawing.ts المحلي، وتفاصيل الأمتعة وأرضية الصندوق مولدة داخل cargo.css وcargo.ts دون مكتبات أو صور خارجية.

## الجولة السابعة

المسارات الهندسية الثلاثة وألوانها أصلية محلية في domain.ts. يرسمها finish.ts بخامة CanvasTexture على شبكات الألواح الحالية، ويعيد drawing.ts استخدامها كمسارات SVG للبديل الخفيف. لا صور أو علامات سيارات خارجية.

## الجولة الثامنة

يولّد weave.ts خرائط النسيج المحلية بدقة 256 × 256 عند اختيار الخامة، مع مشاركة الخريطة بين المقصورتين وإعادة استخدامها في اللقطات. المقاعد والخياطة والإضاءة في cockpit.ts والعينات في trim.css والبديل المرسوم في drawing.ts أصلية. لا تبعيات أو صور جديدة من خارج المشروع.

## الجولة التاسعة

عينات لون محلية معرّفة في domain.ts. يتولّد الضوء من خامة الشريط ومصادر إضاءة داخلية على المجسم الحالي في cockpit.ts. يستخدم العرض المقارن لقطة ثنائية مؤقتة وسياق WebGL الحالي دون صور خارجية أو خرائط خامات إضافية.
