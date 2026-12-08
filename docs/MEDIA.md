# Подключение медиа

Все медиа описаны в одном файле — `public/media/manifest.json`:

```json
{
  "portraits": { "raskolnikov": { "src": "/media/portraits/raskolnikov.webp", "focus": "65% 30%" } },
  "videos":    { "bazarov": { "src": "/media/videos/bazarov.mp4", "poster": "/media/portraits/bazarov.webp" } },
  "audio":     { "tatiana": "/media/audio/tatiana.mp3" }
}
```

* **portraits** — кинематографический портрет героя (рекомендуется 16:9, 1280×720, WebP). `focus` — точка кадрирования (`object-position`), чтобы лицо не обрезалось в карточках 4:5. Без записи используется художественный портрет-силуэт.
* **videos** — видеопрезентация героя (MP4/WebM). Когда запись есть, страница героя показывает видеоплеер; русские субтитры строятся автоматически из сценария `presentation.script` в `shared/characters.ts`. Рекомендуется записывать ролик точно по этому сценарию.
* **audio** — готовая студийная озвучка всего сценария; плеер синхронизирует субтитры с ней.

Если записи нет, плеер работает в режиме аудиопрезентации: голос Gemini TTS (если на сервере задан ключ) или синтезатор речи браузера, плюс субтитры. Плеер не показывает видео, которого нет.

## Готовые портреты

Сгенерированы и подключены портреты всех пяти героев: Татьяна Ларина, Печорин, Базаров, Раскольников, Наташа Ростова (`public/media/portraits/*.webp`).

## Промпты (архив: герои, удалённые из проекта, — если решите вернуть их)

Единый стиль (добавляйте в конец каждого промпта):
`Photorealistic, 35mm film, shallow depth of field, soft dramatic lighting, dark academia palette of deep browns, burgundy and gold, subject on the right third, 16:9, no text.`

| id | Промпт |
|---|---|
| raskolnikov | Cinematic still from a historical drama, St. Petersburg 1865. Rodion Raskolnikov, 23, former law student: gaunt handsome face, dark blond hair, feverish dark eyes, tormented expression; shabby worn coat and old tall round hat; tiny garret with peeling yellow wallpaper, sickly yellow evening light. |
| sonya | St. Petersburg 1865. Sonya Marmeladova, 18: thin pale gentle face, fair hair, large blue eyes full of compassion; plain dark dress and old shawl; poor room, candle stub, old Gospel book in her hands. |
| bolkonsky | 1805. Prince Andrei Bolkonsky, 27: reserved handsome aristocrat, short dark hair, calm thoughtful eyes; Russian adjutant uniform with epaulettes and sash; Austerlitz battlefield, smoke clearing, vast high sky with drifting clouds. |
| pierre | Moscow 1812. Pierre Bezukhov, ~28: large stout kind man, round spectacles, tousled dark hair, warm wondering smile; worn greatcoat; prisoners' campfire under an enormous starry sky, distant glow of burning Moscow. |
| natasha | Otradnoe 1809. Natasha Rostova, 16: lively, dark hair, sparkling dark eyes, enchanted joyful expression; white empire ball gown; leaning at an open window on a moonlit spring night. |
| onegin | St. Petersburg 1820s. Eugene Onegin, 26: elegant bored dandy, side-whiskers; fashionable tailcoat, waistcoat, white cravat; luxurious study with mirrors, bronze, porcelain, candlelight. |
| katerina | Volga town 1859. Katerina Kabanova, ~20: sincere passionate yearning face; embroidered blouse, sarafan, patterned shawl; high bank of the Volga before a thunderstorm, old church in the distance. |
| chichikov | Provincial Russia 1840s. Pavel Chichikov, ~40: pleasant round face, neither fat nor thin, ingratiating smile; lingonberry-colored tailcoat with a sparkle, starched shirtfront; shabby provincial inn room, mahogany box and deeds on the table. |
| khlestakov | Russian provincial town 1830s. Khlestakov, 23: thin fidgety young dandy, excited boastful expression; fashionable Petersburg tailcoat, bright waistcoat; mayor's candle-lit drawing room, officials in uniforms blurred behind. |
| melekhov | Don steppe 1920. Grigory Melekhov, ~30: Cossack with dark forelock, hooked nose, weathered tired face; Cossack greatcoat, cap with red band, saber; bank of the Don in early spring, melting ice, cold dawn. |
| master | Moscow 1930s. The Master, ~38: pale shaven face, dark hair, anxious intelligent eyes; dark suit or hospital robe, black skullcap with embroidered letter M; basement room near the Arbat, stove, books, manuscript under a lamp. |
| margarita | Moscow 1930s. Margarita, ~30: beautiful, proud, slightly squinting witch-like eyes, dark curly hair; black spring coat, yellow flowers in her hands; Moscow rooftops under the moon. |
| anna | Moscow railway station 1870s, snowstorm. Anna Karenina, ~28: beautiful, dark curly hair, lively radiant grey eyes; black velvet dress, pearls, fur cape; steam and lantern light. |
| maksim-maksimych | Caucasus 1830s. Staff captain Maksim Maksimych, ~50: kind weathered tanned face, grey moustache; officer's frock coat without epaulettes, shaggy Circassian hat; mountain hut, fire, iron teapot, blizzard outside. |
| shvabrin | Orenburg steppe fortress 1773. Alexei Shvabrin, ~27: short, swarthy, decidedly ugly but lively clever face, sardonic smile; 18th-century Russian officer uniform; commandant's house after capture, smoky light. |

После генерации сохраните файл как `public/media/portraits/<id>.webp` и добавьте запись в `manifest.json`.
