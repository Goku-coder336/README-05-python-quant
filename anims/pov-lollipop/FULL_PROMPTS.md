# "POV: Amma asks me to help 🙂": every prompt used in the final reel (v3)

Style: retro lo-fi anime, like the reference reel. 9:16, about 27 s.
Tools: **Kling** for the pictures and video clips, **ElevenLabs** for Amma's voice and the sound effects. I did the edit
(ffmpeg, script `anims/pov-lollipop/edit_anime.py`).
Songs: *Scene* BGM ("gotta put 'em in the dirt") on the struts, *Aeroplane* (Scene) on the ending.

---

## 1. Character sheet (`assets/pov-lollipop/anime/character_sheet.png`)
Kling Image 4.0, text to image, 9:16.
```
Character design sheet, retro lo-fi anime flat illustration, ligne claire, clean dark indigo outlines (not black), flat
colours with subtle print grain texture, muted palette of dusty indigo and periwinkle blue with warm beige, maroon and
mustard accents. Two characters standing full body side by side, front view, on a plain warm beige background. AMMA: a
calm Tamil mother in her forties, semi-realistic Indian features, maroon cotton saree with a mustard border, black
blouse, hair in a low bun with jasmine, small red bindi, gold bangles, holding a steel ladle, hand on hip, mildly
unimpressed look. KUTTY: her 9-year-old son drawn as a chibi anime boy with a big head, spiky messy black hair, thick
black square glasses, sleepy half-closed eyes, red T-shirt, navy blue shorts, rubber slippers, hands in pockets, a pink
swirl lollipop in his mouth. Vertical 9:16, no text.
```

## 2. Background, V1 (`background.png`)
Kling Image 4.0, text to image, 9:16.
```
Background art, no people. Retro lo-fi anime flat illustration, ligne claire, clean dark indigo outlines, flat colours
with subtle print grain, muted palette of dusty indigo and periwinkle blue with warm beige walls, small maroon and
mustard accents, soft evening light. A cosy, lived-in Tamil middle-class home kitchen opening into a hall:
periwinkle-blue double-door fridge covered with sticky notes and a magnet calendar, a granite kitchen counter with a
two-burner gas stove, a steel pressure cooker and kadai, stacked steel vessels on a wall rack, hanging ladles, a small
steel sink with a window above it and potted tulsi and curry-leaf plants on the sill, a wooden shelf with steel dabbas
and pickle jars, a tube light on the beige wall, a pink ceiling fan, a wall clock and a small framed photo, a kolam drawn
near the doorway, light-blue square floor tiles, and through the open doorway a dim indigo hall with a sofa, a TV and a
clothes-drying stand with clothes hanging. Rich, detailed, cosy and slightly nostalgic. Vertical 9:16, no text, no
characters.
```

## 3. Scene pictures
Model: **Nano Banana 2** (gemini-3.1-flash-image) image to image, 9:16, 2k.
References: **image 1 = background.png, image 2 = character_sheet.png** (for s9c, image 1 = s9b only).

**S1 cooking (`s1_cooking.png`)**
```
Use image 1 as the exact background room (same kitchen, same camera angle, same colours and art style) and image 2 as
the exact character designs. Draw AMMA from image 2 standing at the gas stove in this kitchen, stirring a steel kadai
with a ladle, tired, wiping sweat from her forehead with her other hand, turning her head slightly to call over her
shoulder; KUTTY from image 2 is small in the background standing in the hall doorway with his hands in his pockets and
the pink swirl lollipop in his mouth, sleepy uninterested face. Keep the retro lo-fi anime flat style, indigo outlines,
muted indigo and beige palette. Vertical 9:16, no text.
```

**S2 hallway strut (`s2b_hall_strut.png`)**
```
Use image 1 only for the art style, colours and decor of this same house, and image 2 as the exact character design of
KUTTY. Show a DIFFERENT part of the same house: a long, open hallway seen exactly side-on, flat and wide, warm beige
walls with indigo door frames, framed family photos and a wall clock on the wall, a shoe rack, a potted plant, and a
long stretch of light-blue square floor tiles running left to right with lots of empty floor space. KUTTY is at the far
LEFT edge of the frame, full body, mid-step, walking towards the right in a cool, smug strut, hands in his pockets, the
pink swirl lollipop in his mouth, sleepy half-closed eyes. Most of the frame to his right is open floor for him to walk
into. Camera at his waist height, straight side view. Retro lo-fi anime flat style, indigo outlines, muted indigo and
beige palette. Vertical 9:16, no text.
```

**S3 sink (`s3_sink.jpg`)**
```
Use image 1 as the exact background room (same kitchen, same colours and art style) and image 2 as the exact character
design of AMMA. Draw AMMA standing at the steel sink under the window, a huge pile of dirty steel vessels and plates
stacked high beside her, scrubbing a vessel with soapy hands, turning her head to call out towards the hall with a
hopeful, slightly tired face. No Kutty in this image. Keep the retro lo-fi anime flat style, indigo outlines, muted
indigo and beige palette. Vertical 9:16, no text.
```

**S5 clothes line (`s5_clothes.jpg`)**
```
Use image 1 as the exact background room and colours (the same home, now seen in the hall next to the clothes-drying
stand) and image 2 as the exact character design of AMMA. Draw AMMA in the hall struggling with a heavy bucket full of
wet clothes, hanging a wet saree on the clothes-drying stand, sweating, calling out over her shoulder with a strained
face. The sofa, TV and wall clock are visible. No Kutty in this image. Keep the retro lo-fi anime flat style, indigo
outlines, muted indigo and beige palette. Vertical 9:16, no text.
```

**S7 death stare (`s7_stare.jpg`)**
```
Use image 1 as the background room (blurred kitchen behind her) and image 2 as the exact character design of AMMA.
Dramatic anime close-up of AMMA's face and shoulders, she has slowly turned her head and is giving a furious anime death
stare, narrowed eyes, deep frown, a dark shadow across her forehead, a big sweat drop, a vein mark, holding the steel
ladle raised beside her face. Keep the retro lo-fi anime flat style, indigo outlines, muted indigo and beige palette.
Vertical 9:16, no text.
```

**S8 god mode (`s8_godmode.jpg`)**
```
Use image 1 as the exact background room (same kitchen) and image 2 as the exact character design of AMMA. Low-angle
shot: AMMA in a powerful anime 'god mode' power-up pose in the middle of the kitchen floor, a glowing golden-white aura
blazing around her, her hair loose and floating upward, eyes glowing white, saree end flying in the wind, small
lightning sparks crackling around her, steel vessels floating in the air, the tube light flickering, dramatic and funny.
Keep the retro lo-fi anime flat style with indigo outlines, but with the bright glowing aura as the highlight. Vertical
9:16, no text.
```

**S9 aeroplane, angry (`s9b_aeroplane_angry.jpg`)**
```
Use image 1 only for the art style, colours and decor of this same house, and image 2 as the exact character designs.
Show a DIFFERENT part of the same house: the open living room with a sofa, TV and clothes-drying stand in the
background, lots of floor space. Wide shot: AMMA stands firmly in the middle of the room holding KUTTY high above her
head with both arms like an aeroplane. AMMA is NOT smiling: she is completely fed up and furious, teeth gritted,
eyebrows angry, a vein mark on her forehead, dark shadow over her eyes. KUTTY is terrified: horizontal in the air with
arms flailing, mouth wide open screaming, tears flying, glasses slipping off his nose, the pink swirl lollipop flying
out of his mouth. Funny for the viewer, but no fun for them. Retro lo-fi anime flat style, indigo outlines, muted indigo
and beige palette. Vertical 9:16, no text.
```

**S9 fix, lollipop in mouth (`s9c_aeroplane_lolli.png`)**: image 1 = s9b_aeroplane_angry.jpg
```
Edit image 1. Keep everything exactly the same: same room, same art style, same pose of the furious mother lifting the
screaming, crying boy above her head, same expressions and colours. Only change: remove the lollipop flying in the air;
instead the boy has the pink swirl lollipop clearly stuck in the corner of his screaming mouth, the stick visible, the
candy big enough to see easily. Vertical 9:16, no text.
```

## 4. Video clips
Kling 3.0 Turbo, image to video, **4 s, 720p**, 1 clip each, no sound.

**Strut (`clip_strut_hall.mp4`)**: first frame s2b_hall_strut.png
```
One continuous shot, no cuts. The boy walks steadily from the left towards the right along the hallway in a smooth,
natural walk cycle with a cool, smug swagger, a little bounce in each step, hands in his pockets, the pink swirl lollipop
in his mouth, sleepy half-closed eyes. The camera pans slowly to the right, following him, keeping him fully in frame
the whole time. Keep the retro flat anime art style, the character and the hallway exactly as in the image, no morphing,
no text.
```

**Aeroplane (`clip_aeroplane_lolli.mp4`)**: first frame s9c_aeroplane_lolli.png
```
One continuous shot, no cuts, static camera. The furious mother, teeth gritted and not smiling, swings the boy around
above her head like an aeroplane, tilting him left and right; the terrified boy flails his arms and legs, crying with
tears flying, the pink swirl lollipop stays stuck in his mouth the whole time. The ceiling fan turns. Funny cartoon
motion. Keep the retro flat anime art style, characters, expressions and room exactly as in the image, no morphing, no
text.
```

## 5. Amma's voice (ElevenLabs)
Voice **Mangai – Mature** (id `1bCdXnQOUBJffF7ZnYfS`), model **eleven_v3**.
| File | Text |
|---|---|
| v1 | `[tired, sweet] குட்டி... கொஞ்சம் ஹெல்ப் பண்ணுறியா?` |
| v2 | `[a little annoyed] குட்டி, பாத்திரம் கழுவி தர்றியா?` |
| v3 | `[frustrated] குட்டி... துணி காய போடு டா!` |
| v4 | `[furious, shouting] குட்டி... குட்டீஈஈஈ!!` |

## 6. Sound effects (ElevenLabs sound generation)
| File | Prompt | Length |
|---|---|---|
| sizzle | cooking oil sizzling in a pan, kitchen ambience | 2.5 s |
| clatter | steel vessels clattering in a sink | 1.5 s |
| slash | anime sword slash whoosh, sharp | 0.7 s |
| powerup | anime power up aura charging, energy roar, rising | 2.5 s |
| thunder | thunder crack, dramatic | 1.5 s |

## 7. Edit timeline (27.1 s)
| Time | Shot | Motion in the edit | Sound | Caption |
|---|---|---|---|---|
| 0–2.6 | S1 cooking | slow push-in | sizzle + v1 | "Kutty... konjam help pannuriya?" |
| 2.6–4.9 | strut clip (from 0.1 s) | follow-cam, 1.8× zoom | BGM "gotta put 'em in the dirt" | – |
| 4.9–7.6 | S3 sink | slow push-in | clatter + v2 | "Kutty, paathiram kazhuvi tharriya?" |
| 7.6–9.9 | strut clip (from 1.5 s), mirrored | follow-cam, 1.8× | BGM hook again | – |
| 9.9–12.5 | S5 clothes | slow push-in | v3 | "Kutty... thuni kaaya podu da!" |
| 12.5–14.8 | strut clip (from 0.9 s) | follow-cam, 2.3× (closest) | BGM hook again | – |
| 14.8–17.0 | S7 stare | tense zoom, shake at the end | v4, music stops | "KUTTYYYY!!" (red) |
| 17.0–17.45 | black screen | white slash line | slash | – |
| 17.45–19.6 | S8 god mode | shake + light flicker | power-up + thunder | "⚡ AMMA GOD MODE: ON ⚡" |
| 19.6–27.1 | aeroplane clip | forward-back-forward swing, fade out | *Aeroplane* song | "✈️ Aeroplane mode: ON" |

The whole video:
- **"POV: Amma asks me to help 🙂"** pinned at the top.
- A quick white flash on every cut.
- Loudness set to −14 LUFS with a fixed gain, so the start isn't faded.

The follow-cam tracks Kutty's position in the strut clip: shirt centre x = 0.25 + 0.095 × t, head at y 0.52.
