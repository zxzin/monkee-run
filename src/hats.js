(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.MonkeeRun = Object.assign(root.MonkeeRun || {}, api);
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  let uidCounter = 0;
  function nextUid(prefix) {
    uidCounter += 1;
    return `${prefix || 'hat'}_${uidCounter}`;
  }

  const HAT_META = {
    none: { id: 'none', name: '无帽子', shortName: '光头小猴', accent: '#9D70FF' },
    cake: { id: 'cake', name: '奶油草莓蛋糕帽', shortName: '草莓蛋糕帽', accent: '#E8536B' },
    duck: { id: 'duck', name: '焦糖整只烤鸭帽', shortName: '焦糖烤鸭帽', accent: '#C85A1E' },
    flower: { id: 'flower', name: '玉兰嫩叶花帽', shortName: '白玉兰花帽', accent: '#4F9A72' },
    leaf: { id: 'leaf', name: '荷叶露珠帽', shortName: '荷叶露珠帽', accent: '#2F9467' },
    teacup: { id: 'teacup', name: '青瓷茶盖帽', shortName: '青瓷茶帽', accent: '#4E948C' },
    lantern: { id: 'lantern', name: '竹编花灯帽', shortName: '竹编花灯帽', accent: '#D85A34' },
    osmanthus: { id: 'osmanthus', name: '桂花蜜糕帽', shortName: '桂花蜜糕帽', accent: '#D98E26' },
    umbrella: { id: 'umbrella', name: '苏式油纸伞帽', shortName: '油纸小伞帽', accent: '#C9443A' },
    coffee: { id: 'coffee', name: '咖啡拉花帽', shortName: '咖啡拉花帽', accent: '#B8723E' },
  };

  // All custom hats are designed in the exact 0..100 coordinate frame of vendor/monkee.js
  // when hat="fedora" (transform="translate(-1.3 -1.8677) scale(0.026)").
  // Forehead sitting arc is around y=42..47, centered at x=50.
  function renderHatInnerSVG(hatId, uidPrefix) {
    const p = uidPrefix || nextUid(hatId || 'h');
    switch (hatId) {
      case 'cake':
        return `
          <g data-hat-style="cake" data-custom-hat="cake">
            <defs>
              <linearGradient id="${p}_sponge" x1="0" y1="0" x2="1" y2="0.15">
                <stop offset="0%" stop-color="#FFE6B3"/>
                <stop offset="55%" stop-color="#F6CA7E"/>
                <stop offset="100%" stop-color="#DF9E52"/>
              </linearGradient>
              <linearGradient id="${p}_cream" x1="0.1" y1="0" x2="0.9" y2="1">
                <stop offset="0%" stop-color="#FFFFFF"/>
                <stop offset="68%" stop-color="#FFF5EA"/>
                <stop offset="100%" stop-color="#EDD5C8"/>
              </linearGradient>
              <radialGradient id="${p}_berry" cx="35%" cy="30%" r="72%">
                <stop offset="0%" stop-color="#FF788B"/>
                <stop offset="48%" stop-color="#E53953"/>
                <stop offset="100%" stop-color="#A61C34"/>
              </radialGradient>
              <linearGradient id="${p}_plate" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#F7C7D0"/>
                <stop offset="50%" stop-color="#FFF2F4"/>
                <stop offset="100%" stop-color="#E59DAC"/>
              </linearGradient>
            </defs>
            <!-- Forehead contact shadow -->
            <path d="M 19 45 Q 50 53 81 45 Q 50 48 19 45 Z" fill="#3E2068" opacity="0.28"/>
            <!-- Scalloped lace doily & saucer curving snugly over Monkee's crown -->
            <path d="M 16 42 Q 50 50 84 42 Q 86 45 81 47 Q 50 54 19 47 Q 14 45 16 42 Z" fill="url(#${p}_plate)" stroke="#63323C" stroke-width="1.6" stroke-linejoin="round"/>
            <path d="M 22 44 Q 50 49 78 44" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-dasharray="2.4 2.4" stroke-linecap="round"/>
            <!-- 3D Cylindrical Sponge Cake Body -->
            <path d="M 24 23 L 24 41 Q 50 48 76 41 L 76 23 Z" fill="url(#${p}_sponge)" stroke="#63323C" stroke-width="1.7" stroke-linejoin="round"/>
            <!-- Strawberry jam filling stripe -->
            <path d="M 24.8 33 Q 50 39.5 75.2 33 L 75.2 36.2 Q 50 42.6 24.8 36.2 Z" fill="#E64A67"/>
            <path d="M 24.8 34.4 Q 50 40.6 75.2 34.4" fill="none" stroke="#FFBBC7" stroke-width="1.2" opacity="0.85"/>
            <!-- Side shading for round 3D volume -->
            <path d="M 64 23 L 64 43.2 Q 71 42.2 75.5 40.5 L 75.5 23 Z" fill="#BA723A" opacity="0.26"/>
            <!-- Whipped cream top cap with thick glossy drips -->
            <path d="M 23 23
                     C 23 15, 77 15, 77 23
                     C 79 27, 74 33, 70 30
                     C 66 27, 65 36, 59 35
                     C 54 34, 53 27, 48 29
                     C 43 31, 41 37, 36 35
                     C 31 33, 31 27, 27 30
                     C 23 32, 21 27, 23 23 Z"
                  fill="url(#${p}_cream)" stroke="#63323C" stroke-width="1.6" stroke-linejoin="round"/>
            <!-- Subtle cream top ellipse highlight -->
            <ellipse cx="47" cy="20" rx="19" ry="3.8" fill="#FFFFFF" opacity="0.85"/>
            <!-- Left & Right piped cream puffs -->
            <path d="M 26 19 C 24 14, 30 11, 34 15 C 36 17, 35 21, 31 21 C 28 21, 26 20, 26 19 Z" fill="#FFFDF9" stroke="#7A4651" stroke-width="1.3"/>
            <path d="M 65 19 C 65 14, 71 11, 74 16 C 75 18, 73 21, 69 21 C 66 21, 65 20, 65 19 Z" fill="#FFF6EC" stroke="#7A4651" stroke-width="1.3"/>
            <!-- Side mini strawberry slices -->
            <path d="M 33 17 C 31 11, 38 9, 41 14 C 42 17, 38 19, 33 17 Z" fill="url(#${p}_berry)" stroke="#63212E" stroke-width="1.2"/>
            <path d="M 60 17 C 59 12, 65 9, 68 14 C 69 17, 65 19, 60 17 Z" fill="url(#${p}_berry)" stroke="#63212E" stroke-width="1.2"/>
            <!-- Mint leaves under hero strawberry -->
            <path d="M 41 18 C 35 16, 33 11, 39 10 C 43 10, 46 14, 46 18 Z" fill="#4BA86B" stroke="#255A38" stroke-width="1.2"/>
            <path d="M 59 18 C 65 16, 67 11, 61 10 C 57 10, 54 14, 54 18 Z" fill="#3D945B" stroke="#255A38" stroke-width="1.2"/>
            <!-- Hero Plump 3D Strawberry -->
            <path d="M 50 1 C 57 1, 62 7, 59 15 C 57 20, 53 22, 50 22 C 47 22, 43 20, 41 15 C 38 7, 43 1, 50 1 Z"
                  fill="url(#${p}_berry)" stroke="#5E1C28" stroke-width="1.6"/>
            <!-- Strawberry glossy highlight & golden seeds -->
            <ellipse cx="45.8" cy="8.2" rx="2.4" ry="4.2" transform="rotate(-18 45.8 8.2)" fill="#FFA8B6" opacity="0.72"/>
            <circle cx="45" cy="14" r="0.95" fill="#FFE08C"/>
            <circle cx="50.2" cy="11.5" r="0.95" fill="#FFE08C"/>
            <circle cx="54.5" cy="13.8" r="0.95" fill="#FFE08C"/>
            <circle cx="48.2" cy="16.8" r="0.95" fill="#FFE08C"/>
            <circle cx="53.2" cy="17.4" r="0.9" fill="#FFE08C"/>
            <!-- Strawberry leafy crown -->
            <path d="M 44 4 Q 47 1 50 3 Q 53 1 56 4 Q 53 6 50 5 Q 47 6 44 4 Z" fill="#4EB56D" stroke="#255A38" stroke-width="1.1" stroke-linejoin="round"/>
            <path d="M 50 3 L 50.8 -1" stroke="#2D6D43" stroke-width="1.5" stroke-linecap="round"/>
          </g>`;

      case 'duck':
        return `
          <g data-hat-style="duck" data-custom-hat="duck">
            <defs>
              <radialGradient id="${p}_body" cx="38%" cy="30%" r="68%">
                <stop offset="0%" stop-color="#F9B55B"/>
                <stop offset="42%" stop-color="#D46622"/>
                <stop offset="82%" stop-color="#9A3B12"/>
                <stop offset="100%" stop-color="#6B220B"/>
              </radialGradient>
              <radialGradient id="${p}_leg" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stop-color="#F7A74C"/>
                <stop offset="55%" stop-color="#BF4E18"/>
                <stop offset="100%" stop-color="#76270D"/>
              </radialGradient>
              <linearGradient id="${p}_dish" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#7EB7A3"/>
                <stop offset="50%" stop-color="#B7DEC9"/>
                <stop offset="100%" stop-color="#5B9480"/>
              </linearGradient>
            </defs>
            <!-- Forehead contact shadow -->
            <path d="M 16 45 Q 50 54 84 45 Q 50 49 16 45 Z" fill="#3E2068" opacity="0.28"/>
            <!-- Celadon Suzhou platter curving over Monkee's crown -->
            <path d="M 14 41 Q 50 49 86 41 Q 87 46 80 48 Q 50 55 20 48 Q 13 46 14 41 Z"
                  fill="url(#${p}_dish)" stroke="#3D261B" stroke-width="1.6" stroke-linejoin="round"/>
            <!-- Lettuce / herb garnish peeking under roast duck -->
            <path d="M 20 41 C 17 36, 23 33, 28 37 C 32 33, 39 35, 41 40 Z" fill="#5CB068" stroke="#2D5E36" stroke-width="1.1"/>
            <path d="M 80 41 C 83 36, 77 33, 72 37 C 68 33, 61 35, 59 40 Z" fill="#4C9D58" stroke="#2D5E36" stroke-width="1.1"/>
            <!-- Far rear drumstick peeking up right -->
            <g transform="rotate(14 70 25)">
              <ellipse cx="69" cy="27" rx="8.5" ry="12" fill="url(#${p}_leg)" stroke="#4E1C0B" stroke-width="1.5"/>
              <path d="M 73 15 L 78 9" stroke="#F6E6CF" stroke-width="3.6" stroke-linecap="round"/>
              <path d="M 74 13 C 77 6, 84 6, 83 12 C 80 14, 76 14, 74 13 Z" fill="#FFFDF8" stroke="#8C6D58" stroke-width="1.1"/>
            </g>
            <!-- Cute roasted tucked neck & beak silhouette on left -->
            <path d="M 28 34 C 19 31, 16 21, 22 15 C 26 11, 33 13, 34 19 C 35 23, 33 27, 36 30 Z"
                  fill="url(#${p}_leg)" stroke="#4E1C0B" stroke-width="1.5" stroke-linejoin="round"/>
            <!-- Plump Sculptural Whole Caramelized Roast Duck Body -->
            <path d="M 23 35
                     C 22 19, 36 10, 53 11
                     C 69 12, 79 22, 78 35
                     C 77 42, 65 45, 50 45
                     C 35 45, 24 42, 23 35 Z"
                  fill="url(#${p}_body)" stroke="#4E1C0B" stroke-width="1.75" stroke-linejoin="round"/>
            <!-- Glazed crispy roast skin sheen & honey highlights -->
            <path d="M 34 21 C 42 15, 57 15, 65 21" fill="none" stroke="#FFD694" stroke-width="3.2" stroke-linecap="round" opacity="0.62"/>
            <ellipse cx="44" cy="20" rx="6.5" ry="2.6" transform="rotate(-14 44 20)" fill="#FFE7B8" opacity="0.58"/>
            <!-- Tucked roasted wing contour -->
            <path d="M 34 32 C 37 25, 51 24, 57 31 C 54 36, 40 37, 34 32 Z" fill="#B54614" stroke="#5A200B" stroke-width="1.2" opacity="0.72"/>
            <!-- Front hero upturned drumstick with chef paper frill -->
            <g transform="rotate(-18 32 25)">
              <ellipse cx="32" cy="29" rx="8.2" ry="11.5" fill="url(#${p}_leg)" stroke="#4E1C0B" stroke-width="1.5"/>
              <ellipse cx="30" cy="25" rx="2.6" ry="4.5" fill="#FFCA82" opacity="0.45"/>
              <path d="M 27 17 L 22 10" stroke="#F6E6CF" stroke-width="3.6" stroke-linecap="round"/>
              <!-- Pleated white paper frill on leg tip -->
              <path d="M 20 13 C 16 7, 23 4, 26 9 L 25 13 Z" fill="#FFFDF8" stroke="#8C6D58" stroke-width="1.1"/>
              <path d="M 20 8 L 22 11 M 23 7 L 24 11" stroke="#C6B19D" stroke-width="0.9"/>
            </g>
            <!-- Glossy sesame & crispy skin speckles -->
            <circle cx="52" cy="22" r="1.1" fill="#FFE8B5"/>
            <circle cx="57" cy="25" r="0.95" fill="#FFE8B5"/>
            <circle cx="48" cy="26" r="0.9" fill="#FFE8B5"/>
            <!-- Fresh green scallion curl garnish on top -->
            <path d="M 48 11 C 46 5, 53 3, 56 8" fill="none" stroke="#46A65A" stroke-width="2" stroke-linecap="round"/>
            <path d="M 52 12 C 55 7, 62 7, 60 12" fill="none" stroke="#2D7E42" stroke-width="1.8" stroke-linecap="round"/>
          </g>`;

      case 'flower':
        return `
          <g data-hat-style="flower" data-custom-hat="flower">
            <defs>
              <linearGradient id="${p}_leaf" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#7BD28D"/>
                <stop offset="55%" stop-color="#489E68"/>
                <stop offset="100%" stop-color="#296643"/>
              </linearGradient>
              <linearGradient id="${p}_petal" x1="0.3" y1="0" x2="0.7" y2="1">
                <stop offset="0%" stop-color="#FFFFFF"/>
                <stop offset="68%" stop-color="#FFF7EE"/>
                <stop offset="100%" stop-color="#F2C8D0"/>
              </linearGradient>
              <linearGradient id="${p}_petalBack" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#FFF9F3"/>
                <stop offset="100%" stop-color="#E6B2BE"/>
              </linearGradient>
            </defs>
            <!-- Forehead contact shadow -->
            <path d="M 20 44 Q 50 52 80 44 Q 50 48 20 44 Z" fill="#3E2068" opacity="0.25"/>
            <!-- Cupped magnolia leaves wreath hugging crown -->
            <path d="M 15 39 C 16 28, 32 28, 46 37 C 37 45, 22 46, 15 39 Z" fill="url(#${p}_leaf)" stroke="#235237" stroke-width="1.5"/>
            <path d="M 85 39 C 84 28, 68 28, 54 37 C 63 45, 78 46, 85 39 Z" fill="url(#${p}_leaf)" stroke="#235237" stroke-width="1.5"/>
            <path d="M 28 43 Q 50 48 72 43 Q 50 38 28 43 Z" fill="#3A8858" stroke="#235237" stroke-width="1.4"/>
            <!-- Leaf veins -->
            <path d="M 21 38 Q 31 36 42 39" fill="none" stroke="#B7F0BD" stroke-width="1.1" opacity="0.8"/>
            <path d="M 79 38 Q 69 36 58 39" fill="none" stroke="#B7F0BD" stroke-width="1.1" opacity="0.8"/>
            <!-- Side magnolia bud -->
            <path d="M 65 34 C 68 21, 78 16, 80 22 C 82 29, 75 37, 65 34 Z" fill="url(#${p}_petalBack)" stroke="#704B56" stroke-width="1.35"/>
            <!-- Outer back petals -->
            <path d="M 46 35 C 31 32, 23 19, 31 11 C 38 11, 46 22, 48 34 Z" fill="url(#${p}_petalBack)" stroke="#704B56" stroke-width="1.45"/>
            <path d="M 54 35 C 69 32, 77 19, 69 11 C 62 11, 54 22, 52 34 Z" fill="url(#${p}_petalBack)" stroke="#704B56" stroke-width="1.45"/>
            <!-- Center tall spoon-shaped magnolia petal -->
            <path d="M 50 3 C 58 9, 61 23, 55 36 L 45 36 C 39 23, 42 9, 50 3 Z" fill="url(#${p}_petal)" stroke="#704B56" stroke-width="1.5"/>
            <!-- Golden stamen heart peeking inside -->
            <ellipse cx="50" cy="27" rx="5.5" ry="6.5" fill="#F9C94E" stroke="#A66B1B" stroke-width="1.1"/>
            <circle cx="48.2" cy="25" r="1.2" fill="#FFF4C2"/>
            <circle cx="51.8" cy="25.8" r="1.1" fill="#FFF4C2"/>
            <!-- Front cupped petals creating rich 3D depth -->
            <path d="M 49 38 C 37 37, 31 27, 36 18 C 43 20, 48 28, 50 37 Z" fill="url(#${p}_petal)" stroke="#704B56" stroke-width="1.45"/>
            <path d="M 51 38 C 63 37, 69 27, 64 18 C 57 20, 52 28, 50 37 Z" fill="url(#${p}_petal)" stroke="#704B56" stroke-width="1.45"/>
            <!-- Shimmering crystal dewdrops -->
            <circle cx="29" cy="36" r="2.6" fill="#C7F4FF" stroke="#4D9EB5" stroke-width="1"/>
            <circle cx="28.2" cy="35.1" r="0.9" fill="#FFFFFF"/>
            <circle cx="57" cy="14" r="1.9" fill="#D5F7FF" stroke="#62ADC2" stroke-width="0.8"/>
          </g>`;

      case 'leaf':
        return `
          <g data-hat-style="leaf" data-custom-hat="leaf">
            <defs>
              <radialGradient id="${p}_lotusLeaf" cx="42%" cy="32%" r="68%">
                <stop offset="0%" stop-color="#8FE094"/>
                <stop offset="52%" stop-color="#43A466"/>
                <stop offset="100%" stop-color="#226843"/>
              </radialGradient>
              <linearGradient id="${p}_bud" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#FF9EB6"/>
                <stop offset="65%" stop-color="#F66E92"/>
                <stop offset="100%" stop-color="#FFF0F4"/>
              </linearGradient>
            </defs>
            <path d="M 15 44 Q 50 53 85 44 Q 50 48 15 44 Z" fill="#3E2068" opacity="0.26"/>
            <!-- Shaded underside of curled lotus bonnet -->
            <path d="M 12 41 Q 50 51 88 40 Q 82 31 50 31 Q 18 31 12 41 Z" fill="#1F5B3B" stroke="#18432C" stroke-width="1.5"/>
            <!-- Sculptural wavy lotus leaf canopy -->
            <path d="M 10 38
                     C 11 24, 28 16, 50 17
                     C 72 18, 89 24, 90 37
                     C 84 43, 74 37, 66 41
                     C 57 45, 45 45, 36 41
                     C 27 37, 17 44, 10 38 Z"
                  fill="url(#${p}_lotusLeaf)" stroke="#1B4D32" stroke-width="1.7" stroke-linejoin="round"/>
            <!-- Center dimple & radial leaf veins -->
            <circle cx="48" cy="24" r="3.4" fill="#BCEF9B" opacity="0.85"/>
            <path d="M 48 24 L 22 35 M 48 24 L 36 39 M 48 24 L 50 42 M 48 24 L 66 38 M 48 24 L 79 34 M 48 24 L 32 22 M 48 24 L 66 22"
                  stroke="#B8F0A8" stroke-width="1.2" stroke-linecap="round" opacity="0.72"/>
            <!-- Tiny curled stem peak -->
            <path d="M 48 23 Q 45 14 50 11" fill="none" stroke="#2D754A" stroke-width="2" stroke-linecap="round"/>
            <!-- Pink lotus bud tucked on the right -->
            <path d="M 65 27 C 66 14, 75 9, 79 14 C 82 20, 77 29, 68 30 Z" fill="url(#${p}_bud)" stroke="#7E304A" stroke-width="1.4"/>
            <path d="M 69 29 C 71 22, 75 18, 78 16" fill="none" stroke="#FFD6E2" stroke-width="1.2" stroke-linecap="round"/>
            <!-- Big shimmering 3D dewdrop rolling on left brim -->
            <ellipse cx="32" cy="31" rx="4.4" ry="3.4" fill="#C9F5FF" stroke="#3D8CA6" stroke-width="1.1"/>
            <ellipse cx="30.6" cy="29.8" rx="1.6" ry="1.1" fill="#FFFFFF"/>
            <circle cx="38" cy="35" r="1.7" fill="#DDF9FF" stroke="#4D9BB5" stroke-width="0.8"/>
          </g>`;

      case 'teacup':
        return `
          <g data-hat-style="teacup" data-custom-hat="teacup">
            <defs>
              <linearGradient id="${p}_jade" x1="0" y1="0" x2="1" y2="0.4">
                <stop offset="0%" stop-color="#D7F2E7"/>
                <stop offset="48%" stop-color="#8EC7B8"/>
                <stop offset="100%" stop-color="#4B887D"/>
              </linearGradient>
              <linearGradient id="${p}_rim" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#F2C86B"/>
                <stop offset="50%" stop-color="#FFE8A8"/>
                <stop offset="100%" stop-color="#C89336"/>
              </linearGradient>
            </defs>
            <path d="M 18 44 Q 50 53 82 44 Q 50 48 18 44 Z" fill="#3E2068" opacity="0.26"/>
            <!-- Saucer brim -->
            <path d="M 15 41 Q 50 49 85 41 Q 86 45 79 47 Q 50 54 21 47 Q 14 45 15 41 Z"
                  fill="url(#${p}_jade)" stroke="#2F5952" stroke-width="1.6"/>
            <!-- Inverted celadon teacup lid dome -->
            <path d="M 24 41 C 25 22, 36 16, 50 16 C 64 16, 75 22, 76 41 Q 50 46 24 41 Z"
                  fill="url(#${p}_jade)" stroke="#2F5952" stroke-width="1.7"/>
            <!-- Gold ceramic rim band -->
            <path d="M 24 38.5 Q 50 43.5 76 38.5 L 76 41.2 Q 50 46.2 24 41.2 Z" fill="url(#${p}_rim)"/>
            <!-- Ceramic glaze specular arc -->
            <path d="M 33 34 C 34 25, 40 21, 46 20" fill="none" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" opacity="0.78"/>
            <!-- Lid knob -->
            <ellipse cx="50" cy="14" rx="8.5" ry="4" fill="url(#${p}_jade)" stroke="#2F5952" stroke-width="1.5"/>
            <ellipse cx="50" cy="12.6" rx="5.2" ry="2" fill="url(#${p}_rim)"/>
            <!-- Fresh green Biluochun tea leaves tucked at side -->
            <path d="M 70 36 C 77 31, 84 31, 82 37 C 79 41, 73 40, 70 36 Z" fill="#63B86A" stroke="#286135" stroke-width="1.2"/>
            <path d="M 67 34 C 71 26, 78 24, 77 30 C 75 34, 71 36, 67 34 Z" fill="#82D17C" stroke="#286135" stroke-width="1.1"/>
            <!-- Delicate steam curl -->
            <path d="M 46 6 C 43 2, 48 -1, 46 -5" fill="none" stroke="#FFFDF7" stroke-width="1.8" stroke-linecap="round" opacity="0.85"/>
            <path d="M 55 7 C 58 3, 53 0, 56 -4" fill="none" stroke="#FFFDF7" stroke-width="1.6" stroke-linecap="round" opacity="0.72"/>
          </g>`;

      case 'lantern':
        return `
          <g data-hat-style="lantern" data-custom-hat="lantern">
            <defs>
              <radialGradient id="${p}_glow" cx="46%" cy="42%" r="58%">
                <stop offset="0%" stop-color="#FFF5B8"/>
                <stop offset="48%" stop-color="#FFAE4A"/>
                <stop offset="100%" stop-color="#D94A2A"/>
              </radialGradient>
            </defs>
            <path d="M 20 44 Q 50 52 80 44 Q 50 48 20 44 Z" fill="#3E2068" opacity="0.26"/>
            <!-- Side crimson silk tassels -->
            <path d="M 25 36 Q 17 42 18 52" fill="none" stroke="#D1362D" stroke-width="2.4" stroke-linecap="round"/>
            <circle cx="18" cy="52" r="2.2" fill="#F6C143"/>
            <path d="M 75 36 Q 83 42 82 52" fill="none" stroke="#D1362D" stroke-width="2.4" stroke-linecap="round"/>
            <circle cx="82" cy="52" r="2.2" fill="#F6C143"/>
            <!-- Carved wood collar sitting on forehead -->
            <path d="M 26 39 Q 50 44 74 39 L 76 45 Q 50 51 24 45 Z" fill="#6D3224" stroke="#3B1810" stroke-width="1.5"/>
            <!-- Glowing 3D lantern body -->
            <path d="M 27 39 C 19 28, 22 14, 33 10 L 67 10 C 78 14, 81 28, 73 39 Q 50 44 27 39 Z"
                  fill="url(#${p}_glow)" stroke="#5E2316" stroke-width="1.7"/>
            <!-- Bamboo ribs for 3D curvature -->
            <path d="M 38 10 C 32 21, 33 32, 37 41" fill="none" stroke="#8C311D" stroke-width="1.5"/>
            <path d="M 62 10 C 68 21, 67 32, 63 41" fill="none" stroke="#8C311D" stroke-width="1.5"/>
            <path d="M 50 10 L 50 42" fill="none" stroke="#8C311D" stroke-width="1.4" opacity="0.7"/>
            <!-- Inner warm sheen -->
            <ellipse cx="46" cy="24" rx="7" ry="10" fill="#FFFBE0" opacity="0.45"/>
            <!-- Top cap & finial -->
            <path d="M 31 10 Q 50 6 69 10 L 66 14 Q 50 11 34 14 Z" fill="#6D3224" stroke="#3B1810" stroke-width="1.4"/>
            <circle cx="50" cy="5.5" r="3.4" fill="#F4C244" stroke="#6D3224" stroke-width="1.3"/>
          </g>`;

      case 'osmanthus':
        return `
          <g data-hat-style="osmanthus" data-custom-hat="osmanthus">
            <defs>
              <linearGradient id="${p}_jelly" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#FFE99B"/>
                <stop offset="50%" stop-color="#F1B647"/>
                <stop offset="100%" stop-color="#C9791D"/>
              </linearGradient>
              <linearGradient id="${p}_top" x1="0" y1="0" x2="1" y2="0.6">
                <stop offset="0%" stop-color="#FFF5C8"/>
                <stop offset="100%" stop-color="#F5C356"/>
              </linearGradient>
            </defs>
            <path d="M 18 44 Q 50 53 82 44 Q 50 48 18 44 Z" fill="#3E2068" opacity="0.26"/>
            <!-- Bamboo leaf coaster hugging crown -->
            <path d="M 15 41 Q 50 51 85 40 Q 82 35 50 37 Q 18 35 15 41 Z" fill="#509A5D" stroke="#265632" stroke-width="1.5"/>
            <!-- Bottom layer osmanthus cake block (3D isometric-soft) -->
            <path d="M 24 27 L 50 34 L 76 27 L 76 40 Q 50 47 24 40 Z" fill="url(#${p}_jelly)" stroke="#6E3F14" stroke-width="1.6" stroke-linejoin="round"/>
            <path d="M 24 27 L 50 20 L 76 27 L 50 34 Z" fill="url(#${p}_top)" stroke="#6E3F14" stroke-width="1.5" stroke-linejoin="round"/>
            <!-- Top staggered mini osmanthus jelly cube -->
            <path d="M 35 15 L 50 20 L 65 15 L 65 25 L 50 30 L 35 25 Z" fill="url(#${p}_jelly)" stroke="#6E3F14" stroke-width="1.5" stroke-linejoin="round"/>
            <path d="M 35 15 L 50 10 L 65 15 L 50 20 Z" fill="#FFF3BD" stroke="#6E3F14" stroke-width="1.4" stroke-linejoin="round"/>
            <!-- Translucent honey glaze drip -->
            <path d="M 41 18 C 40 24, 44 26, 45 21 C 46 27, 51 28, 52 22" fill="none" stroke="#FFE27A" stroke-width="2.4" stroke-linecap="round"/>
            <!-- Golden four-petal osmanthus blossoms -->
            <g fill="#FFB81C" stroke="#9B590F" stroke-width="0.6">
              <circle cx="48" cy="14" r="2.2"/><circle cx="53" cy="16" r="2"/><circle cx="43" cy="16" r="1.7"/>
              <circle cx="34" cy="27" r="2"/><circle cx="64" cy="27" r="2"/><circle cx="52" cy="36" r="1.9"/>
            </g>
            <!-- Cute bamboo cocktail pick -->
            <path d="M 55 13 L 65 2" stroke="#75A65A" stroke-width="2.2" stroke-linecap="round"/>
            <circle cx="66" cy="1.5" r="2.6" fill="#E3594B" stroke="#6E241C" stroke-width="1"/>
          </g>`;

      case 'umbrella':
        return `
          <g data-hat-style="umbrella" data-custom-hat="umbrella">
            <defs>
              <linearGradient id="${p}_canopy" x1="0" y1="0" x2="1" y2="0.6">
                <stop offset="0%" stop-color="#F26E58"/>
                <stop offset="48%" stop-color="#D9453B"/>
                <stop offset="100%" stop-color="#9A2622"/>
              </linearGradient>
            </defs>
            <path d="M 18 44 Q 50 52 82 44 Q 50 48 18 44 Z" fill="#3E2068" opacity="0.26"/>
            <!-- Snug headband base -->
            <path d="M 27 40 Q 50 45 73 40 L 72 45 Q 50 50 28 45 Z" fill="#693C2C" stroke="#3D1F16" stroke-width="1.4"/>
            <!-- Tilted Suzhou oil-paper parasol canopy -->
            <g transform="rotate(-7 50 38)">
              <!-- Underside bamboo ribs shadow -->
              <path d="M 10 35 Q 50 43 90 35 Q 50 28 10 35 Z" fill="#7D231E" stroke="#4D1714" stroke-width="1.4"/>
              <!-- Faceted conical umbrella top -->
              <path d="M 9 34 L 50 8 L 91 34 Q 70 40 50 39 Q 30 40 9 34 Z"
                    fill="url(#${p}_canopy)" stroke="#571A17" stroke-width="1.7" stroke-linejoin="round"/>
              <!-- Cream painted silk trim band -->
              <path d="M 17 33 Q 50 38 83 33 L 87 35.5 Q 50 41 13 35.5 Z" fill="#FFF1DC" opacity="0.9"/>
              <!-- Radial bamboo ribs -->
              <path d="M 50 8 L 26 37 M 50 8 L 39 38.5 M 50 8 L 50 39 M 50 8 L 62 38.5 M 50 8 L 75 37"
                    stroke="#7D241C" stroke-width="1.1" opacity="0.72"/>
              <!-- Painted pale blossom dots -->
              <circle cx="34" cy="26" r="2.2" fill="#FFE6E0" opacity="0.9"/>
              <circle cx="38" cy="23" r="1.5" fill="#FFE6E0" opacity="0.85"/>
              <circle cx="67" cy="25" r="2" fill="#FFE6E0" opacity="0.85"/>
              <!-- Lacquered bamboo top finial -->
              <path d="M 45 10 Q 50 6 55 10 Z" fill="#4E271A"/>
              <path d="M 50 7 L 50 2" stroke="#4E271A" stroke-width="2.6" stroke-linecap="round"/>
              <circle cx="50" cy="2" r="2.2" fill="#F2BF4A" stroke="#4E271A" stroke-width="1"/>
            </g>
          </g>`;

      case 'coffee':
        return `
          <g data-hat-style="coffee" data-custom-hat="coffee">
            <defs>
              <linearGradient id="${p}_cup" x1="0" y1="0" x2="1" y2="0.18">
                <stop offset="0%" stop-color="#FFFFFF"/>
                <stop offset="46%" stop-color="#FFF5E8"/>
                <stop offset="82%" stop-color="#E8D3BD"/>
                <stop offset="100%" stop-color="#C9AE94"/>
              </linearGradient>
              <linearGradient id="${p}_saucer" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#FFF9F1"/>
                <stop offset="52%" stop-color="#F2E0CC"/>
                <stop offset="100%" stop-color="#C9AB8E"/>
              </linearGradient>
              <linearGradient id="${p}_band" x1="0" y1="0" x2="1" y2="0.15">
                <stop offset="0%" stop-color="#C7824B"/>
                <stop offset="52%" stop-color="#8C4E27"/>
                <stop offset="100%" stop-color="#592D14"/>
              </linearGradient>
              <radialGradient id="${p}_crema" cx="44%" cy="42%" r="64%">
                <stop offset="0%" stop-color="#DC9857"/>
                <stop offset="56%" stop-color="#9A5324"/>
                <stop offset="92%" stop-color="#5D2D12"/>
                <stop offset="100%" stop-color="#3E1C0B"/>
              </radialGradient>
              <linearGradient id="${p}_foam" x1="0.2" y1="0" x2="0.8" y2="1">
                <stop offset="0%" stop-color="#FFFFFF"/>
                <stop offset="68%" stop-color="#FFF7EB"/>
                <stop offset="100%" stop-color="#F0DEC8"/>
              </linearGradient>
              <radialGradient id="${p}_bean" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stop-color="#8A4D2A"/>
                <stop offset="60%" stop-color="#4B2411"/>
                <stop offset="100%" stop-color="#281107"/>
              </radialGradient>
            </defs>
            <!-- Forehead contact shadow -->
            <path d="M 17 45 Q 50 53 83 45 Q 50 48 17 45 Z" fill="#3E2068" opacity="0.28"/>
            <!-- Cream porcelain saucer brim hugging Monkee's crown -->
            <path d="M 14 41 Q 50 49 86 41 Q 87 45.5 80 48 Q 50 55 20 48 Q 13 45.5 14 41 Z"
                  fill="url(#${p}_saucer)" stroke="#221410" stroke-width="2.1" stroke-linejoin="round"/>
            <path d="M 21 43.8 Q 50 49.4 79 43.8" fill="none" stroke="#B68E6C" stroke-width="1.2" opacity="0.7"/>
            <!-- Sculptural small ceramic cup handle on right -->
            <path d="M 73 25 C 88 22, 91 34, 82 39 C 78 41, 74 40, 72 38 L 73.2 34 C 76.2 35.4, 79.6 35.3, 81.5 33.4 C 83.8 31, 82.2 27.6, 75 29 Z"
                  fill="url(#${p}_cup)" stroke="#221410" stroke-width="2.1" stroke-linejoin="round"/>
            <path d="M 77.2 25.8 C 82.8 25.2, 85.4 27.8, 84.6 31" fill="none" stroke="#FFFFFF" stroke-width="1.35" stroke-linecap="round" opacity="0.88"/>
            <!-- 3D wide-mouth cream-white cafe latte cup body -->
            <path d="M 21 20 L 26 40.5 Q 50 47.5 74 40.5 L 79 20 Z"
                  fill="url(#${p}_cup)" stroke="#221410" stroke-width="2.2" stroke-linejoin="round"/>
            <!-- Roasted coffee-brown waist band -->
            <path d="M 23.6 31.2 Q 50 37.6 76.4 31.2 L 75.5 35.6 Q 50 41.8 24.5 35.6 Z"
                  fill="url(#${p}_band)" stroke="#221410" stroke-width="1.45" stroke-linejoin="round"/>
            <path d="M 25.2 33 Q 50 39 74.8 33" fill="none" stroke="#F4C998" stroke-width="1" opacity="0.65"/>
            <!-- Right-side 3D shading & left porcelain specular gleam -->
            <path d="M 65.5 21 L 63 42.6 Q 69 41.6 73.6 40.1 L 78.2 21 Z" fill="#6B4228" opacity="0.22"/>
            <path d="M 27.2 24.5 L 29.8 38.6" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" opacity="0.78"/>
            <!-- Tilted porcelain cup rim & rich espresso crema top -->
            <ellipse cx="50" cy="19.5" rx="29" ry="10.8" fill="#FFFDF9" stroke="#221410" stroke-width="2.2"/>
            <ellipse cx="50" cy="19.8" rx="24.5" ry="8.2" fill="url(#${p}_crema)" stroke="#381A0C" stroke-width="1.4"/>
            <ellipse cx="49.5" cy="19.5" rx="19" ry="6.1" fill="none" stroke="#EEB77E" stroke-width="1.2" opacity="0.6"/>
            <!-- Creamy velvety latte art heart -->
            <path d="M 36.8 19 C 38.8 15.6, 44.6 15.6, 50 18.2 C 55.4 15.6, 61.2 15.6, 63.2 19 C 60.8 22.8, 55 25.2, 50 26.5 C 45 25.2, 39.2 22.8, 36.8 19 Z"
                  fill="#F7E3CC" opacity="0.68"/>
            <path d="M 50 25.4 C 45.4 23.1, 39.4 20.5, 39.8 16.8 C 40.2 13.7, 45.9 13.3, 50 16.8 C 54.1 13.3, 59.8 13.7, 60.2 16.8 C 60.6 20.5, 54.6 23.1, 50 25.4 Z"
                  fill="url(#${p}_foam)" stroke="#5C2D14" stroke-width="1.3" stroke-linejoin="round"/>
            <path d="M 43.2 16.7 C 44.2 15.3, 46.8 15.4, 48.2 16.8" fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round"/>
            <path d="M 50 23.4 L 50 26" fill="none" stroke="#FFFDF9" stroke-width="1.35" stroke-linecap="round"/>
            <circle cx="50" cy="13.3" r="1.4" fill="#FFFDF9"/>
            <!-- Roasted coffee bean perched on left saucer -->
            <g transform="translate(22 42.5) rotate(-18)">
              <ellipse cx="0" cy="0" rx="3.7" ry="2.4" fill="url(#${p}_bean)" stroke="#221410" stroke-width="1.25"/>
              <path d="M -2.5 0.2 Q 0 -1 2.5 -0.2" fill="none" stroke="#D39660" stroke-width="0.9" stroke-linecap="round"/>
            </g>
            <!-- Delicate warm coffee aroma steam curls -->
            <path d="M 42 7.2 C 39.6 4, 44 1.6, 41.8 -1.6" fill="none" stroke="#FFF6E6" stroke-width="1.8" stroke-linecap="round" opacity="0.82"/>
            <path d="M 50.8 6.4 C 53.2 3.2, 48.8 0.8, 51.2 -2.4" fill="none" stroke="#FFF6E6" stroke-width="1.8" stroke-linecap="round" opacity="0.86"/>
            <path d="M 59 7.8 C 61 4.8, 57.6 2.6, 59.4 -0.2" fill="none" stroke="#FFF6E6" stroke-width="1.6" stroke-linecap="round" opacity="0.72"/>
          </g>`;

      default:
        return '<g data-custom-hat="none"></g>';
    }
  }

  // Standalone SVG icon for wardrobe chips, discovery card, and souvenir ticket
  function renderHatBadgeSVG(hatId, className) {
    const uid = nextUid('badge_' + (hatId || 'none'));
    return `<svg class="${className || 'hat-badge-svg'}" viewBox="4 -5 92 62" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${renderHatInnerSVG(hatId, uid)}</svg>`;
  }

  // Attaches a custom 3D SVG hat cleanly into a <monkee-character> instance's [data-hat] slot
  // without touching vendor/monkee.js, preserving native Monkee head-tilt, squash, and hat bounce physics!
  function applyCustomHat(monkeeEl, hatId) {
    if (!monkeeEl) return false;
    const targetHat = HAT_META[hatId] ? hatId : 'none';
    monkeeEl.dataset.customHat = targetHat;

    // Always keep built-in hat="fedora" so vendor/monkee.js creates [data-hat] with centered transform
    // translate(-1.3 -1.8677) scale(0.026) and keeps vertical framing consistent with or without a hat.
    if (monkeeEl.getAttribute('hat') !== 'fedora') {
      monkeeEl.setAttribute('hat', 'fedora');
    }

    const inject = () => {
      const sr = monkeeEl.shadowRoot;
      if (!sr) return false;
      const hatGroup = sr.querySelector('[data-hat]');
      if (!hatGroup) return false;
      const uid = nextUid('m_' + targetHat);
      hatGroup.innerHTML = targetHat === 'none'
        ? '<g data-custom-hat="none"></g>'
        : renderHatInnerSVG(targetHat, uid);
      hatGroup.setAttribute('data-active-hat', targetHat);
      return true;
    };

    if (!inject()) {
      requestAnimationFrame(inject);
    }
    return true;
  }

  return {
    HAT_META,
    renderHatInnerSVG,
    renderHatBadgeSVG,
    applyCustomHat,
  };
});
