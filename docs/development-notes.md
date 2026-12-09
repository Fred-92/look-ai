# LOOK aɪ

Run `node build.mjs`, `node check.mjs`, `node check-studio.mjs`, `node check-recommend.mjs`, `node check-personal.mjs`, `node check-import.mjs`, `node check-weather.mjs`, `node check-style-scope.mjs`, then `node serve.mjs` (http://127.0.0.1:8765).

## Korean catalogue

`node scripts/refresh-catalog.mjs` fetches public official storefront HTML/JSON-LD from mahagrid, Mmlg, Akiii Classic, MIXXO, HOTPING, COMMON UNIQUE, LOOKPLE, CHAAKAN and Romantic Move. MIXXO uses its public embedded product data and public option endpoint. These are structured-data adapters, not an official partnership or authenticated merchant API. The Worker serves `/api/catalog`, refreshing up to 40 pages; failed/unrefreshed entries retain their individual timestamp and cached status. 404/410 responses retire products and exclude them from recommendations; transient failures retain dated cached information. Prices are native KRW selling prices, including automatic discounts but excluding conditional coupons and delivery. Stock and known sizes come from published offers; unknown shoe sizes require merchant confirmation. Colour groups are isolated. Checkout remains with the merchant.

The separately labelled 규칙 조합 button uses local rules. Both AI에게 코디 추천받기 and 다른 AI 조합 calls the Responses API with authoritative products, budget, stock, sizes, weather, occasion, mood, pins and recent combinations; invalid or over-budget results are rejected. Browser IndexedDB preserves personal uploads, models and saved looks. Overseas catalogue records are excluded from current recommendations.

## Try-on

Three.js code, controls and dependency are removed. Baseline photos appear only in model selection.

`assets/prepared-looks.json` ties two current prepared AI illustrations and an archived illustration to exact product IDs and their respective models. A changed item/model clears the image. Examples respect availability, filters and budget without raising the budget silently. Details and physical fit can differ. Editorial cover photos are labelled as prepared examples and never claim to show the user's current selection.

The live image-edit integration is implemented in `worker/try-on.js` and `/api/try-on`. Production uses an owner-provided secret API key. Live recommendations were verified on 2026-12-08; generated-image integration is verified separately below. `/api/ai/status` accurately reports availability; `/api/health` reports whether a key is configured, not whether credits or permissions are sufficient. The UI shows a connection guide rather than a fabricated result.

Store an authorized project key through Sites as the secret `OPENAI_API_KEY` and redeploy. Optional `OPENAI_IMAGE_MODEL` defaults to `gpt-image-2.6-flare`, verified against the official image-edit reference on 2026-12-08. Never put a key in the browser, repository, local storage or `.openai/hosting.json`. `.env.example` documents names only; local environment files are ignored.

The endpoint sends one model reference plus up to three photos per selected garment (up to 16 images total) to OpenAI's `/v1/images/edits`. Merchant URLs come from the server's authoritative catalogue; arbitrary client URLs are ignored/rejected. User uploads must be validated image data. The request requires explicit photo-transmission consent, same-origin JSON, a bounded body and one image per user click. No automatic paid retries. Upstream auth/credit errors are sanitized.

Generated images are retained in browser IndexedDB (six recent results plus images attached to saved looks), keyed by the model, exact product/variant IDs, immutable upload photo IDs, official reference URLs and chosen scene. Changing any reference clears stale results. Scene choices are studio, street and editorial. Image download is available for a matching result. Browser storage failures are reported so the user can download the result.

Duplicate suppression and a 30-second cooldown are isolate-local safeguards, **not durable account quotas**. The Site remains owner-private. Before any shared/public paid launch, add durable per-account quotas and usage accounting. No public launch or audience expansion is part of this change.

## Studio design and interactions

The 2026-12-08 redesign uses an editorial Korean headline, a labelled AI lookbook cover, ink/leaf-green tones, lime selection states and lilac fashion imagery. Inspiration directory: https://www.awwwards.com/websites/fashion/ . The implementation uses existing esbuild and browser-native APIs without adding UI dependencies. Styling lives in `src/studio.css` and is embedded into the built standalone HTML.

Pin selected items to keep them across alternative recommendations. Pins are released with a reason when stock, filters or budget make them invalid. Beam search always preserves the total budget and category uniqueness. Save up to two combinations for side-by-side product/current-price comparison; undo the previous combination; save favourite products and filter the catalogue to them. Styling notes explicitly use local weather/budget rules, not an unconfigured LLM. Manually chosen outfits are preserved if the initial weather request completes late.

Validation: `check.mjs` covers existing behavior. `check-studio.mjs` exercises pins, hard budget caps, reference fingerprints, request payloads with an isolated mock provider, consent/origin validation, duplicate suppression and sanitized failures. Browser QA covers pin retention, two-outfit comparison, favourite filtering, female prepared-look application, missing-key guidance and responsive layout. Mock-provider checks do not imply a live paid generation; live results are recorded separately.

## Generated assets

Existing fictional adult baseline references: `assets/model-studio.png`, `assets/model-studio-female.png`. New output: `assets/look-korean-winter.png`. Generated with the built-in image tool from the existing model and four official garment references. Final prompt:

```
Use case: identity-preserve / virtual try-on. Create one full-body photorealistic studio fashion photograph for a Korean personal styling service. Image 1 is the edit target: preserve the fictional adult East Asian man's exact face, hair, body proportions, frontal relaxed pose, grey seamless studio, camera and lighting. Replace ALL of his clothing with these four official product references, no substitutions. Image 2: white mahagrid crew-neck short sleeve tee with the exact large black hand-drawn graphic design. Image 3: grey marled loose straight sweatpants with ivory drawcord, large black number 16 on viewer-left thigh and black gothic M above black horse surrounded by small red stars on viewer-right thigh. Image 4: choose ONLY the BLACK Mmlg RIDGE LITE JUMPER shown at bottom right of the seven-colour product photo, lightweight square quilted padding, black stand collar, black zip, small oval logo at lower hem. Wear this jacket OPEN so the white graphic tee is clearly visible. Do not use any other colour jackets. Image 5: exact pale light green Akiii Classic Bumper Trainer sneakers, pale green mesh/suede panels, black laces and trim, huge chunky black/dark sole. Replace white sneakers entirely. Full head to toe including both shoes, natural fabric drape, premium clean ecommerce photograph, no extra garments, no text labels or collages. Keep grey pants wide straight legs, graphics visible, maintain reference details. This is an AI illustration of an outfit, not an assertion of exact physical fit.
```

Checks cover KRW provenance, budgets, available sizes, automatic sale prices, colour isolation, exact outfit/model image matching, migration, dates/weather and removal of 3D.

### New female look, 2026-12-08

Saved output: `assets/look-korean-grey.png`. Built-in image generation tool, using the existing fictional adult female model and four official garment reference photos. Final prompt:

```
Use case: identity-preserve. A premium Korean ecommerce editorial full-body photo. Image 1 is the edit target, a fictional ADULT East Asian woman: preserve her exact face, hair, body and head-to-toe framing, but replace her entire outfit. Image 2 is the exact black mahagrid graphic crewneck T-shirt with tonal dark-grey graffiti print. Image 3 exact black wide straight sweatpants with white 16 on viewer-left thigh, white gothic M above white horse and YELLOW stars on viewer-right thigh, ivory drawstring. Image 4 is a clothing-reference-only: copy the light cool grey mahagrid puffy jacket's silhouette, stand collar, broad horizontal baffles, subtle left-chest wordmark, pocket and zipper details. DO NOT use the reference person's face, hat, white tee or navy pants. Wear this light grey jacket OPEN over the black graphic tee. Image 5 exact triple black Akiii Classic chunky Bumper Trainer sneakers, huge dark cushioned sole, black laces, dark mesh panels and small brand patches. No white sneakers. No hat or extra accessories. Studio: cool pale lilac grey seamless backdrop, harder directional fashion lighting with a soft shadow to the side, naturally relaxed confident pose, clean glossy magazine-level fashion photograph, fully clothed and age-appropriate. Show full head and both shoes, detailed realistic fabric texture, no overlays, no text, no collages. Preserve the exact graphic placements and yellow star colour on the pants. This is an AI outfit illustration, not physical fit verification.
```

### Updated male look, 2026-12-08

Saved output: `assets/look-korean-winter-v2.png`. Built-in image generation tool. A removed Mmlg product page triggered retirement of the original look's jacket. The current look references a verified in-stock mahagrid hooded down puffer; the original `look-korean-winter.png` is retained only for matching historical saved combinations. Final prompt:

```
Use case: identity-preserve. Create a single full-body premium Korean streetwear studio photo. Image 1 is the edit target, a fictional ADULT East Asian man: preserve his exact identity, face, hair, body proportions, relaxed frontal pose, grey seamless background and head-to-toe framing. Replace his entire outfit with these four selected clothing references. Image 2: exact white mahagrid short sleeve graphic crewneck tee, large layered black handdrawn typography and graphic print. Image 3: exact light grey marled wide straight sweatpants, ivory drawstring, huge black 16 on viewer-left thigh and black gothic M above a black horse surrounded by RED stars on viewer-right thigh. Image 4: garment reference ONLY. Exact mahagrid black LIGHT HOODED DOWN PUFFER: substantial shiny black nylon, broad horizontal baffles, black hood resting behind neck, small WHITE circular interlocking line-art chest emblem on viewer-right chest, regular hip-length silhouette, ribbed cuffs. Wear it OPEN to show the white graphic tee. Do NOT copy the reference person's face, buzzcut, trousers or pose; use image 1's person. Image 5: exact Akiii Classic Bumper Trainer pale light green mesh/suede sneakers with black laces, black trim and thick dark cushioned outsole. Both shoes visible. Realistic folds, premium directional but soft studio fashion lighting, authentic product detail. Do not substitute garments, add hats, change colours or hide the prints. No overlays, no text labels or collages. Fully clothed and age-appropriate. AI styling illustration, not a guarantee of actual physical fit.
```

## Real-time AI recommendations

`POST /api/recommend` now calls the OpenAI Responses API with Structured Outputs (`gpt-6.2-sol`, configurable with `OPENAI_STYLIST_MODEL`). The model receives only eligible real product metadata, optional owned-clothes metadata (no photos), weather facts when known, budget, pinned IDs, the user's short styling brief, and recent outfit signatures. It chooses IDs from a schema enum and returns a Korean title/reason. Server validation rejects invented/out-of-stock/wrong-size IDs, duplicate categories, over-budget totals, missing pinned/required items and exact recent repeats. Failures never silently apply a rule-based outfit as an AI result. Requests are explicit, store:false, no automatic paid retries; private-isolate duplicate suppression/cooldown has the same durability limit as image generation.

The recommendation UI distinguishes **실시간 AI 추천**, **규칙 조합 · AI 미사용** and **AI 추천 대기**. The owner-provided server secret is configured; live integration was verified on 2026-12-08. Missing-key and provider-error states remain explicit. Rule-based recommendations remove the former eight-result cycle, remember recent selections, penalize repetitive items and consider fresh candidate combinations while retaining budget/stock/size/pin validation. Current inventory remains bounded to connected domestic stores; AI cannot create more real products or turn prepared photo examples into live generated images.

`node check-recommend.mjs` checks 16 distinct budget-safe outfits, multi-item changes and the actual Responses payload/validation with a mock provider. It does not claim live-provider verification. API references verified on 2026-12-08: https://developers.openai.com/api/docs/guides/structured-outputs and https://developers.openai.com/api/docs/models/gpt-6.2-sol .

Additional catalogue work: discover official bottom-category links from each brand homepage, adding actual pant products rather than only homepage teasers. HOOD DOWN products are classified as outerwear rather than sweatshirts. The UI explains the current filtered basic-category minimum when a low budget cannot cover all required categories; it never raises the budget automatically.

## Personal data and functional improvements (2026-12-08)

The design is retained. Saved looks freeze garment references, prices, model and AI reasoning. Loading checks current stock and chosen sizes; deleted personal garments/models can be restored from snapshots. A late weather/catalogue request and a page reload preserve the current selection. Weather changes are flagged on an older AI recommendation. Essential clothing takes precedence over an optional hat when the budget is tight.

The “내 데이터 · 백업” menu exports a versioned JSON archive including photos, saved looks and generated images, without server credentials. Imports validate structure, image/link schemes and limits, show counts before replacement, and retain the pre-import data for rollback. Recently deleted garments/models/looks can be restored (last 10). Data remains browser-local; export before clearing browser data. Import limit: 150 MB.

Garment registration supports public official product links from mahagrid, Mmlg and Akiii Classic via `/api/product-import`. The server canonicalizes product IDs, restricts storefront/image hosts, blocks redirects and bounds request/response/image sizes. Structured photos and supported same-product detail/gallery references are downloaded, then compressed locally before saving. Users can review/remove/relabel photos before saving; a live mahagrid product returned 8 references. This is a storefront adapter, not a merchant partnership/API. Other stores can be registered with uploaded photos.

`check-personal.mjs` verifies snapshot immutability, stock-aware restoration, photo/model recovery, backup round-trips and validation, credential exclusion, protected image retention, essential clothing priorities and weather fallbacks. `check-import.mjs` verifies official link handling, multiple photos, partial-photo recovery, bounded files, host/redirect restrictions and origin validation. Provider errors distinguish credits, spend/usage limits, rate limits, authentication and model access using known error codes; raw upstream messages are never returned.

### Live verification

On 2026-12-08, the owner-provided API key successfully completed one live `/api/try-on` request from the local UI through the same built Worker handler. The fictional female baseline model was shown wearing the selected Mmlg AURORA STRIPE KNIT (BLACK) and CAMP SHERPA PANTS (PINK); the output was downloaded as WebP. Changing the combination hid the image; undo restored it. No automatic retries were performed. This proves the integration, not exact physical fit. Saved-look recovery, JSON export/import/rollback, deletion recovery and official link registration were exercised through the browser. Blank/tiny or excessively elongated secondary import photos are skipped locally before saving.

## LOOK aɪ and KMA weather (2026-12-09)

The public-facing brand is LOOK aɪ (룩아이): two connected O eyes in a custom vector wordmark, with a tilted phonetic aɪ badge and matching favicon. The SVG uses paths without a font dependency. Header, page title, metadata, footer and download names use the new brand. Existing IndexedDB/localStorage names are intentionally retained; new JSON backups use `look-ai-studio`, and old `wearly-personal-studio` archives remain supported.

KMA weather goes through the server-only `/api/weather?lat=...&lon=...` endpoint and KMA's documented `getVilageFcst`, `getUltraSrtNcst`, and `getUltraSrtFcst` services. Set the secret `KMA_API_KEY` for an API Hub authKey, or `KMA_SERVICE_KEY` for a separately approved data.go.kr service key. These key issuers are distinct. No key is accepted through a browser field or returned to the client. KMA is preferred when an owner-provided key is configured. While KMA signup is deferred at the owner's request, the existing Open-Meteo browser request remains active after the server returns a provider directive and is explicitly labelled as Open-Meteo in the UI and attribution.

The server converts approximate coordinates to the official DFS 5 km grid, uses Korean release dates/times with publication delay and one previous-release fallback for empty data, combines current observed temperature/humidity/wind with forecast sky data, and normalizes daytime forecasts. Observation, forecast and publication times are displayed. Available dates come from actual returned data rather than the previous 16-day promise. Missing daily low/high and rain probabilities remain unknown; they are not invented. Cold-weather wind chill is calculated locally from temperature and wind and explicitly labelled as an estimate; other cases use temperature.

A bounded 10-minute per-grid cache and concurrent-request suppression reduce KMA calls. The cache never crosses a Korean calendar-day boundary. Partial dataset failures keep valid KMA observations/forecasts with a visible notice. Configured KMA authentication, no-data and network failures have distinct honest states. Missing KMA credentials retain the existing weather provider during this transition. Runtime responses and errors contain neither a key nor raw upstream error text.

Official references: https://apihub.kma.go.kr/apiList.do?seqApi=10&seqApiSub=286 and https://data.kma.go.kr/climate/windChill/selectWindChillChart.do . `check-weather.mjs` covers known grid points, Korean midnight/release boundaries, provenance, missing values, wind chill, partial failures, both key issuers, credential exclusion and the shipped brand. Live KMA verification requires the owner's issued key.

KMA account signup was deferred by the owner. No KMA key has been stored and live KMA calls have not been verified; Open-Meteo remains active until a key can be added later. Brand changes do not depend on weather signup.

Deployment QA found server-side Open-Meteo access was delayed. The existing browser-side request is intentionally retained for Open-Meteo; no KMA secret is involved in this path. KMA calls will still be server-only when configured.


## Recommendation scope and location (2026-12-09)

The source snapshot now contains 339 parent product pages across nine Korean storefronts, represented as 1,184 separate colour options (1,078 with published stock at collection). These counts describe a dated snapshot, not guaranteed live availability or separate product designs. The parser preserves actual option labels and sizes; it does not convert merchant sizes 1–4 to guessed S/M/L sizes. Unknown colour/size metadata remains unknown. Disappeared options on a successfully refreshed parent page are retired. Failed or unrefreshed pages retain their individual collection timestamps. This is public storefront data, not an authenticated partner catalogue; coupons, shipping and checkout remain with the seller.

Gender chips, explicit category checkboxes and pants/skirt preference bind both rules and the direct AI request. Choosing women enables dress alternatives and the fictional female built-in model. A dress replaces top and bottom rather than being layered with them. Formal/classic/black-and-white conditions filter the inventory before the model sees it; hoodie/cargo/training/graphic/sporty items cannot bypass this through a high score. Both AI buttons call OpenAI once per deliberate click; changing filters, weather or gender makes no paid request. The model receives a rotating, category/brand/subtype-diversified inventory of at most 180 eligible options, plus pins, budget and recent combinations. Server validation independently enforces the chosen layout, stock, size, budget and recent-repeat rejection. Insufficient inventory produces an honest error or explicit missing-category warning.

The catalogue includes subtype chips, colour swatches and 48-item pagination. Existing browser-local wardrobe/models/saved looks and prepared-look IDs are retained.

The browser resolves approximate coordinates into Korean city/district/dong labels and supports explicit typed neighbourhood searches through OpenStreetMap Nominatim. Coordinates are rounded to three decimal places. Browser requests omit credentials and supply the normal origin Referer; the server adapter `/api/location` remains available with its descriptive User-Agent. Both paths discard street/house details, cache for one hour and limit uncached calls to one per 1.1 seconds. The private browser also permits only one in-flight lookup. Manual search has no keystroke autocomplete. Neighbourhood results are approximate and depend on public map coverage; missing dong data is not invented. Attribution is visible. Public multi-user launch would require a durable global rate limiter or a hosted geocoder. Weather continues independently if geocoding fails. Open-Meteo remains the active weather source while KMA signup is deferred.

`check-style-scope.mjs` covers complete formal monochrome men/women outfits, skirts-only requests, dress layouts, forbidden garment rejection, diversified AI candidates, approximate location labels without street details, caching and rate limits. Existing provider mocks remain distinct from live verification.


Live browser checks on 2026-12-09 used three deliberate Responses API requests. The first produced a shirt/slacks/coat/boots look; its charcoal selection exposed overly broad black classification, which was corrected to gray and regression-tested. The next request through 다른 AI 조합 produced a black dress, black MIXXO coat and black boots for ₩182,700. A skirts-only request returned exactly one black long skirt for ₩45,000. No automatic paid retries or image generations were performed in this check. Manual 서울 중구 명동 lookup and the resulting city/district/dong weather label succeeded; actual user GPS permission remains off in this test browser. At a 390px viewport the page had no horizontal overflow, category pills remained readable, and catalogue subtype/colour filtering worked. These checks verify provider integration and category/style enforcement, not guaranteed personal taste or garment fit.

Production QA found the server geocoder could not reach Nominatim from the hosted Worker. The UI now uses Nominatim’s browser CORS API directly, with the same approximation, caching, rate limit and attribution. This browser path was verified locally before redeployment. On startup, saved selections that violate current category/formality/colour conditions are removed from the canvas and marked AI 추천 대기; there is no automatic paid replacement. Valid personal selections remain.


## Product duplicate removal (2026-12-09)

The catalogue now shows one card per same-store garment model rather than one per colour option. Product identity removes the appended option label (including legacy variant colour metadata) and trailing colour-only brackets while retaining model numbers, brand/store and category. This also combines separate merchant pages with the same model name. Different brands, distinct model numbers and personal wardrobe entries are kept separate. The current source snapshot contains 1,184 option records grouped into 291 product models, 285 with at least one available option. Counts change with stock refresh. No underlying variant IDs, photos, prepared-look references, saved looks or personal uploads are deleted.

Category, stock, size, gender, search, price and colour eligibility are applied before grouping. Pagination and product counts operate on the grouped products. Each product's detail dialog retains an accessible native colour/option selector; switching updates the exact option's photos, price, available sizes and merchant link. Repeated identical colour labels on duplicate merchant pages are also consolidated, preserving a currently selected ID or choosing the lower-priced eligible offer. Existing global size filters and per-option stock are retained.

The direct AI candidate list uses the same product identity and contains at most one option per garment model, while retaining pinned exact IDs. No new paid API calls were needed for this patch. `check-dedup.mjs` checks real high-duplication bundles, separate colour pages, legacy metadata, identical option labels, distinct model/brand/owned entries, strict eligibility and unique AI candidates. Browser QA checked one card for a former 192-option bundle, one BOX LOGO HOODIE card, colour/merchant-link switching, 96 unique cards across pagination and the option selector at a 390px viewport without horizontal overflow.


## Reference-based filter panel (2026-12-09)

The catalogue now has the requested compact filter summary (category, colour swatches, size, sleeve length, print and neckline), pill shortcuts and a shared three-tab panel: 색상·사이즈·디테일, 가격, 스타일&TPO. The panel is white with outlined controls, real garment category thumbnails and a fixed black apply button. At mobile widths it becomes a bottom sheet; its content scrolls independently of the footer. Native dialog focus containment/Escape, named tab panels, arrow-key/Home/End tab navigation, pressed states and checkbox labels are retained. This refines the filter surface without replacing the main LOOK aɪ branding.

Selections are a draft until Apply. Closing/Escape discards them; Reset changes only the draft. The footer count is calculated from actual eligible, affordable, deduplicated products, respects the current catalogue search/favourites, and refreshes when background catalogue data changes. Applying updates the catalogue and the existing AI recommendation context without calling a paid API. Live weather/date facts are preserved even if they arrive while the panel is open. Budget presets are explicit upper limits (₩50,000/₩100,000/₩150,000), plus direct input and the existing ₩5,000,000 server maximum. The price category controls select recommendation categories whose purchase costs are all included in the total; no category costs are silently excluded.

`src/filter-rules.js` is shared by browser eligibility and the server AI endpoint. Multiple selected colours/sizes use OR within their field and AND across fields. Stock and actual variant prices remain authoritative. Sizes are the seller's exact available labels; no guessed 95/100/105 equivalents are added. Sleeve/print/neckline matches require explicit merchant title terms; unknown does not become plain or long-sleeved. Those garment details apply to relevant clothing categories, rather than erroneously excluding shoes. Colour filtering distinguishes charcoal, sky blue, khaki and other palette labels; owned clothes can use their saved colour value. New style/TPO preferences include dandy, amekaji, unique, sporty, formal, travel, sport and camping; formal remains a hard garment restriction. The server normalizes filter arrays and selects only from the resulting eligible inventory. Saved looks restore the new fields, and existing wardrobe/variant IDs remain unchanged.

`check-filters.mjs` verifies strict metadata matching, multi-size stock/prices, malformed filters, own-clothes colour values, real catalogue results and the actual Responses payload/validation through an isolated mock provider. No additional paid recommendation or image-generation call was needed. Browser checks confirmed an apply preview of 109 products matched 109 cards, a long-sleeve-only filter showed 15 unique eligible products, custom budget/style/TPO changes synchronized with the studio, cancellation preserved the prior budget, reset worked, and the 390px panel had no horizontal overflow with its footer pinned to the viewport bottom.


## Direct filters, photo viewer and clear item actions (2026-12-09)

The catalogue's inline category/colour/size/sleeve/print/neckline controls now apply immediately and show pressed states; they no longer open the filter panel. Multiple values remain OR within a field, and at least one recommendation category remains selected. 상세 설정 and the lower shortcut controls retain the explicit draft/apply panel. Inline updates reuse the same eligibility, deduplication, current-weather-preserving context merge and no-paid-call path.

The separate 확대 action and whole-detail expansion mode are removed. Clicking the main product photo opens a dedicated image-only native dialog with a close control and, for multi-photo products, photo navigation/counter. Escape closes the viewer first and returns to the product details. No price/options/actions are enlarged with the image. The viewer uses the existing exact photo references and does not generate or transmit a new AI image.

Selected item cards replace the filled checkmark with a visible pin-and-text 고정/고정됨 button over the photo, and replace the removal checkmark with a red trash icon plus 삭제. Removal takes the item out of the current outfit only; catalogue and wardrobe records/photos remain intact. The last removal can be reversed during the current session through a 10-second toast action or the persistent 되돌리기 action beside the outfit-item heading. Undo restores the previous outfit/model/reasoning and the removed item's prior pin state while retaining pin changes to remaining items. Stock/size/budget guards apply at restoration. Starting another outfit/filter action ends that deletion undo; its stale toast action is hidden. No automatic paid request is made.

Browser checks verified instant colour/detail changes without opening a dialog, clear pin/trash controls, deleting the final item, both undo entry points, restoration of locked and unlocked states, image-only enlargement without the old button, Escape returning to the underlying product dialog, and a 390px layout without horizontal overflow. Existing regression checks remain applicable; no additional paid API call was required.


## Catalogue expansion, final audited snapshot (2026-12-09)

The catalogue was expanded through the same nine public domestic storefront adapters. The final audited snapshot contains **704 available product models**, represented by 2,153 colour-option records including historical unavailable options. The previously displayed catalogue had 285 available models; stronger identity normalization also merges two previously separate model groups. Under that same final identity rule the old snapshot has 283 models and the new snapshot adds 421 distinct available models. Counts reflect the collection time and can change with stock refresh.

The available catalogue now contains 101 tops, 169 bottoms, 93 outerwear items, 61 dresses, 53 hats and 227 shoes. Stores: MIXXO 30, HOTPING 152, COMMON UNIQUE 128, LOOKPLE 82, CHAAKAN 89, mahagrid 62, Mmlg 27, Akiii Classic 66 and Romantic Move 68. These are garment-model counts, not a claim that every record is a separate design. Colour-specific pages/options remain under one card and the AI inventory still receives at most one option per model.

`scripts/expand-catalog.mjs` follows public links from the existing storefronts and their category pages, excludes previously collected page IDs, checks actual structured price/stock/photo data, accepts new product identities only and leaves existing IDs available for saved-look/reference compatibility. Discovery is bounded, uses four storefronts concurrently and one page request per storefront at a time, and makes no paid OpenAI request. A public 404 and unsupported/empty/unavailable product pages were excluded. Detailed collection statistics are saved under ignored `outputs/catalog-expansion/` for local review. This is public structured storefront data, not a merchant partnership or authenticated partner API.

The final audit removed newly fetched insoles, backpacks, gloves and multipacks from supported garment categories. It also fixes Akiii apparel being treated as shoes, BAGGY being mistaken for BAG, CAP substrings in ESCAPE, malformed colour brackets, CAMO/ORANGE STRIPE suffixes and Akiii's plain trailing colour names. Colour-specific prices/photos/variants are retained; no user wardrobe photos, models or saved looks are deleted. Reserved-delivery items keep their merchant delivery label in the title. Unknown stock or unrecognized metadata is not fabricated.

All existing checks passed with the larger inventory, including strict formal/monochrome recommendations, budget/stock/size validation, unique AI candidates, direct filters, saved-reference compatibility and image payload contracts. Browser checks confirmed the new hat collection, distinct paginated product cards and real merchant photos/prices/links. The enlarged inventory uses the existing search, gender/category filters, pin/remove/undo and image viewer without a redesign.


### 스타일 · TPO · 가격 상관없음 (2026-12-09)

스타일과 TPO에서 각각 `상관없음`만 선택 표시하며 해당 필드의 제약과 선호 가중치를 해제합니다. 다른 성별·카테고리·색상·사이즈 조건은 그대로 적용합니다. 가격은 `budget: null`로 저장·전달하며 숫자 0(구매 예산 0원), 기존 최대 입력 금액과 구분합니다. 이 경우 두 가격 입력칸은 비워지고 가격 상한을 적용하지 않습니다. 필터 미리보기·실제 상품·규칙 추천·AI 후보 및 결과 검증·이전 조합 복원·저장 및 백업에서 같은 의미를 사용합니다. AI에는 이 값의 의미를 명시하고 필터 변경만으로 유료 요청을 보내지 않습니다.

검증: 무제한일 때 600만원 상품도 후보 및 모의 AI 응답에 포함되고, 숫자 500만원/0원 예산에서는 제외되는 회귀 검사. 격식/클래식의 독립 적용, 다른 색상/성별 제한 유지, 무제한 설정과 저장 코디의 백업 복원도 확인했습니다. 브라우저에서는 각 그룹의 단일 선택 표시, 가격 프리셋·직접입력·상관없음 전환, 새로고침 유지, 규칙 추천 및 모바일 배치를 확인했습니다.


### 화보형 전체 디자인 (2026-12-09)

사용자가 제공한 패션 캠페인 화면의 큰 이미지·중앙 로고·열린 갤러리 구성을 참고해 전체 UI를 흑백 계열로 통일했습니다. 첫 화면의 시작 버튼은 유료 API 요청 없이 코디 영역으로 이동하고, 실제 상품 버튼은 기존 필터가 적용된 카탈로그를 엽니다. 스크롤로 화보를 벗어나면 상단 메뉴가 흰 바탕으로 전환됩니다. 모바일 메뉴는 열기/닫기·메뉴 선택 시 닫기·Escape를 지원합니다. 기존 필터, 모델/옷장/저장, 고정/삭제/되돌리기, 데이터 백업 동작을 유지합니다.

- 화보 파일: `assets/look-ai-campaign.jpg` (약 160KB, 1672×941).
- 제작: 내장 image_gen 도구로 생성한 독자적인 AI 캠페인 사진. 원본 브랜드의 인물·로고·사진을 복제하지 않았습니다. 화보는 사이트에서 AI 이미지로 표시하며 실제 추천 착장으로 표시하지 않습니다.
- 생성 프롬프트: JPEG COM 메타데이터에 도구에 전달한 원문 전체를 저장했습니다. `impeccable embed-prompt assets/look-ai-campaign.jpg --read`로 확인할 수 있습니다. 기존 AI 사진 5장의 픽셀은 유지하고 기존 출처만 메타데이터에 기록했습니다.
- 구현: `src/editorial.css`, `src/editorial-ui.js`, 기존 HTML 구조와 로고 수정. 새 의존성 없음.
- 검증: 기존 추천·필터·백업·AI 착장 검사 및 `node check-design.mjs`의 필수 DOM 계약 검사를 통과했습니다. 브라우저에서 데스크톱/390px 모바일의 화보·메뉴·상품·필터·모델·저장 화면과 무료 규칙 조합을 확인했습니다.


### 고정한 상품을 기준으로 추천 (2026-12-09)

고정은 상품 ID 유지뿐 아니라 코디의 기준으로 사용합니다. 공통 `anchorAffinity`가 판매처 메타데이터/상품명에 드러난 색상, 스타일, 격식, 패턴, 명시된 실루엣을 참고해 나머지 상품의 순위를 조정합니다. 이는 필터가 아닌 선호 점수이며, 알려지지 않은 소재·핏을 확인했다고 표현하지 않습니다. 고정이 없으면 기존 순위를 유지합니다.

- 규칙 조합: 실제 유지 가능한 고정 상품들을 기준으로 나머지 카테고리를 선택합니다.
- AI 후보: 고정 상품과 조화롭고 남은 예산에 들어가는 디자인을 카테고리별로 먼저 확보한 뒤, 다양한 판매처/종류 후보를 채웁니다. 후보 수는 기존처럼 최대 180개이며 동일 모델 중복을 줄입니다.
- AI 요청: 서버 재고/가격으로 구성한 `anchorItems`, `remainingBudgetKrw`, `stylingFocus`를 명시합니다. 모든 고정 상품을 기준으로 색감·격식·스타일·패턴 균형을 고려하고, 추천 이유에 실제 고정 상품과 연결되는 설명을 쓰도록 지시합니다. 전체 예산에는 고정 상품도 포함되며, 내 옷은 혼합/옷장 범위에서 0원으로 계산합니다.
- 결과 검증: 고정 ID를 누락·교체한 응답을 거절합니다. 기존 성별/선택 카테고리/색상/사이즈/격식/재고/예산 제한과 유효하지 않은 고정 해제 안내를 유지합니다.
- UI: 고정 시 AI 추천 버튼과 고정 안내가 바뀌며, 고정 자체로 유료 요청을 보내지 않습니다.

검증: `node check-pin-matching.mjs`로 고정 상품 교체에 따라 실제 선택 조합이 달라지는지, 색상·패턴 균형, 복수 고정, 내 옷, 무제한 예산, 큰 재고에서의 적합 후보 보존, AI 요청 계약과 고정 누락 거절을 검사합니다. AI 계약 검사는 가짜 키/모의 공급자를 사용하고 유료 호출은 하지 않았습니다. 기존 추천·필터·고정·중복·개인 데이터 검사도 통과했으며 브라우저에서 실제 상품 고정 유지 및 고정 해제 시 문구 복귀를 확인했습니다.


### 상품 분류·소매 필터 오류 수정 (2026-12-09)

원인: 코디 전체에 적용하는 소매/넥라인 필터는 바지·신발처럼 무관한 카테고리를 통과시키도록 작성되어 있었고, 실제 상품 목록에서도 같은 방식을 사용해 반팔 목록에 하의가 나타났습니다. 상품 탐색에서는 `detailScope: product`로 관련 없는 품목을 제외하며 필터 미리보기 수도 동일하게 계산합니다. 코디 조합에서는 소매 조건을 상의에 적용하면서 하의·신발을 함께 추천하는 기존 동작을 유지합니다. 상품명 본문의 명시된 디테일을 대괄호 홍보 문구보다 우선하고, 하의에는 소매/넥라인 메타데이터를 만들지 않습니다.

상품명·저장 분류를 767개 판매처 페이지(2,153개 색상/옵션 레코드)에 걸쳐 점검했습니다. KNITCAP 및 DENIM BALLCAP 2개 페이지는 모자로 교정했습니다. 상하의 세트·1+1 묶음과 단독 머플러/헤어밴드 22개 페이지는 단일 의상 슬롯에 부적합해 `catalogEligible: false`로 새 탐색/추천에서 제외했습니다. 기존 ID·가격·재고·사진과 저장 코디는 보존하며, 재고가 없는 것처럼 처리하지 않습니다. 신규 수집에서도 같은 분류 규칙을 사용하고 예전 저장 상품을 읽는 경로도 교정합니다. 현재 추천 가능한 판매 모델은 중복 정리 기준 685개이며, 제외 상품 때문에 이전 704개보다 줄었습니다.

검증: `node check-categories.mjs`는 반팔 목록의 하의/신발 제외, 코디의 하의/신발 유지, 모자 및 아우터/팬츠 구분, 세트/액세서리 제외, 기존 데이터 교정과 신규 상품 수집을 확인합니다. 기존 추천·고정 매칭·필터·중복·백업·API 가져오기·DOM 검사를 통과했습니다. 브라우저에서는 상의/하의/신발/모자를 동시에 선택한 상태에서 반팔 목록에 반팔 의류만 남고 미리보기 수도 일치하는지, 니트캡은 모자에만 노출되고 단독 머플러는 탐색에서 제외되는지 확인했습니다.


### 반팔·반바지 추가 (2026-12-09)
국내 판매처에서 중복 모델을 제외한 반팔 20개·반바지 29개를 추가했습니다. 공식 상품명/선택 옵션의 소매 표기를 확인하며, 긴팔/반팔 혼합 상품은 실제 반팔 옵션만 새로 포함했습니다. 카고·데님·슬랙스 쇼츠도 반바지 종류로 분류합니다. 전체 유효 판매 모델은 685개에서 734개로 확대했습니다. 가격·사진·판매 링크와 기존 필터/추천 검사를 확인했습니다. 수집은 `node scripts/expand-catalog.mjs --summer --add=70 --per-store=70`로 재실행할 수 있습니다.

## Outfit history
Catalogue filters keep the current outfit. Before an outfit edit, preserve up to 20 browser-local undo entries with AI metadata, pins, model ID and product snapshots. History persists through reloads and backup/restore. Run node check-outfit-history.mjs for the focused recovery checks.


## Account storage
Sites ChatGPT sign-in supplies trusted user identity. The BUCKET R2 binding keeps a private, per-account JSON snapshot, including wardrobe/model photos, saved outfits and undo history. Same-origin conditional PUTs prevent silent multi-device overwrites; offline changes remain in IndexedDB and upload after reconnect. The first connection migrates device data when the account is empty; competing device/cloud data requires an explicit choice. Local restore copies remain available through the data dialog.

The initial implementation supports a 20 MiB snapshot per account. Larger wardrobes remain local with a visible save error and manual export; automatic historical server backups and asset-level photo synchronization are future work. Account sync is not a substitute for independent disaster-recovery backups. Run `node check-account.mjs` for authentication, isolation, conflict and migration coverage. Existing Site access remains owner-private.
